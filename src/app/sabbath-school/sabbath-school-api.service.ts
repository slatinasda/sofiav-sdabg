import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import siteConfig from '../../site.config.json';
import { resolveAppLocale } from '../i18n/locale';
import type { AppLocale } from '../i18n/locale';
import {
  Quarterly,
  QuarterlyDetail,
  LessonDetail,
  DayRead,
  AudioItem,
  PublishingInfo,
} from './interfaces/quarterly.interface';

const API_HOST = siteConfig.sabbathSchoolApiUrl;
const PUBLISHING_COUNTRY: Record<AppLocale, string> = {
  bg: 'bg',
  en: 'us',
};

@Injectable({
  providedIn: 'root',
})
export class SabbathSchoolApiService {
  private readonly http = inject(HttpClient);
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  getQuarterlies(): Observable<Quarterly[]> {
    return this.http.get<Quarterly[]>(this.quarterliesUrl('index.json'));
  }

  getQuarterly(quarter: string): Observable<QuarterlyDetail> {
    return this.http.get<QuarterlyDetail>(this.quarterliesUrl(quarter, 'index.json'));
  }

  getLesson(quarter: string, lesson: string): Observable<LessonDetail> {
    return this.http.get<LessonDetail>(
      this.quarterliesUrl(quarter, 'lessons', lesson, 'index.json'),
    );
  }

  getDayRead(quarter: string, lesson: string, day: string): Observable<DayRead> {
    return this.http.get<DayRead>(
      this.quarterliesUrl(quarter, 'lessons', lesson, 'days', day, 'read', 'index.json'),
    );
  }

  getAudio(quarter: string): Observable<AudioItem[]> {
    return this.http.get<AudioItem[]>(this.quarterliesUrl(quarter, 'audio.json'));
  }

  getPublishingInfo(): Observable<PublishingInfo> {
    return this.http.post<PublishingInfo>(`${API_HOST}/misc/publishing/info`, {
      country: PUBLISHING_COUNTRY[this.locale],
      language: this.locale,
    });
  }

  private quarterliesUrl(...segments: string[]): string {
    return `${API_HOST}/${this.locale}/quarterlies/${segments.join('/')}`;
  }
}
