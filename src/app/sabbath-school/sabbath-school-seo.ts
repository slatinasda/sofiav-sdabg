import { getOgImage, PageMeta } from '../shared/services/seo.service';

export const SABBATH_SCHOOL_OG_IMAGE = getOgImage('sabbathSchool');

export const SABBATH_SCHOOL_LESSON_KEYWORD = $localize`:@@sabbathSchool.seo.keyword.lesson:съботен урок`;
export const SABBATH_SCHOOL_SCHOOL_KEYWORD = $localize`:@@sabbathSchool.seo.keyword.school:съботно училище`;

export const SABBATH_SCHOOL_KEYWORDS = [
  SABBATH_SCHOOL_LESSON_KEYWORD,
  SABBATH_SCHOOL_SCHOOL_KEYWORD,
  $localize`:@@sabbathSchool.seo.keyword.groupDiscussion:групова дискусия`,
  $localize`:@@sabbathSchool.seo.keyword.bibleStudy:изучаване на Библията`,
  $localize`:@@sabbathSchool.seo.keyword.adventistLessons:адвентни уроци`,
];

export const SABBATH_SCHOOL_PAGE_META: PageMeta = {
  title: $localize`:@@sabbathSchool.seo.title:Съботен урок`,
  socialTitle: $localize`:@@sabbathSchool.seo.socialTitle:Изучаване на Библията в малки групи`,
  description: $localize`:@@sabbathSchool.seo.description:Тримесечни уроци за съботно училище и групови дискусии. Изучавайте Библията заедно с нас всяка събота.`,
  path: 'sabbath-school',
  image: SABBATH_SCHOOL_OG_IMAGE,
  keywords: SABBATH_SCHOOL_KEYWORDS,
};
