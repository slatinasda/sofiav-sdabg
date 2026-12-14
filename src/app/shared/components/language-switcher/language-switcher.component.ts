import { CommonModule, Location } from '@angular/common';
import { Component, LOCALE_ID, inject } from '@angular/core';

import { localePath, resolveAppLocale } from '../../../i18n/locale';
import type { AppLocale } from '../../../i18n/locale';
import { LanguageAlternatesService } from '../../../i18n/language-alternates.service';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './language-switcher.component.html',
  styleUrls: ['./language-switcher.component.scss'],
})
export class LanguageSwitcherComponent {
  private readonly location = inject(Location);
  private readonly alternatesService = inject(LanguageAlternatesService);

  protected readonly currentLocale: AppLocale = resolveAppLocale(inject(LOCALE_ID));

  protected hrefFor(locale: AppLocale): string {
    const routeAlternates = this.alternatesService.routeAlternates();
    if (!routeAlternates) {
      return localePath(locale, this.location.path(true) || '/');
    }

    const alternatePath = routeAlternates.paths[locale];
    if (alternatePath !== undefined) {
      return localePath(locale, alternatePath);
    }
    if (routeAlternates.fallbackPath) {
      return localePath(locale, routeAlternates.fallbackPath);
    }

    return localePath(locale, this.location.path(true) || '/');
  }
}
