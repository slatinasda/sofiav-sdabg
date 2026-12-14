import { TestBed } from '@angular/core/testing';

import { SkeletonTextComponent } from './skeleton-text.component';

describe('SkeletonTextComponent', () => {
  it('renders the requested number of lines with a shorter last line', () => {
    const fixture = TestBed.createComponent(SkeletonTextComponent);
    fixture.componentRef.setInput('lines', 4);
    fixture.detectChanges();

    const lines = fixture.nativeElement.querySelectorAll(
      '.skeleton-line',
    ) as NodeListOf<HTMLElement>;
    expect(lines).toHaveLength(4);
    expect(lines[0].style.width).toBe('100%');
    expect(lines[3].style.width).toBe('60%');
  });

  it('always renders at least one line', () => {
    const fixture = TestBed.createComponent(SkeletonTextComponent);
    fixture.componentRef.setInput('lines', 0);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.skeleton-line')).toHaveLength(1);
  });
});
