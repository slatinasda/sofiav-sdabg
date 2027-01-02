import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';

import { VideoCardComponent } from '../shared/components/video-card/video-card.component';
import { VideoItem } from '../shared/interfaces/video-item.interface';
import { getOgImage, SeoService } from '../shared/services/seo.service';
import { VideoFeedService } from '../shared/services/video-feed.service';
import { ShortCardComponent } from './short-card/short-card.component';
import { ShortPlayerDialogComponent } from './short-player-dialog/short-player-dialog.component';
import {
  ARCHIVE_TABS,
  ArchiveTab,
  ArchiveTabId,
  findArchiveTab,
  resolvePreferredArchiveTab,
  resolveTabFocusIndex,
} from './video-archive-tabs';

const TAB_QUERY_PARAM = 'tab';
const SERMON_SKELETON_COUNT = 6;
const SHORT_SKELETON_COUNT = 4;

function skeletonSlots(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

@Component({
  standalone: true,
  imports: [CommonModule, VideoCardComponent, ShortCardComponent, ShortPlayerDialogComponent],
  selector: 'app-video-archive',
  templateUrl: './video-archive.component.html',
  styleUrls: ['./video-archive.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoArchiveComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly videoFeed = inject(VideoFeedService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  protected readonly tabs = ARCHIVE_TABS;
  protected readonly sermonSkeletons = skeletonSlots(SERMON_SKELETON_COUNT);
  protected readonly shortSkeletons = skeletonSlots(SHORT_SKELETON_COUNT);

  protected readonly sermons = signal<VideoItem[]>([]);
  protected readonly shorts = signal<VideoItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly hasError = signal(false);
  /** Index of the open short; -1 when closed. */
  protected readonly openShortIndex = signal(-1);

  private readonly tabParam = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get(TAB_QUERY_PARAM))),
    { requireSync: true },
  );

  protected readonly counts = computed<Record<ArchiveTabId, number>>(() => ({
    sermons: this.sermons().length,
    shorts: this.shorts().length,
  }));
  protected readonly activeTab = computed(
    () => findArchiveTab(this.tabParam()) ?? resolvePreferredArchiveTab(this.counts()),
  );
  protected readonly activeCount = computed(() => this.counts()[this.activeTab().id]);
  protected readonly showCounts = computed(() => !this.isLoading() && !this.hasError());

  ngOnInit(): void {
    this.setPageMeta();
    this.loadVideos();
  }

  protected reload(): void {
    this.loadVideos();
  }

  protected selectTab(id: ArchiveTabId): void {
    if (id === this.activeTab().id) {
      return;
    }

    // Omit the preferred tab from the URL; replace avoids extra history entries.
    const preferredTabId = resolvePreferredArchiveTab(this.counts()).id;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [TAB_QUERY_PARAM]: id === preferredTabId ? null : id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Arrow/Home/End change tabs and move focus (WAI-ARIA tabs pattern). */
  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    const targetIndex = resolveTabFocusIndex(event.key, index, ARCHIVE_TABS.length);
    if (targetIndex === null) {
      return;
    }

    event.preventDefault();
    this.selectTab(ARCHIVE_TABS[targetIndex].id);
    this.tabButtons()[targetIndex]?.nativeElement.focus();
  }

  protected trackByIndex(index: number): number {
    return index;
  }

  protected trackByTabId(_index: number, tab: ArchiveTab): string {
    return tab.id;
  }

  protected trackByVideoId(_index: number, video: VideoItem): string {
    return video.videoId;
  }

  private setPageMeta(): void {
    this.seo.setPageMeta({
      title: $localize`:@@videoArchive.seo.title:Проповеди`,
      socialTitle: $localize`:@@videoArchive.seo.socialTitle:Проповеди и богослужения`,
      description: $localize`:@@videoArchive.seo.description:Гледайте проповеди, цели богослужения и кратки видеа от църквата в София, кв. Слатина. Видео архив с последните събрания.`,
      path: 'video-archive',
      image: getOgImage('sermons'),
      keywords: [
        $localize`:@@videoArchive.seo.keyword.sermons:проповеди`,
        $localize`:@@videoArchive.seo.keyword.videoArchive:видео архив`,
        $localize`:@@videoArchive.seo.keyword.worship:богослужение`,
        $localize`:@@videoArchive.seo.keyword.adventistChurchSofia:адвентна църква Слатина`,
      ],
    });
  }

  private loadVideos(): void {
    this.sermons.set([]);
    this.shorts.set([]);
    this.isLoading.set(true);
    this.hasError.set(false);

    forkJoin({ sermons: this.videoFeed.getVideos(), shorts: this.videoFeed.getShorts() })
      .pipe(
        catchError((error: unknown) => {
          // Show an actionable error state instead of endless skeletons.
          console.error('Failed to load the video archive', error);
          this.hasError.set(true);
          return of(null);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((feed) => {
        if (!feed) {
          return;
        }

        this.sermons.set(feed.sermons);
        this.shorts.set(feed.shorts);
      });
  }
}
