/**
 * Single source of truth for the primary site navigation.
 *
 * Both the desktop bar and the mobile drawer render from this list. To add a page, add an entry
 * here (and its `$localize` label); to group pages, put them in a `children` array.
 * A leaf's `activePrefix` (defaults to `link`) marks the URL path prefix of its section.
 */
export interface NavLeaf {
  id: string;
  label: string;
  link: string;
  activePrefix?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  children: NavLeaf[];
}

export type NavEntry = NavLeaf | NavGroup;

/** A router URL is considered active when it is the section path or a child of it. */
export function isNavLeafActive(leaf: NavLeaf, url: string): boolean {
  const path = url.split(/[?#]/, 1)[0];
  const prefix = leaf.activePrefix ?? leaf.link;
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function isNavGroupActive(group: NavGroup, url: string): boolean {
  return group.children.some((child) => isNavLeafActive(child, url));
}

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return 'children' in entry;
}

export function isNavLeaf(entry: NavEntry): entry is NavLeaf {
  return !isNavGroup(entry);
}

export function buildSiteNav(sabbathSchoolLink: string): NavEntry[] {
  return [
    {
      id: 'beliefs',
      label: $localize`:@@shell.nav.beliefs:Вярвания`,
      link: '/beliefs',
    },
    {
      id: 'lesson',
      label: $localize`:@@shell.nav.lesson:Съботен урок`,
      link: sabbathSchoolLink,
      // The link points at the current quarter; every quarter belongs to this section.
      activePrefix: '/sabbath-school',
    },
    {
      id: 'sermons',
      label: $localize`:@@shell.nav.sermons:Проповеди`,
      link: '/video-archive',
    },
    {
      id: 'blog',
      label: $localize`:@@shell.nav.blog:Блог`,
      link: '/blog',
    },
    {
      id: 'resources',
      label: $localize`:@@shell.nav.resources:Ресурси`,
      children: [
        {
          id: 'songs',
          label: $localize`:@@shell.nav.songs:Песни`,
          link: '/songbook',
        },
      ],
    },
  ];
}
