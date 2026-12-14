import { LOCALE_ID, inject } from '@angular/core';
import churchInfo from './church-info.json';
import { AppLocale, DEFAULT_LOCALE, getRuntimeLocale, isAppLocale } from '../i18n/locale';

export interface ChurchInfo {
  name: string;
  shortName: string;
  familyName: string;
  placeName: string;
  abbreviation: string;
  description: string;
  city: string;
  district: string;
}

const CHURCH_INFO_BY_LOCALE = churchInfo as Record<AppLocale, ChurchInfo>;

export function getChurchInfo(locale: string | null | undefined = getRuntimeLocale()): ChurchInfo {
  return CHURCH_INFO_BY_LOCALE[isAppLocale(locale) ? locale : DEFAULT_LOCALE];
}

export function injectChurchInfo(): ChurchInfo {
  return getChurchInfo(inject(LOCALE_ID));
}
