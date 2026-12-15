import {
  ARCHIVE_TABS,
  DEFAULT_ARCHIVE_TAB,
  resolveArchiveTab,
  resolveTabFocusIndex,
} from './video-archive-tabs';

describe('video archive tabs', () => {
  it('resolves a known tab and falls back to the default', () => {
    expect(resolveArchiveTab('shorts').id).toBe('shorts');
    expect(resolveArchiveTab('unknown')).toBe(DEFAULT_ARCHIVE_TAB);
    expect(resolveArchiveTab(null)).toBe(DEFAULT_ARCHIVE_TAB);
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
