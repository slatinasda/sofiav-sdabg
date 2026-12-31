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

export interface ChurchLinks {
  youtubeChannelUrl: string;
  youtubeVideosUrl: string;
  youtubeShortsUrl: string;
  xUrl: string;
  facebookUrl: string;
  githubUrl: string;
  musescoreUrl: string;
}

interface ChurchInfoData {
  links: ChurchLinks;
  bg: ChurchInfo;
  en: ChurchInfo;
}

const CHURCH_INFO_DATA = churchInfo as ChurchInfoData;

export const CHURCH_LINKS: ChurchLinks = CHURCH_INFO_DATA.links;

export function getChurchInfo(locale: string | null | undefined = getRuntimeLocale()): ChurchInfo {
  const localeKey: AppLocale = isAppLocale(locale) ? locale : DEFAULT_LOCALE;
  return CHURCH_INFO_DATA[localeKey];
}

export function injectChurchInfo(): ChurchInfo {
  return getChurchInfo(inject(LOCALE_ID));
}
