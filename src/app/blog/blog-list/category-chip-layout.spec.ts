import {
  CategoryChipLayoutInput,
  MAX_VISIBLE_CATEGORIES,
  getVisibleCategoryIndices,
} from './category-chip-layout';

const BASE: Omit<CategoryChipLayoutInput, 'categoryWidths'> = {
  allWidth: 60,
  moreWidth: 80,
  gap: 8,
  availableWidth: 1000,
  activeIndex: -1,
};

describe('getVisibleCategoryIndices', () => {
  it('returns an empty list when there are no categories', () => {
    expect(getVisibleCategoryIndices({ ...BASE, categoryWidths: [] })).toEqual([]);
  });

  it('shows every category when they all fit and there are at most max + 1', () => {
    const categoryWidths = [50, 60, 70, 80, 90, 100];

    expect(getVisibleCategoryIndices({ ...BASE, categoryWidths })).toHaveLength(6);
  });

  it('caps the visible categories once it would hide more than one', () => {
    const categoryWidths = Array.from({ length: MAX_VISIBLE_CATEGORIES + 2 }, () => 50);

    expect(getVisibleCategoryIndices({ ...BASE, categoryWidths })).toEqual(
      Array.from({ length: MAX_VISIBLE_CATEGORIES }, (_, index) => index),
    );
  });

  it('reserves width for the "+N още" pill when not all categories fit', () => {
    // 60 + (8 + 50) + (8 + 80) = 206 fits; adding a second pill needs 264.
    expect(
      getVisibleCategoryIndices({
        ...BASE,
        availableWidth: 206,
        categoryWidths: [50, 50, 50],
      }),
    ).toEqual([0]);
  });

  it('shows all categories when the last one fits without the "+N още" pill', () => {
    // The intermediate count would need the wider "+2 още" pill, but all three
    // categories fit on their own: 60 + 3 * (8 + 50) = 234.
    expect(
      getVisibleCategoryIndices({
        ...BASE,
        availableWidth: 234,
        categoryWidths: [50, 50, 50],
      }),
    ).toEqual([0, 1, 2]);
  });

  it('promotes a hidden active category to the front', () => {
    // Enough room for "Всички" plus two pills and the "+N още" pill.
    expect(
      getVisibleCategoryIndices({
        ...BASE,
        availableWidth: 300,
        activeIndex: 3,
        categoryWidths: [50, 50, 50, 50, 50],
      }),
    ).toEqual([3, 0]);
  });

  it('keeps the natural order when the active category is already visible', () => {
    expect(
      getVisibleCategoryIndices({
        ...BASE,
        availableWidth: 300,
        activeIndex: 1,
        categoryWidths: [50, 50, 50, 50, 50],
      }),
    ).toEqual([0, 1]);
  });

  it('ignores an active index that is not in the category list', () => {
    expect(
      getVisibleCategoryIndices({
        ...BASE,
        availableWidth: 300,
        activeIndex: 99,
        categoryWidths: [50, 50, 50, 50, 50],
      }),
    ).toEqual([0, 1]);
  });
});
