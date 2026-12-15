import { Type, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideReaderSettings } from '../shared/components/reader-settings/reader-settings.service';
import { SeoService } from '../shared/services/seo.service';
import { ThemeService } from '../theme.service';
import { BELIEF_CATEGORIES } from './beliefs-categories';
import { DoctrineOfChurchComponent } from './doctrine-of-church/doctrine-of-church.component';
import { DoctrineOfGodComponent } from './doctrine-of-god/doctrine-of-god.component';
import { DoctrineOfHumanityComponent } from './doctrine-of-humanity/doctrine-of-humanity.component';
import { DoctrineOfLivingComponent } from './doctrine-of-living/doctrine-of-living.component';
import { DoctrineOfRestorationComponent } from './doctrine-of-restoration/doctrine-of-restoration.component';
import { DoctrineOfSalvationComponent } from './doctrine-of-salvation/doctrine-of-salvation.component';

const CATEGORY_COMPONENTS: Record<string, Type<unknown>> = {
  god: DoctrineOfGodComponent,
  humanity: DoctrineOfHumanityComponent,
  salvation: DoctrineOfSalvationComponent,
  church: DoctrineOfChurchComponent,
  living: DoctrineOfLivingComponent,
  restoration: DoctrineOfRestorationComponent,
};

function render(path: string): HTMLElement {
  const fixture = TestBed.createComponent(CATEGORY_COMPONENTS[path]);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('belief categories', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideReaderSettings('beliefs'),
        // jsdom lacks matchMedia; the reader only reads resolvedTheme.
        { provide: ThemeService, useValue: { resolvedTheme: signal('light') } },
        { provide: SeoService, useValue: { setPageMeta: vi.fn() } },
      ],
    });
  });

  it('has a template for every category', () => {
    expect(Object.keys(CATEGORY_COMPONENTS).sort()).toEqual(
      BELIEF_CATEGORIES.map((category) => category.path).sort(),
    );
  });

  it.each(BELIEF_CATEGORIES.map((category) => [category.path, category] as const))(
    'the %s template lists exactly the teachings the reader expects',
    (path, category) => {
      const root = render(path);
      const reader = root.querySelector('[appBeliefReader]');
      const ids = Array.from(root.querySelectorAll('article.teaching')).map((a) => a.id);

      expect(reader?.getAttribute('category')).toBe(path);
      expect(ids).toEqual([...category.teachingIds]);
    },
  );

  it('numbers the 28 teachings 1..28 in reading order across all categories', () => {
    const numbers = BELIEF_CATEGORIES.flatMap((category) =>
      Array.from(render(category.path).querySelectorAll('.teaching-number')).map((n) =>
        Number(n.textContent),
      ),
    );

    expect(numbers).toEqual(Array.from({ length: 28 }, (_, index) => index + 1));
  });

  it('shows only the first teaching of a category until the reader steps', () => {
    const root = render('church');
    const visible = Array.from(root.querySelectorAll<HTMLElement>('article.teaching')).filter(
      (article) => !article.hidden,
    );

    expect(visible.map((article) => article.id)).toEqual(['the-church']);
  });
});
