import { Injectable, signal } from '@angular/core';
import type { LocaleAlternates } from './locale';

export interface RouteAlternates {
  paths: LocaleAlternates;
  fallbackPath?: string;
}

/** Route-level alternate app paths for the language switcher (e.g. translated blog posts/categories). */
@Injectable({
  providedIn: 'root',
})
export class LanguageAlternatesService {
  private readonly state = signal<RouteAlternates | null>(null);
  readonly routeAlternates = this.state.asReadonly();

  set(paths: LocaleAlternates, fallbackPath?: string): void {
    this.state.set({ paths, fallbackPath });
  }

  clear(): void {
    this.state.set(null);
  }
}
