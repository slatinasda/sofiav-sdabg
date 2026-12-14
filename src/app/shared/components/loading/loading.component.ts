import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// Page/section loading spinner. It stays invisible for `delay` ms and then fades in
// (see .fade-in-delayed in styles/partials/_motion.scss), so quick loads never flash it.
@Component({
  standalone: true,
  selector: 'app-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="app-loading fade-in-delayed"
      role="status"
      aria-live="polite"
      [style.--fade-in-delay.ms]="delay()"
    >
      <div class="spinner-border text-primary" aria-hidden="true"></div>
      <span class="visually-hidden">{{ label() }}</span>
    </div>
  `,
  styles: [
    `
      .app-loading {
        display: flex;
        justify-content: center;
        padding: 3rem 0;
      }
    `,
  ],
})
export class LoadingComponent {
  readonly label = input('Зареждане...');
  readonly delay = input(200);
}
