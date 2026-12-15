import { CommonModule, Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  LOCALE_ID,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from '@ng-bootstrap/ng-bootstrap';

import { LanguageAlternatesService } from '../../../i18n/language-alternates.service';
import { SUPPORTED_LOCALES, localePath, resolveAppLocale } from '../../../i18n/locale';
import type { AppLocale } from '../../../i18n/locale';
import { ThemeMode, ThemeService } from '../../../theme.service';

interface ThemeModeOption {
  value: ThemeMode;
  label: string;
  icon: string;
}

/** Cycle order of the header button: system -> light -> dark -> system. */
export const THEME_MODES: readonly ThemeModeOption[] = [
  { value: 'system', label: $localize`:@@theme.mode.system:Системна тема`, icon: 'fa-desktop' },
  { value: 'light', label: $localize`:@@theme.mode.light:Светла тема`, icon: 'fa-sun' },
  { value: 'dark', label: $localize`:@@theme.mode.dark:Тъмна тема`, icon: 'fa-moon' },
];

/** Language names are always written in their own language, never translated. */
const LANGUAGE_NAMES: Record<AppLocale, string> = { bg: 'Български', en: 'English' };

const TOAST_MS = 1600;

/**
 * Language + theme controls.
 * - `pill` (desktop header): one joined control — language dropdown and a theme button that
 *   cycles system / light / dark, with a short toast confirming the new mode.
 * - `drawer` (mobile menu): language links and a three-way theme switch, always visible.
 */
@Component({
  selector: 'app-site-preferences',
  standalone: true,
  imports: [CommonModule, NgbDropdown, NgbDropdownToggle, NgbDropdownMenu, NgbDropdownItem],
  templateUrl: './site-preferences.component.html',
  styleUrls: ['./site-preferences.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SitePreferencesComponent {
  readonly variant = input<'pill' | 'drawer'>('pill');

  private readonly location = inject(Location);
  private readonly alternatesService = inject(LanguageAlternatesService);
  private readonly themeService = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private toastTimer?: ReturnType<typeof setTimeout>;

  protected readonly currentLocale: AppLocale = resolveAppLocale(inject(LOCALE_ID));
  protected readonly locales = SUPPORTED_LOCALES;
  protected readonly languageNames = LANGUAGE_NAMES;
  protected readonly themeModes = THEME_MODES;

  protected readonly currentMode = computed(
    () => THEME_MODES.find((mode) => mode.value === this.themeService.mode()) ?? THEME_MODES[0],
  );
  protected readonly toast = signal<string | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
  }

  protected hrefFor(locale: AppLocale): string {
    const currentPath = this.location.path(true) || '/';
    const alternates = this.alternatesService.routeAlternates();
    if (!alternates) {
      return localePath(locale, currentPath);
    }

    const targetPath = alternates.paths[locale] ?? alternates.fallbackPath;
    return localePath(locale, targetPath ?? currentPath);
  }

  protected cycleTheme(): void {
    const index = THEME_MODES.findIndex((mode) => mode.value === this.themeService.mode());
    this.setTheme(THEME_MODES[(index + 1) % THEME_MODES.length], true);
  }

  protected setTheme(option: ThemeModeOption, announce = false): void {
    this.themeService.setMode(option.value);
    if (!announce) {
      return;
    }

    clearTimeout(this.toastTimer);
    this.toast.set(option.label);
    this.toastTimer = setTimeout(() => this.toast.set(null), TOAST_MS);
  }
}
