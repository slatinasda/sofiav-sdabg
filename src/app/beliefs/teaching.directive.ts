import { Directive, ElementRef, inject } from '@angular/core';

export type StepDirection = 'next' | 'prev' | 'none';

/** Marks a teaching `<article>` and reads its number, title, and length from the markup. */
@Directive({
  selector: 'article.teaching',
  standalone: true,
})
export class TeachingDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  get id(): string {
    return this.element.id;
  }

  get number(): number {
    return Number.parseInt(this.element.querySelector('.teaching-number')?.textContent ?? '', 10);
  }

  get title(): string {
    return this.element.querySelector('.teaching-title')?.textContent?.trim() ?? '';
  }

  get wordCount(): number {
    const text = this.element.textContent?.trim() ?? '';
    return text ? text.split(/\s+/).length : 0;
  }

  /** Shows or hides the card (hidden content stays prerendered) with a directional slide. */
  setCurrent(current: boolean, direction: StepDirection = 'none'): void {
    const classes = this.element.classList;
    this.element.hidden = !current;
    classes.toggle('teaching--from-next', current && direction === 'next');
    classes.toggle('teaching--from-prev', current && direction === 'prev');
  }
}
