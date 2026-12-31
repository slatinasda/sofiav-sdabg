export const MIN_SHORT_COLUMNS = 2;
export const MAX_SHORT_TILE_WIDTH = 210;

/**
 * How many 9:16 Shorts fit in one row of the landing page grid.
 * `MAX_SHORT_TILE_WIDTH` must stay in sync with `.latest-shorts-grid` in
 * `latest-sermons.component.scss`.
 */
export function getShortColumnCount(containerWidth: number, gap: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0 || !Number.isFinite(gap) || gap < 0) {
    return MIN_SHORT_COLUMNS;
  }

  return Math.max(
    MIN_SHORT_COLUMNS,
    Math.floor((containerWidth + gap) / (MAX_SHORT_TILE_WIDTH + gap)),
  );
}
