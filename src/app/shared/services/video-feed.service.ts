import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';

import siteConfig from '../../../site.config.json';
import type { NextLiveStream } from '../../home/live-stream/next-live-stream.interface';
import type { VideoItem } from '../interfaces/video-item.interface';
import { parseYouTubeFeed } from './youtube-feed.parser';
import type { YouTubeFeed } from './youtube-feed.parser';

@Injectable({
  providedIn: 'root',
})
export class VideoFeedService {
  private readonly httpClient = inject(HttpClient);
  private readonly feed$: Observable<YouTubeFeed> = this.httpClient
    .get(siteConfig.youtubeFeedPath, { responseType: 'text' })
    .pipe(
      map((xml) => parseYouTubeFeed(xml)),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

  /**
   * Fetches the church's YouTube feed.
   *
   * @param limit Optional maximum number of newest videos to return.
   */
  getVideos(limit?: number): Observable<VideoItem[]> {
    return this.feed$.pipe(
      map(({ videos }) => {
        if (limit === undefined) {
          return videos;
        }

        return videos.slice(0, limit);
      }),
    );
  }

  /** Fetches the church's YouTube Shorts, newest first. */
  getShorts(): Observable<VideoItem[]> {
    return this.feed$.pipe(map(({ shorts }) => shorts));
  }

  /** Returns the next scheduled live stream from the YouTube feed, if any. */
  getNextLiveStream(): Observable<NextLiveStream | null> {
    return this.feed$.pipe(map(({ nextLiveStream }) => nextLiveStream));
  }
}
