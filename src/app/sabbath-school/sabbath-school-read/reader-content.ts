const DEFAULT_SCROLLABLE_TAGS = ['table'];

/** Wraps wide top-level content blocks so they scroll horizontally without triggering swipe navigation. */
export function wrapScrollableContent(
  html: string,
  tags: readonly string[] = DEFAULT_SCROLLABLE_TAGS,
): string {
  if (!html || tags.length === 0) {
    return html;
  }

  const blockPattern = new RegExp(`<(${tags.join('|')})\\b[\\s\\S]*?<\\/\\1>`, 'gi');

  return html.replace(
    blockPattern,
    (block) => `<div class="ss-scroll-x" data-swipe-ignore>${block}</div>`,
  );
}
