import type { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

import { skipSamePageTransition } from './view-transition';

function snapshot(
  routeConfig: object,
  params: Record<string, string> = {},
): ActivatedRouteSnapshot {
  // Root snapshot with one child, like the router builds; the leaf identifies the page.
  const leafSnapshot = { routeConfig, params, firstChild: null };
  return {
    routeConfig: null,
    params: {},
    firstChild: leafSnapshot,
  } as unknown as ActivatedRouteSnapshot;
}

function run(from: ActivatedRouteSnapshot, to: ActivatedRouteSnapshot): boolean {
  const skipTransition = vi.fn();
  skipSamePageTransition({
    transition: { skipTransition } as unknown as ViewTransition,
    from,
    to,
  } as ViewTransitionInfo);

  return skipTransition.mock.calls.length > 0;
}

describe('skipSamePageTransition', () => {
  const beliefs = { path: 'beliefs/god' };
  const blogPage = { path: 'blog/page/:page' };

  it('skips the cross-fade when only the fragment or query changes (same route, same params)', () => {
    expect(run(snapshot(beliefs), snapshot(beliefs))).toBe(true);
  });

  it('keeps it when the route changes', () => {
    expect(run(snapshot(beliefs), snapshot({ path: 'beliefs/church' }))).toBe(false);
  });

  it('keeps it when the same route gets different params (e.g. another blog page)', () => {
    expect(run(snapshot(blogPage, { page: '2' }), snapshot(blogPage, { page: '3' }))).toBe(false);
  });

  it('skips it for the same route and equal params', () => {
    expect(run(snapshot(blogPage, { page: '2' }), snapshot(blogPage, { page: '2' }))).toBe(true);
  });
});
