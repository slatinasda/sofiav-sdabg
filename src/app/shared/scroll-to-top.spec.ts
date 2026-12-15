import { scrollToTop } from './scroll-to-top';

describe('scrollToTop', () => {
  it('scrolls the window to the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    scrollToTop();

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
