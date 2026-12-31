import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';

import { ShortCardComponent } from '../../video-archive/short-card/short-card.component';
import { ShortPlayerDialogComponent } from '../../video-archive/short-player-dialog/short-player-dialog.component';
import { VideoCardComponent } from '../../shared/components/video-card/video-card.component';
import { VideoItem, VideoSlot } from '../../shared/interfaces/video-item.interface';
import { VideoFeedService } from '../../shared/services/video-feed.service';
import { MIN_SHORT_COLUMNS } from './latest-sermons-layout';
import { ShortsGridFitDirective } from './shorts-grid-fit.directive';

const LATEST_SERMONS_COUNT = 3;

interface LatestContent {
  videos: VideoItem[];
  shorts: VideoItem[];
}

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    VideoCardComponent,
    ShortCardComponent,
    ShortPlayerDialogComponent,
    ShortsGridFitDirective,
  ],
  selector: 'app-latest-sermons',
  templateUrl: './latest-sermons.component.html',
  styleUrls: ['./latest-sermons.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'd-block' },
})
export class LatestSermonsComponent implements OnInit {
  private readonly videoFeed = inject(VideoFeedService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly latestVideos = signal<VideoSlot[]>(
    Array.from({ length: LATEST_SERMONS_COUNT }, () => null),
  );
  protected readonly shorts = signal<VideoItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly openShortIndex = signal(-1);
  protected readonly shortCapacity = signal(MIN_SHORT_COLUMNS);

  protected readonly isShowingShorts = computed(
    () => this.latestVideos().length === 0 && this.shorts().length > 0,
  );
  protected readonly visibleShorts = computed(() => {
    if (!this.isShowingShorts()) {
      return [];
    }

    return this.shorts().slice(0, this.shortCapacity());
  });
  protected readonly shortColumns = computed(() => Math.max(1, this.visibleShorts().length));
  protected readonly hasContent = computed(
    () => this.latestVideos().length > 0 || this.visibleShorts().length > 0,
  );

  ngOnInit(): void {
    // Skip during SSR prerendering; hydrate when the page JS loads.
    if (!this.isBrowser) {
      return;
    }

    this.loadLatestContent();
  }

  protected trackByIndex(index: number): number {
    return index;
  }

  protected trackByVideoId(_index: number, video: VideoItem): string {
    return video.videoId;
  }

  private loadLatestContent(): void {
    forkJoin({
      videos: this.videoFeed.getVideos(LATEST_SERMONS_COUNT),
      shorts: this.videoFeed.getShorts(),
    })
      .pipe(
        catchError((error: unknown) => {
          // Hide the section instead of leaving skeletons on screen forever.
          console.error('Failed to load the latest sermons and shorts', error);
          return of<LatestContent>({ videos: [], shorts: [] });
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ videos, shorts }) => {
        this.latestVideos.set(videos);
        this.shorts.set(shorts);
      });
  }
}
