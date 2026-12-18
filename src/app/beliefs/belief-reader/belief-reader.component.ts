import { CommonModule, DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  contentChildren,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ReaderSettingsTriggerDirective } from '../../shared/components/reader-settings/reader-settings-trigger.directive';
import { ReaderSettingsComponent } from '../../shared/components/reader-settings/reader-settings.component';
import { ReaderSettingsService } from '../../shared/components/reader-settings/reader-settings.service';
import { injectScrollDockVisibility } from '../../shared/scroll-dock-visibility';
import { BELIEF_CATEGORIES, BeliefCategory, findBeliefCategoryIndex } from '../beliefs-categories';
import { StepDirection, TeachingDirective } from '../teaching.directive';

const WORDS_PER_MINUTE = 180;
const SWIPE_MIN_DISTANCE_PX = 60;
const SWIPE_HORIZONTAL_BIAS = 1.5;
const COPIED_FEEDBACK_MS = 1500;
/** Inputs and menus keep their own arrow-key behavior. */
const KEY_IGNORED_TARGETS = 'input, textarea, select, [contenteditable], .dropdown-menu';

/**
 * Belief-category stepper: one teaching at a time with segments, Back/Next, quick list, arrow keys,
 * swipe, and the current teaching in the URL fragment. Applied to the category's `.teachings`.
 */
@Component({
  standalone: true,
  imports: [CommonModule, ReaderSettingsComponent, ReaderSettingsTriggerDirective],
  selector: '[appBeliefReader]',
  templateUrl: './belief-reader.component.html',
  styleUrls: ['./belief-reader.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.reader--light]': 'settings.theme() === "light"',
    '[class.reader--sepia]': 'settings.theme() === "sepia"',
    '[class.reader--dark]': 'settings.theme() === "dark"',
    '[style.--reader-font-size]': 'settings.typography().fontSize',
    '[style.--reader-line-height]': 'settings.typography().lineHeight',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class BeliefReaderComponent {
  /** Category path, e.g. `god`. */
  readonly category = input.required<string>();

  protected readonly settings = inject(ReaderSettingsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dockVisibility = injectScrollDockVisibility();

  protected readonly teachings = contentChildren(TeachingDirective);
  private readonly bar = viewChild<ElementRef<HTMLElement>>('bar');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly listDialog = viewChild<ElementRef<HTMLDialogElement>>('listDialog');

  private readonly fragment = toSignal(this.route.fragment, {
    initialValue: this.route.snapshot.fragment,
  });
  private readonly direction = signal<StepDirection>('none');
  private touchStart: { x: number; y: number } | null = null;
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly listOpen = signal(false);
  protected readonly copied = signal(false);
  protected readonly dockHidden = this.dockVisibility.hidden;

  /** Follows the URL fragment, but updates immediately on step so quick presses accumulate. */
  protected readonly currentIndex = linkedSignal(() => {
    const index = this.teachings().findIndex((teaching) => teaching.id === this.fragment());
    return Math.max(index, 0);
  });

  protected readonly readingMinutes = computed(() => {
    const words = this.teachings().reduce((total, teaching) => total + teaching.wordCount, 0);
    return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  });

  private readonly categoryIndex = computed(() => findBeliefCategoryIndex(this.category()));
  private readonly previousCategory = computed<BeliefCategory | undefined>(
    () => BELIEF_CATEGORIES[this.categoryIndex() - 1],
  );
  private readonly nextCategory = computed<BeliefCategory | undefined>(
    () => BELIEF_CATEGORIES[this.categoryIndex() + 1],
  );

  /** Back / Next targets from the current teaching. */
  protected readonly navigation = computed(() => {
    const index = this.currentIndex();
    const last = index === this.teachings().length - 1;
    const previousTopic = index === 0 ? this.previousCategory() : undefined;
    const nextTopic = last ? this.nextCategory() : undefined;

    return {
      canGoBack: index > 0 || previousTopic !== undefined,
      canGoNext: !last || nextTopic !== undefined,
      leavesTopicBackwards: previousTopic !== undefined,
      leavesTopicForwards: nextTopic !== undefined,
      isEnd: last && nextTopic === undefined,
      backLabel: previousTopic
        ? $localize`:@@beliefs.reader.backToTopic:Назад към темата „${previousTopic.title}:topic:“`
        : $localize`:@@beliefs.reader.previousTeaching:Предишно учение`,
      nextLabel: nextTopic
        ? $localize`:@@beliefs.reader.nextToTopic:Напред към темата „${nextTopic.title}:topic:“`
        : $localize`:@@beliefs.reader.nextTeaching:Следващо учение`,
    };
  });

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.copiedTimer));

    effect(() => {
      const teachings = this.teachings();
      const index = this.currentIndex();
      const direction = untracked(this.direction);
      teachings.forEach((teaching, i) => teaching.setCurrent(i === index, direction));
    });

    effect(() => {
      const dialog = this.listDialog()?.nativeElement;
      if (!dialog) {
        return;
      }

      const shouldBeOpen = this.listOpen();
      if (shouldBeOpen === dialog.open) {
        return;
      }

      if (shouldBeOpen) {
        dialog.showModal();
        return;
      }

      dialog.close();
    });

    afterNextRender(
      () => {
        // Passive listeners avoid blocking scroll.
        const stage = this.stage()?.nativeElement;
        stage?.addEventListener('touchstart', (event) => this.onTouchStart(event), {
          passive: true,
        });
        stage?.addEventListener('touchend', (event) => this.onTouchEnd(event), { passive: true });
        // Reveal the reader when arriving from another category.
        this.revealBar('auto');
      },
      { injector: this.injector },
    );
  }

  protected trackByTeachingId(_index: number, teaching: TeachingDirective): string {
    return teaching.id;
  }

  protected step(delta: 1 | -1): void {
    const target = this.currentIndex() + delta;
    const direction: StepDirection = delta > 0 ? 'next' : 'prev';

    if (target >= 0 && target < this.teachings().length) {
      this.goTo(target, direction);
      return;
    }

    const topic = delta > 0 ? this.nextCategory() : this.previousCategory();
    if (!topic) {
      return;
    }

    // Forward enters the next topic first; Back enters the previous topic last.
    const fragment = delta > 0 ? undefined : topic.teachingIds.at(-1);
    void this.router.navigate(['/beliefs', topic.path], { fragment, replaceUrl: true });
  }

  protected goTo(index: number, direction?: StepDirection): void {
    const teaching = this.teachings()[index];
    if (!teaching) {
      return;
    }

    this.direction.set(direction ?? (index >= this.currentIndex() ? 'next' : 'prev'));
    this.currentIndex.set(index);
    this.listOpen.set(false);
    this.dockVisibility.reset();
    // The first teaching is the default, so it keeps the URL fragment-free.
    const fragment = index === 0 ? undefined : teaching.id;
    void this.router
      .navigate([], { relativeTo: this.route, fragment, replaceUrl: true })
      .then(() => afterNextRender(() => this.revealBar('smooth'), { injector: this.injector }));
  }

  protected openList(): void {
    this.listOpen.set(true);
  }

  protected closeList(): void {
    this.listOpen.set(false);
  }

  protected onListClick(event: MouseEvent): void {
    // Clicking the backdrop targets the dialog itself.
    if (event.target !== this.listDialog()?.nativeElement) {
      return;
    }

    this.closeList();
  }

  protected async copyLink(): Promise<void> {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      return;
    }

    try {
      await clipboard.writeText(this.document.location.href);
    } catch {
      return; // Clipboard denied/unavailable.
    }

    this.copied.set(true);
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => this.copied.set(false), COPIED_FEEDBACK_MS);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (event.defaultPrevented || modified || this.listOpen()) {
      return;
    }
    if (event.target instanceof Element && event.target.closest(KEY_IGNORED_TARGETS)) {
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.step(1);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.step(-1);
    }
  }

  private onTouchStart(event: TouchEvent): void {
    const touch = event.touches.length === 1 ? event.touches[0] : undefined;
    this.touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }

  private onTouchEnd(event: TouchEvent): void {
    const start = this.touchStart;
    const touch = event.changedTouches[0];
    this.touchStart = null;
    if (!start || !touch) {
      return;
    }

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (
      Math.abs(dx) >= SWIPE_MIN_DISTANCE_PX &&
      Math.abs(dx) > Math.abs(dy) * SWIPE_HORIZONTAL_BIAS
    ) {
      this.step(dx < 0 ? 1 : -1);
    }
  }

  /** Scrolls the progress bar back under the sticky pills when above the viewport. */
  private revealBar(behavior: ScrollBehavior): void {
    const bar = this.bar()?.nativeElement;
    if (!bar || bar.getBoundingClientRect().top >= 0) {
      return;
    }

    const reduceMotion = this.document.defaultView?.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    );
    bar.scrollIntoView({ behavior: reduceMotion?.matches ? 'auto' : behavior, block: 'start' });
  }
}
