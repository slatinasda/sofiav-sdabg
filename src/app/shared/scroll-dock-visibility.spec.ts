import { TestBed } from '@angular/core/testing';

import { injectScrollDockVisibility } from './scroll-dock-visibility';

describe('injectScrollDockVisibility', () => {
  let scrollY = 0;

  beforeEach(() => {
    scrollY = 0;
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scrollY);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  function create() {
    return TestBed.runInInjectionContext(() => injectScrollDockVisibility());
  }

  function scrollTo(y: number): void {
    scrollY = y;
    window.dispatchEvent(new Event('scroll'));
  }

  it('hides on scroll down and shows on scroll up in the middle of the page', () => {
    const dock = create();
    expect(dock.hidden()).toBe(false);

    scrollTo(300);
    expect(dock.hidden()).toBe(true);

    scrollTo(200);
    expect(dock.hidden()).toBe(false);
  });

  it('ignores small scroll jitter', () => {
    const dock = create();
    scrollTo(300);
    scrollTo(304);
    scrollTo(300);

    expect(dock.hidden()).toBe(true);
  });

  it('stays visible near the top and bottom edges', () => {
    const dock = create();
    scrollTo(100);
    expect(dock.hidden()).toBe(false);

    scrollTo(500);
    expect(dock.hidden()).toBe(true);

    scrollTo(1150);
    expect(dock.hidden()).toBe(false);
  });

  it('reset() shows the dock again', () => {
    const dock = create();
    scrollTo(300);
    expect(dock.hidden()).toBe(true);

    dock.reset();
    expect(dock.hidden()).toBe(false);
  });
});
