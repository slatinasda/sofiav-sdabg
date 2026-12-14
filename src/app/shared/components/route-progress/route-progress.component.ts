import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
  type Event as RouterEvent,
} from '@angular/router';

type ProgressState = 'idle' | 'loading' | 'finishing';

// Navigations faster than this never show the bar (cached/prerendered routes feel instant).
const SHOW_DELAY_MS = 150;
// How long the "finish" sweep + fade runs before the bar resets (matches the CSS).
const FINISH_MS = 400;

// Thin progress bar for route changes. Router navigation spans lazy-route chunk loading and
// resolvers, which is exactly where the page used to look frozen. Browser-only.
@Component({
  standalone: true,
  selector: 'app-route-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="route-progress"
      [class.is-loading]="state() === 'loading'"
      [class.is-finishing]="state() === 'finishing'"
      aria-hidden="true"
    >
      <div class="route-progress-bar"></div>
    </div>
  `,
  styleUrls: ['./route-progress.component.scss'],
})
export class RouteProgressComponent {
  protected readonly state = signal<ProgressState>('idle');

  private showTimer?: ReturnType<typeof setTimeout>;
  private hideTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.clearTimers());

    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      return;
    }

    inject(Router)
      .events.pipe(takeUntilDestroyed(destroyRef))
      .subscribe((event) => this.handleNavigationEvent(event));
  }

  private handleNavigationEvent(event: RouterEvent): void {
    if (event instanceof NavigationStart) {
      this.start();
      return;
    }

    if (
      event instanceof NavigationEnd ||
      event instanceof NavigationCancel ||
      event instanceof NavigationError ||
      event instanceof NavigationSkipped
    ) {
      this.finish();
    }
  }

  private start(): void {
    this.clearTimers();

    // A redirect or superseded navigation while the bar is already up: keep it running.
    if (this.state() !== 'idle') {
      this.state.set('loading');
      return;
    }

    this.showTimer = setTimeout(() => this.state.set('loading'), SHOW_DELAY_MS);
  }

  private finish(): void {
    clearTimeout(this.showTimer);

    if (this.state() !== 'loading') {
      return;
    }

    this.state.set('finishing');
    this.hideTimer = setTimeout(() => this.state.set('idle'), FINISH_MS);
  }

  private clearTimers(): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
  }
}
