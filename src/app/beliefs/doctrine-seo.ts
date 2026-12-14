import { getOgImage, PageMeta } from '../shared/services/seo.service';

export interface DoctrineSeo {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly keywords: readonly string[];
}

const DOCTRINE_KEYWORDS: readonly string[] = [
  $localize`:@@beliefs.doctrine.seo.keyword.adventistBeliefs:адвентни вярвания`,
  $localize`:@@beliefs.doctrine.seo.keyword.biblicalTeachings:библейски учения`,
];

export function doctrinePageMeta(doctrine: DoctrineSeo): PageMeta {
  return {
    title: doctrine.title,
    socialTitle: $localize`:@@beliefs.doctrine.seo.socialTitle:${doctrine.title}:doctrineTitle:: библейското учение`,
    description: doctrine.description,
    path: `beliefs/${doctrine.slug}`,
    image: getOgImage('beliefs'),
    keywords: [...doctrine.keywords, ...DOCTRINE_KEYWORDS],
  };
}
