import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { CHURCH_LINKS } from '../../shared/church-info';
import { VideoFeedService } from '../../shared/services/video-feed.service';
import { ChurchAgendaService } from '../services/church-agenda.service';
import { LiveStreamComponent } from './live-stream.component';

function setup(nextLiveStream: ReturnType<VideoFeedService['getNextLiveStream']>) {
  TestBed.configureTestingModule({
    imports: [LiveStreamComponent],
    providers: [
      { provide: ChurchAgendaService, useValue: { saturdayMorningStreamStartTime: '10:00' } },
      {
        provide: VideoFeedService,
        useValue: { getNextLiveStream: () => nextLiveStream },
      },
    ],
  });

  const fixture = TestBed.createComponent(LiveStreamComponent);
  fixture.detectChanges();
  return fixture;
}

describe('LiveStreamComponent', () => {
  it('embeds the next live stream when available', () => {
    const fixture = setup(
      of({
        title: 'На живо',
        url: 'https://www.youtube.com/watch?v=live123',
        embedUrl: 'https://www.youtube-nocookie.com/embed/live123',
        videoId: 'live123',
        published: '2026-12-12T09:00:00+00:00',
      }),
    );
    const root = fixture.nativeElement as HTMLElement;

    const iframe = root.querySelector('iframe') as HTMLIFrameElement;
    expect(iframe.src).toContain('https://www.youtube-nocookie.com/embed/live123');
    expect(root.querySelector('.live-fallback')).toBeNull();
  });

  it('shows a YouTube channel CTA when there is no live stream', () => {
    const fixture = setup(of(null));
    const root = fixture.nativeElement as HTMLElement;
    const link = root.querySelector('.live-fallback') as HTMLAnchorElement;

    expect(root.querySelector('iframe')).toBeNull();
    expect(link.href).toBe(CHURCH_LINKS.youtubeChannelUrl);
    expect(link.textContent).toContain('Гледайте ни в YouTube');
  });

  it('falls back to the YouTube channel CTA when loading fails', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fixture = setup(throwError(() => new Error('boom')));
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.live-fallback')).not.toBeNull();
    errorSpy.mockRestore();
  });
});
