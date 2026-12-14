import { ApplicationConfig, LOCALE_ID, provideZoneChangeDetection } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withNoIncrementalHydration,
} from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptorsFromDi } from '@angular/common/http';
import { provideRouter, withViewTransitions } from '@angular/router';

import { AppTitleService } from './app-title.service';
import { appRoutes } from './app-routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // Cross-fades route changes via the View Transitions API (no-op where unsupported/SSR).
    provideRouter(appRoutes, withViewTransitions({ skipInitialTransition: true })),
    provideHttpClient(withFetch(), withInterceptorsFromDi()),
    provideZoneChangeDetection(),
    AppTitleService,
    { provide: LOCALE_ID, useValue: 'bg' },
    provideClientHydration(withEventReplay(), withNoIncrementalHydration()),
  ],
};
