import {
  DestroyRef,
  Directive,
  ElementRef,
  NgZone,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';

import { MAX_VISIBLE_CATEGORIES, getVisibleCategoryIndices } from './category-chip-layout';

/**
 * Fits category pills on one line by measuring an invisible twin row.
 * The host element is the visible row; `measureContainer` must contain one
 * measuring pill per category, plus "Всички" first and the "+N още" pill last.
 */
@Directive({
  selector: '[appCategoryChipsFit]',
})
export class CategoryChipsFitDirective {
  readonly categories = input.required<readonly string[]>();
  readonly activeCategory = input<string | null>(null);
  readonly measureContainer = input.required<HTMLElement>();
  readonly visibleCategoriesChange = output<string[]>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private viewReady = false;
  private destroyed = false;
  private fitScheduled = false;
  private lastVisible: string[] = [];

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
    });

    effect(() => {
      this.categories();
      this.activeCategory();

      if (!this.viewReady) {
        return;
      }

      untracked(() => this.scheduleFit());
    });

    afterNextRender(() => {
      this.viewReady = true;
      this.observeResize();
      this.scheduleFit();
      // Pill widths change once the web font swaps in.
      void document.fonts?.ready.then(() => {
        if (!this.destroyed) {
          this.zone.run(() => this.scheduleFit());
        }
      });
    });
  }

  private observeResize(): void {
    const row = this.host.nativeElement;
    this.zone.runOutsideAngular(() => {
      const observer = new ResizeObserver(() => {
        if (!this.destroyed) {
          this.zone.run(() => this.scheduleFit());
        }
      });
      observer.observe(row);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // Deferred so emitting the new visible list never changes bindings mid-change-detection.
  private scheduleFit(): void {
    if (this.fitScheduled || this.destroyed) {
      return;
    }

    this.fitScheduled = true;
    Promise.resolve().then(() => {
      this.fitScheduled = false;
      this.fit();
    });
  }

  private fit(): void {
    if (this.destroyed) {
      return;
    }

    const row = this.host.nativeElement;
    const measure = this.measureContainer();
    const categories = this.categories();
    const widths = Array.from(measure.children).map((el) => el.getBoundingClientRect().width);
    const categoryWidths = widths.slice(1, -1);

    if (widths.length < 2 || categoryWidths.length !== categories.length) {
      return;
    }

    const activeCategory = this.activeCategory();
    const activeIndex = activeCategory ? categories.indexOf(activeCategory) : -1;
    const indices = getVisibleCategoryIndices({
      allWidth: widths[0],
      moreWidth: widths[widths.length - 1],
      categoryWidths,
      gap: parseFloat(getComputedStyle(row).columnGap) || 0,
      availableWidth: row.clientWidth,
      activeIndex,
      maxVisible: MAX_VISIBLE_CATEGORIES,
    });
    const visible = indices.map((index) => categories[index]);

    if (this.isSameCategories(visible, this.lastVisible)) {
      return;
    }

    this.lastVisible = visible;
    this.visibleCategoriesChange.emit(visible);
  }

  private isSameCategories(next: readonly string[], previous: readonly string[]): boolean {
    return (
      next.length === previous.length &&
      next.every((category, index) => category === previous[index])
    );
  }
}
