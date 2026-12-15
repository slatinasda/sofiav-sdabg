import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { BulgarianOnlyBadgeComponent } from './bulgarian-only-badge.component';

function render(locale: string, variant?: 'inline' | 'overlay'): HTMLElement {
  TestBed.configureTestingModule({
    imports: [BulgarianOnlyBadgeComponent],
    providers: [{ provide: LOCALE_ID, useValue: locale }],
  });
  const fixture = TestBed.createComponent(BulgarianOnlyBadgeComponent);
  if (variant) {
    fixture.componentRef.setInput('variant', variant);
  }
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('BulgarianOnlyBadgeComponent', () => {
  it('is hidden in the Bulgarian site, where everything is Bulgarian', () => {
    expect(render('bg').hasAttribute('hidden')).toBe(true);
  });

  it('is shown in the English site', () => {
    expect(render('en').hasAttribute('hidden')).toBe(false);
  });

  it('renders as an inline chip by default', () => {
    expect(render('en').classList).not.toContain('badge--overlay');
  });

  it('marks the overlay variant with a modifier class', () => {
    expect(render('en', 'overlay').classList).toContain('badge--overlay');
  });
});
