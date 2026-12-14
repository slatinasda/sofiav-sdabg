import type { AppLocale } from '../i18n/locale';
import { parseBibleReference } from './bible-reference';

const BIBLE_VERSION = {
  bg: 'BPB',
  en: 'NKJV',
} as const satisfies Record<AppLocale, string>;

const BIBLE_GATEWAY_PASSAGE_URL = 'https://www.biblegateway.com/passage/?';

function localizeQuery(query: string, locale: AppLocale): string {
  if (locale !== 'en') {
    return query;
  }

  const reference = parseBibleReference(query);
  if (!reference) {
    return query;
  }

  return `${reference.book.enFull} ${reference.passage}`;
}

export function bibleGatewayUrl(query: string, locale: AppLocale): string {
  const params = new URLSearchParams({
    search: localizeQuery(query, locale),
    version: BIBLE_VERSION[locale],
  });

  return `${BIBLE_GATEWAY_PASSAGE_URL}${params.toString()}`;
}

export function localizeBibleReference(label: string, query: string, locale: AppLocale): string {
  if (locale !== 'en') {
    return label;
  }

  const reference = parseBibleReference(label);
  if (reference) {
    return `${reference.book.enShort} ${reference.passage}`;
  }

  const queryReference = parseBibleReference(query);
  if (queryReference) {
    return `${queryReference.book.enShort} ${label.trim()}`;
  }

  return label;
}
