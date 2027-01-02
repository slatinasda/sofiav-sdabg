import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';

import { VideoItem } from '../shared/interfaces/video-item.interface';
import { SeoService } from '../shared/services/seo.service';
import { VideoFeedService } from '../shared/services/video-feed.service';
import { VideoArchiveComponent } from './video-archive.component';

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

@Component({ template: '' })
class BlankComponent {}

interface FeedStub {
  videos: Observable<VideoItem[]>;
  shorts: Observable<VideoItem[]>;
}

async function setup(url: string, feed: FeedStub) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'video-archive', component: VideoArchiveComponent },
        { path: '**', component: BlankComponent },
      ]),
      { provide: SeoService, useValue: { setPageMeta: vi.fn() } },
      {
        provide: VideoFeedService,
        useValue: { getVideos: () => feed.videos, getShorts: () => feed.shorts },
      },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  harness.detectChanges();
  return harness;
}

const loaded: FeedStub = {
  videos: of([video('v1'), video('v2'), video('v3')]),
  shorts: of([video('s1'), video('s2')]),
};

function text(root: HTMLElement, selector: string): string {
  return root.querySelector(selector)?.textContent?.trim() ?? '';
}

describe('VideoArchiveComponent', () => {
  it('shows the sermons tab by default, with a count per tab', async () => {
    const harness = await setup('/video-archive', loaded);
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('#va-tab-sermons')?.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelector('#va-tab-shorts')?.getAttribute('aria-selected')).toBe('false');
    expect(root.querySelectorAll('app-video-card')).toHaveLength(3);
    expect(root.querySelectorAll('app-short-card')).toHaveLength(0);
    expect(text(root, '#va-tab-sermons .va-tab__count')).toBe('3');
    expect(text(root, '#va-tab-shorts .va-tab__count')).toBe('2');
  });

  it('defaults to the shorts tab when it has more videos and still allows selecting sermons', async () => {
    const harness = await setup('/video-archive', {
      videos: of([]),
      shorts: of([video('s1'), video('s2')]),
    });
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('#va-tab-shorts')?.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelectorAll('app-short-card')).toHaveLength(2);

    (root.querySelector('#va-tab-sermons') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toContain('tab=sermons');
    expect(root.querySelector('#va-tab-sermons')?.getAttribute('aria-selected')).toBe('true');
    expect(text(root, '.video-empty-state h3')).toBe('Няма налични видеа');
  });

  it('opens the shorts tab from ?tab=shorts', async () => {
    const harness = await setup('/video-archive?tab=shorts', loaded);
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('#va-tab-shorts')?.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelectorAll('app-short-card')).toHaveLength(2);
    expect(root.querySelectorAll('app-video-card')).toHaveLength(0);
  });

  it('falls back to sermons for an unknown tab value', async () => {
    const harness = await setup('/video-archive?tab=nonsense', loaded);
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('#va-tab-sermons')?.getAttribute('aria-selected')).toBe('true');
  });

  it('switches tab on click and keeps the choice in the URL', async () => {
    const harness = await setup('/video-archive', loaded);
    const root = harness.routeNativeElement as HTMLElement;

    (root.querySelector('#va-tab-shorts') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toContain('tab=shorts');
    expect(root.querySelectorAll('app-short-card')).toHaveLength(2);

    (root.querySelector('#va-tab-sermons') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).not.toContain('tab=');
    expect(root.querySelectorAll('app-video-card')).toHaveLength(3);
  });

  it('moves between tabs with the arrow keys', async () => {
    const harness = await setup('/video-archive', loaded);
    const root = harness.routeNativeElement as HTMLElement;
    const sermonsTab = root.querySelector('#va-tab-sermons') as HTMLButtonElement;

    sermonsTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(root.querySelector('#va-tab-shorts')?.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement?.id).toBe('va-tab-shorts');
  });

  it('shows a dedicated empty state when there are no shorts', async () => {
    const harness = await setup('/video-archive?tab=shorts', {
      videos: of([video('v1')]),
      shorts: of([]),
    });
    const root = harness.routeNativeElement as HTMLElement;

    expect(text(root, '.video-empty-state h3')).toBe('Няма шортове');
    expect(root.querySelectorAll('app-short-card')).toHaveLength(0);
  });

  it('shows one error state, without counts, when the feed fails', async () => {
    const harness = await setup('/video-archive?tab=shorts', {
      videos: throwError(() => new Error('boom')),
      shorts: throwError(() => new Error('boom')),
    });
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector('[role="alert"]')).not.toBeNull();
    expect(root.querySelector('.va-tab__count')).toBeNull();
  });

  it('points the "view all" button at the active tab on YouTube', async () => {
    const harness = await setup('/video-archive?tab=shorts', loaded);
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.querySelector<HTMLAnchorElement>('a.btn-primary')?.href).toBe(
      'https://youtube.com/@slatinasda/shorts',
    );
  });
});
