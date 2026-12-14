import type { AppLocale, LocaleAlternates } from '../../i18n/locale';

/**
 * Blog summary fields use app-relative paths without locale prefix.
 * `lang` is the article content language; `alternates` maps real translation app paths (if any).
 */
export interface BlogPostSummary {
  slug: string;
  year: string;
  month: string;
  path: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  categoryKey: string;
  categoryLabel: string;
  categorySlug: string;
  author: string;
  cover?: string;
  lang: AppLocale;
  alternates: LocaleAlternates;
  folder: string;
}

export interface BlogPost extends BlogPostSummary {
  contentHtml: string;
}

export interface BlogCategory {
  key: string;
  label: string;
  slug: string;
}
