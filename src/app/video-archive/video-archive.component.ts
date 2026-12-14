import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';

import { getOgImage, SeoService } from '../shared/services/seo.service';
import { VideoCardComponent } from '../shared/components/video-card/video-card.component';
import { VideoItem, VideoSlot } from '../shared/interfaces/video-item.interface';
import { VideoFeedService } from '../shared/services/video-feed.service';

const SKELETON_COUNT = 6;

@Component({
  standalone: true,
  imports: [CommonModule, VideoCardComponent],
  selector: 'app-video-archive',
  templateUrl: './video-archive.component.html',
  styleUrls: ['./video-archive.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoArchiveComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly videoFeed = inject(VideoFeedService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly videos = signal<VideoSlot[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly hasError = signal(false);

  ngOnInit(): void {
    this.seo.setPageMeta({
      title: $localize`:@@videoArchive.seo.title:Проповеди`,
      socialTitle: $localize`:@@videoArchive.seo.socialTitle:Проповеди и богослужения`,
      description: $localize`:@@videoArchive.seo.description:Гледайте проповеди и цели богослужения от църквата в София, кв. Слатина. Видео архив с последните събрания.`,
      path: 'video-archive',
      image: getOgImage('sermons'),
      keywords: [
        $localize`:@@videoArchive.seo.keyword.sermons:проповеди`,
        $localize`:@@videoArchive.seo.keyword.videoArchive:видео архив`,
        $localize`:@@videoArchive.seo.keyword.worship:богослужение`,
        $localize`:@@videoArchive.seo.keyword.adventistChurchSofia:адвентна църква София`,
      ],
    });
    this.loadVideos();
  }

  protected reload(): void {
    this.loadVideos();
  }

  protected trackByIndex(index: number): number {
    return index;
  }

  private loadVideos(): void {
    this.videos.set(Array.from({ length: SKELETON_COUNT }, () => null));
    this.isLoading.set(true);
    this.hasError.set(false);

    this.videoFeed
      .getVideos()
      .pipe(
        catchError((error: unknown) => {
          // Show an actionable error state instead of leaving skeletons on screen forever.
          console.error('Failed to load the video archive', error);
          this.hasError.set(true);
          return of<VideoItem[]>([]);
        }),
        finalize(() => this.isLoading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((videos) => this.videos.set(videos));
  }
}
