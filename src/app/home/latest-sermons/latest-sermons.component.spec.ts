import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { VideoItem } from '../../shared/interfaces/video-item.interface';
import { VideoFeedService } from '../../shared/services/video-feed.service';
import { LatestSermonsComponent } from './latest-sermons.component';

function video(videoId: string): VideoItem {
  return {
    title: `Video ${videoId}`,
    link: `https://www.youtube.com/watch?v=${videoId}`,
    videoId,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    description: '',
    published: '2026-12-11T09:00:00+00:00',
    channelTitle: 'Channel',
    channelLink: 'https://www.youtube.com/channel/UC1',
    channelAvatar: '',
  };
}

interface FeedStub {
  videos: VideoItem[];
  shorts: VideoItem[];
}

function setup(feed: FeedStub): ComponentFixture<LatestSermonsComponent> {
  TestBed.configureTestingModule({
    imports: [LatestSermonsComponent],
    providers: [
      provideRouter([]),
      {
        provide: VideoFeedService,
        useValue: {
          getVideos: () => of(feed.videos),
          getShorts: () => of(feed.shorts),
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(LatestSermonsComponent);
  fixture.detectChanges();
  return fixture;
}

describe('LatestSermonsComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    }) as unknown as () => void;
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    }) as unknown as () => void;
  });

  it('shows the latest sermons when videos are available', () => {
    const fixture = setup({
      videos: [video('v1'), video('v2'), video('v3')],
      shorts: [video('s1')],
    });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('app-video-card')).toHaveLength(3);
    expect(root.querySelectorAll('app-short-card')).toHaveLength(0);
    expect(root.querySelector('a.btn-primary')?.getAttribute('href')).toBe('/video-archive');
    expect(root.querySelector('a.btn-primary')?.textContent?.trim()).toBe('Всички проповеди');
  });

  it('shows one row of shorts when the feed has no videos', () => {
    const shorts = Array.from({ length: 8 }, (_, index) => video(`s${index}`));
    const fixture = setup({ videos: [], shorts });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('app-short-card')).toHaveLength(2);
    expect(root.querySelectorAll('app-video-card')).toHaveLength(0);
    expect(root.querySelector('a.btn-primary')?.getAttribute('href')).toBe(
      '/video-archive?tab=shorts',
    );
    expect(root.querySelector('a.btn-primary')?.textContent?.trim()).toBe('Всички шортове');
  });

  it('hides the section when the feed has neither videos nor shorts', () => {
    const fixture = setup({ videos: [], shorts: [] });
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#latest-sermons')).toBeNull();
    expect(root.querySelector('app-short-player-dialog')).toBeNull();
  });

  it('hides the section when the feed fails to load', () => {
    TestBed.configureTestingModule({
      imports: [LatestSermonsComponent],
      providers: [
        provideRouter([]),
        {
          provide: VideoFeedService,
          useValue: {
            getVideos: () => throwError(() => new Error('boom')),
            getShorts: () => throwError(() => new Error('boom')),
          },
        },
      ],
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const fixture = TestBed.createComponent(LatestSermonsComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('#latest-sermons')).toBeNull();
    errorSpy.mockRestore();
  });

  it('opens the short player dialog when a short is clicked', () => {
    const fixture = setup({ videos: [], shorts: [video('s1'), video('s2'), video('s3')] });
    const root = fixture.nativeElement as HTMLElement;

    (root.querySelector('app-short-card button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const iframe = root.querySelector('app-short-player-dialog iframe') as HTMLIFrameElement;
    expect(iframe.src).toContain('https://www.youtube-nocookie.com/embed/s1?');
  });
});
