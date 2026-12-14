import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { FlashDirective } from './flash.directive';

@Component({
  standalone: true,
  imports: [FlashDirective],
  template: `<div id="target" [appFlash]="trigger()"></div>`,
})
class HostComponent {
  // A signal, so the binding updates regardless of the host's change detection strategy.
  readonly trigger = signal<unknown>(0);
}

describe('FlashDirective', () => {
  function setup() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const target = fixture.nativeElement.querySelector('#target') as HTMLElement;
    return { fixture, target };
  }

  it('does not flash on the first binding', () => {
    const { target } = setup();
    expect(target.classList.contains('flash-highlight')).toBe(false);
  });

  it('flashes when the bound value changes to a truthy value', () => {
    const { fixture, target } = setup();

    fixture.componentInstance.trigger.set(1);
    fixture.detectChanges();

    expect(target.classList.contains('flash-highlight')).toBe(true);
  });

  it('retriggers on every change, not only the first', () => {
    const { fixture, target } = setup();

    fixture.componentInstance.trigger.set(1);
    fixture.detectChanges();
    target.classList.remove('flash-highlight');

    fixture.componentInstance.trigger.set(2);
    fixture.detectChanges();

    expect(target.classList.contains('flash-highlight')).toBe(true);
  });

  it('does not flash when the value changes to something falsy', () => {
    const { fixture, target } = setup();

    fixture.componentInstance.trigger.set(1);
    fixture.detectChanges();
    target.classList.remove('flash-highlight');

    fixture.componentInstance.trigger.set(0);
    fixture.detectChanges();

    expect(target.classList.contains('flash-highlight')).toBe(false);
  });

  it('removes the class when the animation ends', () => {
    const { fixture, target } = setup();

    fixture.componentInstance.trigger.set(1);
    fixture.detectChanges();

    const end = new Event('animationend', { bubbles: true });
    Object.defineProperty(end, 'animationName', { value: 'flash-highlight' });
    target.dispatchEvent(end);

    expect(target.classList.contains('flash-highlight')).toBe(false);
  });
});
