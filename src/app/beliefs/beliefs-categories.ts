/**
 * A belief category. `teachingIds` must match the `<article id>` values in the category template,
 * in reading order; `shortTitle` is the compact label for the category pills.
 */
export interface BeliefCategory {
  readonly path: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly icon: string;
  readonly teachingIds: readonly string[];
}

const god = $localize`:@@beliefs.category.god:Бог`;
const humanity = $localize`:@@beliefs.category.humanity:Човека`;
const salvation = $localize`:@@beliefs.category.salvation:Спасението`;
const church = $localize`:@@beliefs.category.church:Църквата`;

export const BELIEF_CATEGORIES: readonly BeliefCategory[] = [
  {
    path: 'god',
    title: god,
    shortTitle: god,
    icon: 'fa-dove',
    teachingIds: ['holy-scriptures', 'the-trinity', 'the-father', 'the-son', 'the-holy-spirit'],
  },
  {
    path: 'humanity',
    title: humanity,
    shortTitle: humanity,
    icon: 'fa-users',
    teachingIds: ['creation', 'nature-of-humanity'],
  },
  {
    path: 'salvation',
    title: salvation,
    shortTitle: salvation,
    icon: 'fa-life-ring',
    teachingIds: [
      'great-controversy',
      'life-of-jesus',
      'experience-of-salvation',
      'growing-in-christ',
    ],
  },
  {
    path: 'church',
    title: church,
    shortTitle: church,
    icon: 'fa-church',
    teachingIds: [
      'the-church',
      'remnant-mission',
      'unity-in-christ',
      'baptism',
      'lords-supper',
      'spiritual-gifts',
      'gift-of-prophecy',
    ],
  },
  {
    path: 'living',
    title: $localize`:@@beliefs.category.living:Християнския живот`,
    shortTitle: $localize`:@@beliefs.category.living.short:Християнски живот`,
    icon: 'fa-hands-helping',
    teachingIds: [
      'the-law-of-god',
      'the-sabbath',
      'stewardship',
      'christian-behavior',
      'marriage-and-family',
    ],
  },
  {
    path: 'restoration',
    title: $localize`:@@beliefs.category.restoration:Събитията от последното време`,
    shortTitle: $localize`:@@beliefs.category.restoration.short:Последни събития`,
    icon: 'fa-hourglass-half',
    teachingIds: [
      'christ-heavenly-sanctuary',
      'christ-second-coming',
      'death-and-resurrection',
      'millennium',
      'new-earth',
    ],
  },
];

export function findBeliefCategoryIndex(path: string): number {
  return BELIEF_CATEGORIES.findIndex((category) => category.path === path);
}
