import { TestBed } from '@angular/core/testing';

import { VideoItem } from '../../shared/interfaces/video-item.interface';
import { ShortPlayerDialogComponent } from './short-player-dialog.component';

function short(videoId: string): VideoItem {
  return {
    title: `Short ${videoId}`,
    link: `https://www.youtube.com/shorts/${videoId}`,
    videoId,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    description: '',
    published: '2026-12-12T09:00:00+00:00',
    channelTitle: 'Channel',
    channelLink: 'https://www.youtube.com/channel/UC1',
    channelAvatar: '',
  };
}

describe('ShortPlayerDialogComponent', () => {
  let showModal: ReturnType<typeof vi.fn>;
  let close: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // jsdom lacks <dialog> modality; model it with the `open` attribute.
    showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    HTMLDialogElement.prototype.showModal = showModal as unknown as () => void;
    HTMLDialogElement.prototype.close = close as unknown as () => void;
  });

  function setup(index: number) {
    const fixture = TestBed.createComponent(ShortPlayerDialogComponent);
    fixture.componentRef.setInput('shorts', [short('a'), short('b'), short('c')]);
    fixture.componentRef.setInput('index', index);
    fixture.detectChanges();
    return fixture;
  }

  function buttons(root: HTMLElement): HTMLButtonElement[] {
    return Array.from(root.querySelectorAll<HTMLButtonElement>('.short-dialog__bar button'));
  }

  it('stays closed while the index is -1', () => {
    const fixture = setup(-1);

    expect(showModal).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('opens the dialog and embeds the selected short with the privacy-friendly host', () => {
    const fixture = setup(1);

    expect(showModal).toHaveBeenCalledTimes(1);
    const iframe = fixture.nativeElement.querySelector('iframe') as HTMLIFrameElement;
    expect(iframe.src).toContain('https://www.youtube-nocookie.com/embed/b?');
    expect(iframe.title).toBe('Short b');
  });

  it('steps through shorts and disables the buttons at both ends', () => {
    const fixture = setup(0);
    const [previous, next] = buttons(fixture.nativeElement);

    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(false);

    next.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.index()).toBe(1);

    buttons(fixture.nativeElement)[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.index()).toBe(2);
    expect(buttons(fixture.nativeElement)[1].disabled).toBe(true);
  });

  it('shows the position among the shorts', () => {
    const fixture = setup(1);
    const counter = () => fixture.nativeElement.querySelector('.short-dialog__counter').textContent;

    expect(counter().trim()).toBe('2/3');

    fixture.componentInstance.index.set(2);
    fixture.detectChanges();
    expect(counter().trim()).toBe('3/3');
  });

  it('links to the current short on YouTube from an icon button, not the bottom bar', () => {
    const fixture = setup(1);
    const link = fixture.nativeElement.querySelector('.short-dialog__youtube') as HTMLAnchorElement;

    expect(link.href).toBe('https://www.youtube.com/shorts/b');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.getAttribute('aria-label')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.short-dialog__bar a')).toBeNull();
  });

  it('closes and resets the index when the close button is used', () => {
    const fixture = setup(2);

    (fixture.nativeElement.querySelector('.short-dialog__close') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.index()).toBe(-1);
    expect(close).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
  });

  it('resets the index when the dialog closes itself (Esc)', () => {
    const fixture = setup(0);

    (fixture.nativeElement.querySelector('dialog') as HTMLDialogElement).dispatchEvent(
      new Event('close'),
    );
    fixture.detectChanges();

    expect(fixture.componentInstance.index()).toBe(-1);
  });

  it('navigates with the arrow keys', () => {
    const fixture = setup(1);
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(fixture.componentInstance.index()).toBe(2);

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(fixture.componentInstance.index()).toBe(1);
  });
});
