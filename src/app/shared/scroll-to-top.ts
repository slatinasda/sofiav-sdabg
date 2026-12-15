/** Scrolls the page to the top in the browser; no-op during SSR. */
export function scrollToTop(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.scrollTo(0, 0);
}
