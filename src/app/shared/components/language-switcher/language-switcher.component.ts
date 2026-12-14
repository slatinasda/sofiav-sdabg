import { CommonModule, Location } from '@angular/common';
import { Component, LOCALE_ID, inject } from '@angular/core';

import { AppLocale, DEFAULT_LOCALE, isAppLocale, localePath } from '../../../i18n/locale';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './language-switcher.component.html',
  styleUrls: ['./language-switcher.component.scss'],
})
export class LanguageSwitcherComponent {
  private readonly location = inject(Location);
  private readonly localeId = inject(LOCALE_ID);

  protected readonly currentLocale: AppLocale = isAppLocale(this.localeId)
    ? this.localeId
    : DEFAULT_LOCALE;

  protected hrefFor(locale: AppLocale): string {
    return localePath(locale, this.location.path(true) || '/');
  }
}
