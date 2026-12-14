import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { LoadingComponent } from './loading.component';

@Component({
  imports: [LoadingComponent],
  template: `
    <app-loading />
    <app-loading variant="skeleton" label="Зареждане на съдържанието">
      <p class="projected-placeholder">placeholder</p>
    </app-loading>
  `,
})
class HostComponent {}

describe('LoadingComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
  });

  it('renders a spinner by default and marks it decorative', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const [spinnerLoading] = fixture.nativeElement.querySelectorAll(
      '.app-loading',
    ) as NodeListOf<HTMLElement>;
    expect(spinnerLoading.classList).toContain('app-loading-spinner');
    expect(spinnerLoading.querySelector('.spinner-border')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(spinnerLoading.querySelector('.visually-hidden')?.textContent).toBe('Зареждане...');
  });

  it('projects skeleton markup inside an aria-hidden wrapper', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const loadings = fixture.nativeElement.querySelectorAll(
      '.app-loading',
    ) as NodeListOf<HTMLElement>;
    const skeletonLoading = loadings[1];
    expect(skeletonLoading.classList).not.toContain('app-loading-spinner');
    expect(skeletonLoading.querySelector('.spinner-border')).toBeNull();

    const projected = skeletonLoading.querySelector('.projected-placeholder');
    expect(projected?.textContent).toBe('placeholder');
    expect(projected?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});
