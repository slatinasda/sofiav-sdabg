import type { ActivatedRouteSnapshot, Params, ViewTransitionInfo } from '@angular/router';

function leaf(snapshot: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  let current = snapshot;
  while (current.firstChild) {
    current = current.firstChild;
  }

  return current;
}

function hasSameParams(a: Params, b: Params): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key]);
}

/** Skips the page cross-fade for same-page fragment/query navigation (tabs, steppers). */
export function skipSamePageTransition({ transition, from, to }: ViewTransitionInfo): void {
  const fromLeaf = leaf(from);
  const toLeaf = leaf(to);
  const samePage =
    fromLeaf.routeConfig === toLeaf.routeConfig && hasSameParams(fromLeaf.params, toLeaf.params);

  if (samePage) {
    transition.skipTransition();
  }
}
