import {
  DestroyRef,
  Directive,
  ElementRef,
  NgZone,
  afterNextRender,
  inject,
  output,
} from '@angular/core';

import { getShortColumnCount } from './latest-sermons-layout';

/**
 * Measures the host grid and emits how many 9:16 Short tiles fit in one row.
 * Resize observation runs outside Angular, and only capacity changes are
 * emitted so unchanged widths do not trigger extra change detection.
 */
@Directive({
  selector: '[appShortsGridFit]',
})
export class ShortsGridFitDirective {
  readonly capacityChange = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  private destroyed = false;
  private capacity = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
    });

    afterNextRender(() => {
      this.updateCapacity();
      this.observeResize();
    });
  }

  private observeResize(): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const grid = this.host.nativeElement;
    this.zone.runOutsideAngular(() => {
      const observer = new ResizeObserver(() => {
        if (!this.destroyed) {
          this.zone.run(() => this.updateCapacity());
        }
      });
      observer.observe(grid);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private updateCapacity(): void {
    const grid = this.host.nativeElement;
    const gap = Number.parseFloat(getComputedStyle(grid).columnGap);
    const capacity = getShortColumnCount(grid.getBoundingClientRect().width, gap);

    if (capacity === this.capacity) {
      return;
    }

    this.capacity = capacity;
    this.capacityChange.emit(capacity);
  }
}
