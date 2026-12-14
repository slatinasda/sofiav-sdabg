import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIf } from '@angular/common';

// Delayed-fade loading state: a centered spinner by default, or a skeleton wrapper around
// projected placeholder markup (announced once to screen readers).
@Component({
  standalone: true,
  selector: 'app-loading',
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="app-loading fade-in-delayed"
      [class.app-loading-spinner]="variant() === 'spinner'"
      role="status"
      aria-live="polite"
      [style.--fade-in-delay.ms]="delay()"
    >
      <span class="visually-hidden">{{ label() }}</span>
      <div
        *ngIf="variant() === 'spinner'; else skeleton"
        class="spinner-border text-primary"
        aria-hidden="true"
      ></div>
      <ng-template #skeleton>
        <div aria-hidden="true"><ng-content></ng-content></div>
      </ng-template>
    </div>
  `,
  styles: [
    `
      .app-loading-spinner {
        display: flex;
        justify-content: center;
        padding: 3rem 0;
      }
    `,
  ],
})
export class LoadingComponent {
  readonly variant = input<'spinner' | 'skeleton'>('spinner');
  readonly label = input($localize`:@@common.loading:Зареждане...`);
  readonly delay = input(200);
}
