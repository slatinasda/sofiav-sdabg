import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, signal, type Signal } from '@angular/core';

const DOCK_SCROLL_DELTA_PX = 8;
const DOCK_EDGE_ZONE_PX = 120;

// Auto-hides a phone bottom dock on scroll down; reset() shows it again.
export interface ScrollDockVisibility {
  readonly hidden: Signal<boolean>;
  reset(): void;
}

// Call in an injection context.
export function injectScrollDockVisibility(): ScrollDockVisibility {
  const document = inject(DOCUMENT);
  const destroyRef = inject(DestroyRef);
  const view = document.defaultView;
  const hidden = signal(false);
  const reset = (): void => hidden.set(false);

  if (!view) {
    return { hidden: hidden.asReadonly(), reset };
  }

  let lastScrollY = view.scrollY;

  const onScroll = (): void => {
    const y = view.scrollY;
    const delta = y - lastScrollY;
    if (Math.abs(delta) < DOCK_SCROLL_DELTA_PX) {
      return;
    }
    lastScrollY = y;

    const nearTop = y <= DOCK_EDGE_ZONE_PX;
    const nearBottom =
      view.innerHeight + y >= document.documentElement.scrollHeight - DOCK_EDGE_ZONE_PX;
    hidden.set(delta > 0 && !nearTop && !nearBottom);
  };

  view.addEventListener('scroll', onScroll, { passive: true });
  destroyRef.onDestroy(() => view.removeEventListener('scroll', onScroll));

  return { hidden: hidden.asReadonly(), reset };
}
