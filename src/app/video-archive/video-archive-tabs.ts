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

export function findArchiveTab(id: string | null): ArchiveTab | null {
  return ARCHIVE_TABS.find((tab) => tab.id === id) ?? null;
}

export function resolveArchiveTab(id: string | null): ArchiveTab {
  return findArchiveTab(id) ?? DEFAULT_ARCHIVE_TAB;
}

/**
 * Picks the tab to show when the URL does not request one: the tab with the most
 * videos, keeping the default tab on ties. The YouTube RSS feed only returns the
 * latest ~15 items, so one feed can be empty while the other one is not.
 */
export function resolvePreferredArchiveTab(counts: Record<ArchiveTabId, number>): ArchiveTab {
  let preferred = DEFAULT_ARCHIVE_TAB;

  for (const tab of ARCHIVE_TABS) {
    if (counts[tab.id] > counts[preferred.id]) {
      preferred = tab;
    }
  }

  return preferred;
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
