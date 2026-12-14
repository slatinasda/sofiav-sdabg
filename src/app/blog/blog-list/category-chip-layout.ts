// Keeps the row calm on wide screens; skipped when it would only hide a single category.
export const MAX_VISIBLE_CATEGORIES = 5;

/**
 * Pill widths ("Всички", each category in order, "+N още"), available space,
 * active category index (-1 when none), and max visible category count.
 */
export interface CategoryChipLayoutInput {
  readonly allWidth: number;
  readonly moreWidth: number;
  readonly categoryWidths: readonly number[];
  readonly gap: number;
  readonly availableWidth: number;
  readonly activeIndex: number;
  readonly maxVisible?: number;
}

/**
 * Returns the category indices to show on a single line, in display order.
 * Reserves room for the "+N още" pill whenever some categories stay hidden and
 * promotes the active category to the front if it would otherwise be hidden.
 */
export function getVisibleCategoryIndices({
  allWidth,
  moreWidth,
  categoryWidths,
  gap,
  availableWidth,
  activeIndex,
  maxVisible = MAX_VISIBLE_CATEGORIES,
}: CategoryChipLayoutInput): number[] {
  const total = categoryWidths.length;
  if (total === 0) {
    return [];
  }

  const countFitting = (order: readonly number[]): number => {
    let usedWidth = allWidth;
    let best = 0;

    for (let count = 1; count <= total; count++) {
      usedWidth += gap + categoryWidths[order[count - 1]];
      const hasHidden = count < total;
      const requiredWidth = usedWidth + (hasHidden ? gap + moreWidth : 0);

      // Check every count: the last category removes the "+N още" pill, so the
      // width can drop slightly when all categories fit.
      if (requiredWidth <= availableWidth) {
        best = count;
      }
    }

    return best;
  };

  const maxCount = total > maxVisible + 1 ? maxVisible : total;
  const naturalOrder = categoryWidths.map((_, index) => index);
  let order = naturalOrder;
  let count = Math.min(countFitting(order), maxCount);

  if (activeIndex >= 0 && activeIndex < total && activeIndex >= count) {
    order = [activeIndex, ...naturalOrder.filter((index) => index !== activeIndex)];
    count = Math.max(1, Math.min(countFitting(order), maxCount));
  }

  return order.slice(0, count);
}
