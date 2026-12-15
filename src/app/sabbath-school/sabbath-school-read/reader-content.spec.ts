import { wrapScrollableContent } from './reader-content';

describe('wrapScrollableContent', () => {
  it('returns HTML without matching blocks unchanged', () => {
    const html = '<p>Text without tables</p>';

    expect(wrapScrollableContent(html)).toBe(html);
  });

  it('wraps tables in a horizontally scrollable swipe-ignored container', () => {
    const html = '<p>Before</p><table><tr><td>Cell</td></tr></table><p>After</p>';

    expect(wrapScrollableContent(html)).toBe(
      '<p>Before</p>' +
        '<div class="ss-scroll-x" data-swipe-ignore><table><tr><td>Cell</td></tr></table></div>' +
        '<p>After</p>',
    );
  });

  it('wraps multiple tables case-insensitively', () => {
    const html = '<TABLE><tr></tr></TABLE><table><tr></tr></table>';

    expect(wrapScrollableContent(html)).toBe(
      '<div class="ss-scroll-x" data-swipe-ignore><TABLE><tr></tr></TABLE></div>' +
        '<div class="ss-scroll-x" data-swipe-ignore><table><tr></tr></table></div>',
    );
  });

  it('supports wrapping additional block tags', () => {
    const html = '<pre>wide code</pre><table><tr></tr></table>';

    expect(wrapScrollableContent(html, ['table', 'pre'])).toBe(
      '<div class="ss-scroll-x" data-swipe-ignore><pre>wide code</pre></div>' +
        '<div class="ss-scroll-x" data-swipe-ignore><table><tr></tr></table></div>',
    );
  });
});
