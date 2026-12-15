import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideReaderSettings } from '../../shared/components/reader-settings/reader-settings.service';
import { SeoService } from '../../shared/services/seo.service';
import { ThemeService } from '../../theme.service';
import { DoctrineOfChurchComponent } from '../doctrine-of-church/doctrine-of-church.component';
import { DoctrineOfGodComponent } from '../doctrine-of-god/doctrine-of-god.component';
import { DoctrineOfHumanityComponent } from '../doctrine-of-humanity/doctrine-of-humanity.component';
import { DoctrineOfLivingComponent } from '../doctrine-of-living/doctrine-of-living.component';
import { DoctrineOfRestorationComponent } from '../doctrine-of-restoration/doctrine-of-restoration.component';
import { DoctrineOfSalvationComponent } from '../doctrine-of-salvation/doctrine-of-salvation.component';

let harness: RouterTestingHarness | undefined;

/** Opens a URL with the real category components. */
async function open(url: string): Promise<{ root: HTMLElement; router: Router }> {
  TestBed.configureTestingModule({
    providers: [
      provideReaderSettings('beliefs'),
      // jsdom lacks matchMedia; the reader only reads resolvedTheme.
      { provide: ThemeService, useValue: { resolvedTheme: signal('light') } },
      { provide: SeoService, useValue: { setPageMeta: vi.fn() } },
      provideRouter([
        { path: 'beliefs/god', component: DoctrineOfGodComponent },
        { path: 'beliefs/humanity', component: DoctrineOfHumanityComponent },
        { path: 'beliefs/salvation', component: DoctrineOfSalvationComponent },
        { path: 'beliefs/church', component: DoctrineOfChurchComponent },
        { path: 'beliefs/living', component: DoctrineOfLivingComponent },
        { path: 'beliefs/restoration', component: DoctrineOfRestorationComponent },
      ]),
    ],
  });
  harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  harness.detectChanges();
  return { root: harness.routeNativeElement as HTMLElement, router: TestBed.inject(Router) };
}

const visibleIds = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('article.teaching'))
    .filter((article) => !article.hidden)
    .map((article) => article.id);

const button = (root: HTMLElement, selector: string) =>
  root.querySelector(selector) as HTMLButtonElement;

/** Lets the router settle and updates the view. */
async function settle(root: HTMLElement): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  harness?.detectChanges();
  void root;
}

describe('BeliefReaderComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    }) as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    }) as unknown as () => void;
  });

  it('shows the first teaching by default and hides the rest', async () => {
    const { root } = await open('/beliefs/god');

    expect(visibleIds(root)).toEqual(['holy-scriptures']);
    expect(root.querySelector('.reader__position')?.textContent).toContain('1');
  });

  it('opens the teaching named in the URL fragment', async () => {
    const { root } = await open('/beliefs/god#the-son');

    expect(visibleIds(root)).toEqual(['the-son']);
  });

  it('falls back to the first teaching for an unknown fragment', async () => {
    const { root } = await open('/beliefs/god#nope');

    expect(visibleIds(root)).toEqual(['holy-scriptures']);
  });

  it('steps with Next / Back and keeps the step in the URL fragment', async () => {
    const { root, router } = await open('/beliefs/god');

    button(root, '.reader__nav .reader-btn--next').click();
    await settle(root);
    expect(router.url).toBe('/beliefs/god#the-trinity');

    button(root, '.reader__nav .reader-btn--prev').click();
    await settle(root);
    // The first teaching is the default, so it keeps the URL clean.
    expect(router.url).toBe('/beliefs/god');
  });

  it('shows the position row, the segments and the reading time', async () => {
    const { root } = await open('/beliefs/church#baptism');

    expect(root.querySelectorAll('.reader__seg')).toHaveLength(7);
    expect(root.querySelectorAll('.reader__seg.is-done')).toHaveLength(3);
    expect(root.querySelector('.reader__seg.is-current')?.getAttribute('aria-current')).toBe(
      'step',
    );
    expect(root.querySelector('.reader__meta')?.textContent).toMatch(/мин/);
  });

  it('jumps to a teaching from its progress segment', async () => {
    const { root, router } = await open('/beliefs/god');

    button(root, '.reader__seg:nth-child(4)').click();
    await settle(root);

    expect(router.url).toBe('/beliefs/god#the-son');
  });

  describe('topic boundaries', () => {
    it('Next on the last teaching opens the next topic, marked by color and an accessible name', async () => {
      const { root, router } = await open('/beliefs/humanity#nature-of-humanity');
      const next = button(root, '.reader__nav .reader-btn--next');

      expect(next.classList).toContain('is-topic');
      expect(next.getAttribute('aria-label')).toContain('Спасението');
      // The visible label is not replaced by the topic name.
      expect(next.textContent?.trim()).toBe('Напред');

      next.click();
      await settle(root);
      expect(router.url).toBe('/beliefs/salvation');
    });

    it('Back on the first teaching opens the previous topic at its last teaching', async () => {
      const { root, router } = await open('/beliefs/humanity');
      const back = button(root, '.reader__nav .reader-btn--prev');

      expect(back.classList).toContain('is-topic');
      expect(back.getAttribute('aria-label')).toContain('Бог');

      back.click();
      await settle(root);
      expect(router.url).toBe('/beliefs/god#the-holy-spirit');
    });

    it('does not recolor Back / Next inside a topic', async () => {
      const { root } = await open('/beliefs/church#baptism');

      expect(root.querySelector('.reader__nav .is-topic')).toBeNull();
    });

    it('disables Back on the very first teaching and Next on the very last', async () => {
      const first = await open('/beliefs/god');
      expect(button(first.root, '.reader__nav .reader-btn--prev').disabled).toBe(true);
      TestBed.resetTestingModule();

      const last = await open('/beliefs/restoration#new-earth');
      const next = button(last.root, '.reader__nav .reader-btn--next');
      expect(next.disabled).toBe(true);
      expect(next.textContent?.trim()).toBe('Край');
    });
  });

  describe('keyboard', () => {
    const press = (
      key: string,
      init: KeyboardEventInit = {},
      target: EventTarget = document.body,
    ) => target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }));

    it('steps with the arrow keys', async () => {
      const { root, router } = await open('/beliefs/god');

      press('ArrowRight');
      await settle(root);
      expect(router.url).toBe('/beliefs/god#the-trinity');

      press('ArrowLeft');
      await settle(root);
      expect(router.url).toBe('/beliefs/god');
    });

    it('keeps up with quick repeated presses instead of losing steps', async () => {
      const { root, router } = await open('/beliefs/god');

      // Three presses before the router has had a chance to update the URL.
      press('ArrowRight');
      press('ArrowRight');
      press('ArrowRight');
      await settle(root);

      expect(router.url).toBe('/beliefs/god#the-son');
      expect(visibleIds(root)).toEqual(['the-son']);
    });

    it('ignores arrows with a modifier key', async () => {
      const { root, router } = await open('/beliefs/god');

      press('ArrowRight', { shiftKey: true });
      press('ArrowRight', { ctrlKey: true });
      await settle(root);

      expect(router.url).toBe('/beliefs/god');
    });

    it('leaves arrows alone inside form fields', async () => {
      const { root, router } = await open('/beliefs/god');
      const input = document.createElement('input');
      document.body.append(input);

      press('ArrowRight', {}, input);
      await settle(root);
      input.remove();

      expect(router.url).toBe('/beliefs/god');
    });
  });

  describe('quick list', () => {
    it('lists the topic, marks the current teaching and jumps on pick', async () => {
      const { root, router } = await open('/beliefs/church#baptism');
      expect(root.querySelector('.reader-sheet__item')).toBeNull();

      button(root, '.reader__count').click();
      await settle(root);
      const items = Array.from(root.querySelectorAll<HTMLButtonElement>('.reader-sheet__item'));

      expect(items).toHaveLength(7);
      expect(items[3].classList).toContain('is-active');

      items[5].click();
      await settle(root);
      expect(router.url).toBe('/beliefs/church#spiritual-gifts');
      expect(root.querySelector('.reader-sheet__item')).toBeNull();
    });
  });

  describe('phone dock', () => {
    it('is never re-created while stepping, only updated', async () => {
      const { root } = await open('/beliefs/god');
      const dock = root.querySelector('.reader__dock');
      const buttons = Array.from(root.querySelectorAll('.reader__dock button'));

      button(root, '.reader__dock .reader-btn--next').click();
      await settle(root);

      expect(root.querySelector('.reader__dock')).toBe(dock);
      expect(Array.from(root.querySelectorAll('.reader__dock button'))).toEqual(buttons);
      expect(root.querySelector('.reader__count')?.textContent).toContain('2 / 5');
    });
  });

  describe('copy link', () => {
    it('copies the current address and confirms', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      const { root } = await open('/beliefs/god#the-son');

      button(root, '.reader__share').click();
      await settle(root);

      // Router uses a mock location; assert the real browser URL was copied.
      expect(writeText).toHaveBeenCalledWith(document.location.href);
      expect(root.querySelector('.reader__share .fa-check')).not.toBeNull();
    });
  });
});
