import {
  ARCHIVE_TABS,
  DEFAULT_ARCHIVE_TAB,
  resolveArchiveTab,
  resolvePreferredArchiveTab,
  resolveTabFocusIndex,
} from './video-archive-tabs';

describe('video archive tabs', () => {
  it('resolves a known tab and falls back to the default', () => {
    expect(resolveArchiveTab('shorts').id).toBe('shorts');
    expect(resolveArchiveTab('unknown')).toBe(DEFAULT_ARCHIVE_TAB);
    expect(resolveArchiveTab(null)).toBe(DEFAULT_ARCHIVE_TAB);
  });

  it('prefers the tab with the most videos, defaulting on ties', () => {
    expect(resolvePreferredArchiveTab({ sermons: 5, shorts: 2 })).toBe(DEFAULT_ARCHIVE_TAB);
    expect(resolvePreferredArchiveTab({ sermons: 2, shorts: 5 }).id).toBe('shorts');
    expect(resolvePreferredArchiveTab({ sermons: 3, shorts: 3 })).toBe(DEFAULT_ARCHIVE_TAB);
    expect(resolvePreferredArchiveTab({ sermons: 3, shorts: 0 })).toBe(DEFAULT_ARCHIVE_TAB);
    expect(resolvePreferredArchiveTab({ sermons: 0, shorts: 14 }).id).toBe('shorts');
    expect(resolvePreferredArchiveTab({ sermons: 0, shorts: 0 })).toBe(DEFAULT_ARCHIVE_TAB);
  });

  it('wraps arrow navigation and supports Home/End', () => {
    const count = ARCHIVE_TABS.length;

    expect(resolveTabFocusIndex('ArrowRight', count - 1, count)).toBe(0);
    expect(resolveTabFocusIndex('ArrowLeft', 0, count)).toBe(count - 1);
    expect(resolveTabFocusIndex('Home', 1, count)).toBe(0);
    expect(resolveTabFocusIndex('End', 0, count)).toBe(count - 1);
  });

  it('ignores unrelated keys', () => {
    expect(resolveTabFocusIndex('Enter', 0, ARCHIVE_TABS.length)).toBeNull();
  });
});
