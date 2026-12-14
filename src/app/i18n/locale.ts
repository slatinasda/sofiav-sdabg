export const DEFAULT_LOCALE = 'bg' as const;
export const SUPPORTED_LOCALES = ['bg', 'en'] as const;

export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export type LocaleAlternates = Partial<Record<AppLocale, string>>;

interface LocalizeGlobal {
  $localize?: {
    locale?: string;
  };
}

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === 'bg' || value === 'en';
}

/**
 * Returns the active build locale. Localized builds and SSR set `$localize.locale`;
 * non-localized dev/test builds fall back to the Bulgarian source locale.
 */
export function getRuntimeLocale(): AppLocale {
  const locale = (globalThis as LocalizeGlobal).$localize?.locale;
  return isAppLocale(locale) ? locale : DEFAULT_LOCALE;
}

/** Normalizes an injected LOCALE_ID to a supported app locale. */
export function resolveAppLocale(localeId: string | null | undefined): AppLocale {
  return isAppLocale(localeId) ? localeId : getRuntimeLocale();
}

function isExternalUrl(path: string): boolean {
  return /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path);
}

/**
 * Builds a public URL for an app-relative path in the given locale.
 * BG stays at the root; EN is served under `/en/`.
 * External URLs, queries and hashes are preserved.
 */
export function localePath(locale: AppLocale, path: string): string {
  if (isExternalUrl(path)) {
    return path;
  }

  const suffixIndex = path.search(/[?#]/);
  const pathname = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? '' : path.slice(suffixIndex);
  const cleanPath = pathname.replace(/^\/+/, '').replace(/\/+$/, '');

  if (locale === DEFAULT_LOCALE) {
    return `${cleanPath ? `/${cleanPath}` : '/'}${suffix}`;
  }

  return `${cleanPath ? `/en/${cleanPath}` : '/en/'}${suffix}`;
}
