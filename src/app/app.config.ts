import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection,
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptorsFromDi } from '@angular/common/http';
import { provideRouter, withViewTransitions } from '@angular/router';

import { AppTitleService } from './app-title.service';
import { appRoutes } from './app-routes';
import { skipSamePageTransition } from './view-transition';
import { DEFAULT_LOCALE, getRuntimeLocale, isAppLocale } from './i18n/locale';
import { setMomentLocale } from './i18n/moment-locale';

export const appConfig: ApplicationConfig = {
  providers: [
    // Cross-fade page changes; skip fragment/query-only updates on the same page (tabs, steppers).
    provideRouter(
      appRoutes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: skipSamePageTransition,
      }),
    ),
    provideHttpClient(withFetch(), withInterceptorsFromDi()),
    provideZoneChangeDetection(),
    AppTitleService,
    // Localized builds set $localize.locale per locale; dev/test fall back to the BG source locale.
    { provide: LOCALE_ID, useFactory: getRuntimeLocale },
    provideAppInitializer(() => {
      const locale = inject(LOCALE_ID);
      setMomentLocale(isAppLocale(locale) ? locale : DEFAULT_LOCALE);
    }),
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
  ],
};
