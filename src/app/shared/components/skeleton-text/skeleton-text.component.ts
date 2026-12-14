import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgFor } from '@angular/common';

// Decorative paragraph placeholder with a shorter last line; use inside
// <app-loading variant="skeleton">.
@Component({
  standalone: true,
  selector: 'app-skeleton-text',
  imports: [NgFor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      *ngFor="let width of widths()"
      class="skeleton skeleton-line"
      [style.width.%]="width"
    ></div>
  `,
  styles: [
    `
      :host {
        display: block;
        margin-bottom: 1.25rem;
      }

      .skeleton-line {
        margin-bottom: 0.6rem;
      }
    `,
  ],
})
export class SkeletonTextComponent {
  private static readonly WIDTHS = [100, 96, 100, 92, 98, 94];

  readonly lines = input(3);
  protected readonly widths = computed(() => {
    const count = Math.max(1, Math.trunc(this.lines()));
    return Array.from({ length: count }, (_, index) =>
      index === count - 1 && count > 1
        ? 60
        : SkeletonTextComponent.WIDTHS[index % SkeletonTextComponent.WIDTHS.length],
    );
  });
}
