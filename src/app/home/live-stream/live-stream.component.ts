import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, finalize, of } from 'rxjs';

import { CHURCH_LINKS } from '../../shared/church-info';
import { VideoFeedService } from '../../shared/services/video-feed.service';
import { ChurchAgendaService } from '../services/church-agenda.service';

@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'app-live-stream',
  templateUrl: './live-stream.component.html',
  styleUrls: ['./live-stream.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
})
export class LiveStreamComponent implements OnInit {
  protected readonly agenda = inject(ChurchAgendaService);
  protected readonly youtubeChannelUrl = CHURCH_LINKS.youtubeChannelUrl;

  private readonly videoFeed = inject(VideoFeedService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly liveStreamEmbedUrl = signal<SafeResourceUrl | null>(null);
  protected readonly isLoading = signal(true);

  ngOnInit(): void {
    // Skip during SSR prerendering; hydrate when the page JS loads.
    if (!this.isBrowser) {
      return;
    }

    this.loadNextLiveStream();
  }

  private loadNextLiveStream(): void {
    this.videoFeed
      .getNextLiveStream()
      .pipe(
        catchError((error: unknown) => {
          console.error('Failed to load the next live stream', error);
          return of(null);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((nextLiveStream) => {
        if (!nextLiveStream) {
          return;
        }

        this.liveStreamEmbedUrl.set(
          this.sanitizer.bypassSecurityTrustResourceUrl(nextLiveStream.embedUrl),
        );
      });
  }
}
