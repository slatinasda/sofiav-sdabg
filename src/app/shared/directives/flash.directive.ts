import { Directive, ElementRef, HostListener, Input, inject } from '@angular/core';

const FLASH_CLASS = 'flash-highlight';
const FLASH_ANIMATION = 'flash-highlight';

// Flashes the host background when the bound value changes to a truthy value.
// Bump a counter to retrigger it: <div [appFlash]="copyCount">.
// Colour can be customized with `--flash-color`.
@Directive({
  selector: '[appFlash]',
  standalone: true,
})
export class FlashDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private initialised = false;
  private last: unknown;

  @Input() set appFlash(value: unknown) {
    const changed = this.initialised && value !== this.last;
    this.initialised = true;
    this.last = value;

    if (changed && value) {
      this.flash();
    }
  }

  @HostListener('animationend', ['$event'])
  onAnimationEnd(event: AnimationEvent): void {
    if (event.target === this.host && event.animationName === FLASH_ANIMATION) {
      this.host.classList.remove(FLASH_CLASS);
    }
  }

  private flash(): void {
    // Removing then re-adding the class restarts the animation if it is still running.
    this.host.classList.remove(FLASH_CLASS);
    void this.host.offsetWidth;
    this.host.classList.add(FLASH_CLASS);
  }
}
