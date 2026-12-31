import { CHURCH_LINKS } from '../shared/church-info';

export type ArchiveTabId = 'sermons' | 'shorts';

export interface ArchiveTab {
  id: ArchiveTabId;
  label: string;
  icon: string;
  intro: string;
  viewAllLabel: string;
  youtubeUrl: string;
}

export const DEFAULT_ARCHIVE_TAB: ArchiveTab = {
  id: 'sermons',
  label: $localize`:@@videoArchive.tab.sermons:Проповеди`,
  icon: 'fa-video',
  intro: $localize`:@@videoArchive.tab.sermons.intro:Цели проповеди и богослужения от последните събрания.`,
  viewAllLabel: $localize`:@@videoArchive.viewAll:Вижте всички записи`,
  youtubeUrl: CHURCH_LINKS.youtubeVideosUrl,
};

export const ARCHIVE_TABS: readonly ArchiveTab[] = [
  DEFAULT_ARCHIVE_TAB,
  {
    id: 'shorts',
    label: $localize`:@@videoArchive.tab.shorts:Шортове`,
    icon: 'fa-mobile-screen-button',
    intro: $localize`:@@videoArchive.tab.shorts.intro:Кратки вертикални клипове, мисли и насърчения за вашия ден.`,
    viewAllLabel: $localize`:@@videoArchive.viewAllShorts:Вижте всички шортове`,
    youtubeUrl: CHURCH_LINKS.youtubeShortsUrl,
  },
];

export function resolveArchiveTab(id: string | null): ArchiveTab {
  return ARCHIVE_TABS.find((tab) => tab.id === id) ?? DEFAULT_ARCHIVE_TAB;
}

/** Maps a WAI-ARIA tablist key to a tab index, or `null` if unhandled. */
export function resolveTabFocusIndex(
  key: string,
  currentIndex: number,
  tabCount: number,
): number | null {
  switch (key) {
    case 'ArrowRight':
      return (currentIndex + 1) % tabCount;
    case 'ArrowLeft':
      return (currentIndex - 1 + tabCount) % tabCount;
    case 'Home':
      return 0;
    case 'End':
      return tabCount - 1;
    default:
      return null;
  }
}
