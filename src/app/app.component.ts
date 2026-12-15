import { Component, LOCALE_ID, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgbCollapse } from '@ng-bootstrap/ng-bootstrap';
import { RouteProgressComponent } from './shared/components/route-progress/route-progress.component';
import { CurrentQuarterService } from './sabbath-school/current-quarter.service';
import { AppLocale, resolveAppLocale } from './i18n/locale';
import { injectChurchInfo } from './shared/church-info';
import { SeoService } from './shared/services/seo.service';
import { LanguageSwitcherComponent } from './shared/components/language-switcher/language-switcher.component';
import { ThemeSwitcherComponent } from './shared/components/theme-switcher/theme-switcher.component';

const HEADER_LOGO_BY_LOCALE: Record<AppLocale, string> = {
  bg: 'assets/img/logos/sda-logo-bg.svg',
  en: 'assets/img/logos/sda-logo.svg',
};

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NgbCollapse,
    LanguageSwitcherComponent,
    ThemeSwitcherComponent,
    RouteProgressComponent,
  ],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent {
  mobileMenuOpen = false;

  private readonly seo = inject(SeoService);
  private readonly churchInfo = injectChurchInfo();
  private readonly quarterService = inject(CurrentQuarterService);
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  readonly churchName = this.churchInfo.name;
  readonly churchFamilyName = this.churchInfo.familyName;
  readonly churchPlaceName = this.churchInfo.placeName;
  readonly churchAbbreviation = this.churchInfo.abbreviation;
  readonly headerLogoSrc = HEADER_LOGO_BY_LOCALE[this.locale];
  readonly logoAlt = `${$localize`:@@shell.logoAlt:Лого`} ${this.churchName}`;

  readonly today = Date.now();
  readonly sabbathSchoolLink = `/sabbath-school/${this.quarterService.yearAndQuarter()}`;

  constructor() {
    this.seo.setSiteJsonLd();
  }

  hideMobileMenu(): void {
    this.mobileMenuOpen = false;
  }
}
