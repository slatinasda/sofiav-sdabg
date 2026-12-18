import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  LOCALE_ID,
  PLATFORM_ID,
  Inject,
  ViewEncapsulation,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { SabbathSchoolApiService } from '../sabbath-school-api.service';
import { SeoService } from '../../shared/services/seo.service';
import {
  SABBATH_SCHOOL_LESSON_KEYWORD,
  SABBATH_SCHOOL_OG_IMAGE,
  SABBATH_SCHOOL_PAGE_META,
  SABBATH_SCHOOL_SCHOOL_KEYWORD,
} from '../sabbath-school-seo';
import { Subscription } from 'rxjs';
import moment from 'moment';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { SkeletonTextComponent } from '../../shared/components/skeleton-text/skeleton-text.component';
import { ModalComponent } from '../../shared/components/modal/modal.component';
import { ReaderSettingsComponent } from '../../shared/components/reader-settings/reader-settings.component';
import { ReaderSettingsTriggerDirective } from '../../shared/components/reader-settings/reader-settings-trigger.directive';
import {
  ReaderSettingsService,
  provideReaderSettings,
} from '../../shared/components/reader-settings/reader-settings.service';
import { AudioPlayerComponent } from '../../songbook/audio-player/audio-player.component';
import { SwipeNavigateDirective } from '../../shared/directives/swipe-navigate.directive';
import {
  QuarterlyDetail,
  LessonDetail,
  DayRead,
  AudioItem,
  BibleTranslation,
} from '../interfaces/quarterly.interface';
import { wrapBibleSections } from './bible-sections';
import { wrapScrollableContent } from './reader-content';
import { resolveAppLocale } from '../../i18n/locale';
import type { AppLocale } from '../../i18n/locale';
import { injectScrollDockVisibility } from '../../shared/scroll-dock-visibility';
import { scrollToTop } from '../../shared/scroll-to-top';

const PREFERRED_BIBLE_TRANSLATIONS: Record<AppLocale, string> = {
  bg: 'RIBBD',
  en: 'NKJV',
};
// Lesson audio always targets the first day of the lesson.
const AUDIO_TARGET_DAY = '01';
// Keep the previous article visible when switching days until the new one takes longer than this.
const ARTICLE_SKELETON_DELAY_MS = 200;
const SKELETON_DAY_COUNT = 7;

interface LessonRouteParams {
  quarter: string;
  lessonId: string;
  day: string;
}

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ModalComponent,
    LoadingComponent,
    SkeletonTextComponent,
    ReaderSettingsComponent,
    ReaderSettingsTriggerDirective,
    AudioPlayerComponent,
    SwipeNavigateDirective,
  ],
  selector: 'app-sabbath-school-read',
  templateUrl: './sabbath-school-read.component.html',
  styleUrls: ['./sabbath-school-read.component.scss'],
  // [innerHTML] content bypasses Angular's style encapsulation, so scoped styles won't reach it.
  encapsulation: ViewEncapsulation.None,
  providers: [provideReaderSettings('ss')],
})
export class SabbathSchoolReadComponent implements OnInit, OnDestroy {
  @ViewChild('readerContent') readerContent!: ElementRef;

  readonly readerSettings = inject(ReaderSettingsService);
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  loading = false;
  // Sidebar placeholders only show on the first load, never between days.
  quarterlyLoading = true;
  lessonLoading = true;
  // Shows immediately on first load, or after ARTICLE_SKELETON_DELAY_MS when switching days.
  articleSkeleton = false;
  readonly skeletonDays = Array.from({ length: SKELETON_DAY_COUNT }, (_, index) => index);
  quarterlyDetail: QuarterlyDetail | null = null;
  lessonDetail: LessonDetail | null = null;
  read: DayRead | null = null;
  readerHtml: SafeHtml = '';
  moment = moment;

  audio: AudioItem[] = [];
  audioOpen = false;
  audioMinimized = false;

  // Auto-hide on scroll down; returns on scroll up.
  private readonly dockVisibility = injectScrollDockVisibility();
  readonly dockHidden = this.dockVisibility.hidden;

  bibleData: BibleTranslation[] = [];
  bibleModalOpen = false;
  selectedBibleHtml: SafeHtml = '';
  selectedTranslation = '';
  private selectedVerseKey = '';

  private readonly BIBLE_TRANSLATION_KEY = 'ss-bible-translation';

  private routeSub!: Subscription;
  private skeletonTimer?: ReturnType<typeof setTimeout>;
  private routeParams: LessonRouteParams = { quarter: '', lessonId: '', day: '01' };
  private hasRoute = false;
  private scrollToTopOnLoad = false;

  private readonly isBrowser: boolean;

  constructor(
    private api: SabbathSchoolApiService,
    private route: ActivatedRoute,
    private router: Router,
    private seo: SeoService,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  ngOnInit() {
    this.loadSettings();

    // Subscribe to route param changes so component reloads when day changes
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const nextParams: LessonRouteParams = {
        quarter: params.get('quarter') || '',
        lessonId: params.get('lesson') || '',
        day: params.get('day') || '01',
      };
      const routeChanged =
        this.hasRoute &&
        (this.routeParams.quarter !== nextParams.quarter ||
          this.routeParams.lessonId !== nextParams.lessonId ||
          this.routeParams.day !== nextParams.day);

      this.hasRoute = true;
      this.routeParams = nextParams;
      this.scrollToTopOnLoad = routeChanged;
      if (routeChanged) {
        this.dockVisibility.reset();
      }
      this.loadData();
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy() {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
    clearTimeout(this.skeletonTimer);
  }

  private loadData(): void {
    this.beginLoading();
    this.loadQuarterly();
    this.loadLesson();
    this.loadAudio();
  }

  private beginLoading(): void {
    this.loading = true;
    clearTimeout(this.skeletonTimer);

    if (!this.read) {
      this.articleSkeleton = true;
      return;
    }

    if (this.isBrowser) {
      this.skeletonTimer = setTimeout(() => {
        if (this.loading) {
          this.articleSkeleton = true;
          this.cdr.markForCheck();
        }
      }, ARTICLE_SKELETON_DELAY_MS);
    }
  }

  private endLoading(): void {
    clearTimeout(this.skeletonTimer);
    this.loading = false;
    this.articleSkeleton = false;
  }

  private loadSettings(): void {
    if (!this.isBrowser) {
      return;
    }

    this.selectedTranslation = localStorage.getItem(this.BIBLE_TRANSLATION_KEY) || '';
  }

  private saveBibleTranslation(): void {
    if (!this.isBrowser) {
      return;
    }
    localStorage.setItem(this.BIBLE_TRANSLATION_KEY, this.selectedTranslation);
  }

  get quarter(): string {
    return this.routeParams.quarter;
  }
  get lessonId(): string {
    return this.routeParams.lessonId;
  }
  get dayParam(): string {
    return this.routeParams.day;
  }

  get readIndex(): string {
    return this.contentIndex(this.dayParam);
  }

  get bibleTranslations(): string[] {
    return this.bibleData.map((t) => t.name);
  }

  loadQuarterly(): void {
    if (!this.quarter) {
      this.quarterlyLoading = false;
      return;
    }

    this.api.getQuarterly(this.quarter).subscribe({
      next: (data: QuarterlyDetail) => {
        this.quarterlyDetail = data;
        this.quarterlyLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.quarterlyLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  loadLesson(): void {
    if (!this.quarter || !this.lessonId) {
      this.lessonLoading = false;
      this.endLoading();
      return;
    }

    this.api.getLesson(this.quarter, this.lessonId).subscribe({
      next: (data: LessonDetail) => {
        this.lessonDetail = data;
        this.lessonLoading = false;

        // When there's no day param, redirect to today's day
        if (!this.route.snapshot.paramMap.get('day')) {
          const today = moment().startOf('day');
          const dayIndex = this.lessonDetail.days.findIndex((x) => {
            const dayDate = moment(x.date, 'DD/MM/YYYY').startOf('day');
            return moment(today).isSame(dayDate);
          });
          if (dayIndex >= 0) {
            this.router.navigate([
              '/sabbath-school',
              this.quarter,
              'lessons',
              this.lessonId,
              String(dayIndex + 1).padStart(2, '0'),
            ]);
            return;
          }
        }
        this.loadDay();
        this.cdr.markForCheck();
      },
      error: () => {
        this.lessonLoading = false;
        this.endLoading();
        this.cdr.markForCheck();
      },
    });
  }

  loadDay(): void {
    let day = this.dayParam;

    if (/^\d{2}-?/g.test(day) && this.lessonDetail) {
      if (
        this.lessonDetail.days.length &&
        this.lessonDetail.days[Number(day.substring(0, 2)) - 1]
      ) {
        day = this.lessonDetail.days[Number(day.substring(0, 2)) - 1].id;
      }
    }

    this.api.getDayRead(this.quarter, this.lessonId, day).subscribe({
      next: (data: DayRead) => {
        this.bibleData = data.bible || [];
        this.read = data;
        this.readerHtml = this.sanitizer.bypassSecurityTrustHtml(
          wrapScrollableContent(data.content || ''),
        );
        this.endLoading();
        this.scrollToTopIfNeeded();
        this.updateSeo(data);
        this.cdr.markForCheck();
      },
      error: () => {
        this.scrollToTopOnLoad = false;
        this.endLoading();
        this.cdr.markForCheck();
      },
    });
  }

  private scrollToTopIfNeeded(): void {
    if (!this.scrollToTopOnLoad) {
      return;
    }

    this.scrollToTopOnLoad = false;
    scrollToTop();
  }

  private updateSeo(read: DayRead): void {
    const readTitle = read.title?.trim();

    this.seo.setPageMeta({
      title: readTitle
        ? $localize`:@@sabbathSchool.read.seo.title:${readTitle}:readTitle: - Съботен урок`
        : SABBATH_SCHOOL_PAGE_META.title,
      socialTitle: readTitle
        ? $localize`:@@sabbathSchool.read.seo.socialTitle:${readTitle}:readTitle:: съботен урок`
        : SABBATH_SCHOOL_PAGE_META.socialTitle,
      description: readTitle
        ? $localize`:@@sabbathSchool.read.seo.description:Съботен урок: ${readTitle}:readTitle:. Изучавайте Библията заедно с нас.`
        : SABBATH_SCHOOL_PAGE_META.description,
      path: `sabbath-school/${this.quarter}/lessons/${this.lessonId}/${this.dayParam}`,
      image: SABBATH_SCHOOL_OG_IMAGE,
      keywords: readTitle
        ? [SABBATH_SCHOOL_LESSON_KEYWORD, SABBATH_SCHOOL_SCHOOL_KEYWORD, readTitle]
        : SABBATH_SCHOOL_PAGE_META.keywords,
    });
  }

  loadAudio(): void {
    if (!this.quarter || !this.lessonId) {
      return;
    }

    const audioIndex = this.contentIndex(AUDIO_TARGET_DAY);
    this.api.getAudio(this.quarter).subscribe({
      next: (data: AudioItem[]) => {
        this.audio = data.filter((item: AudioItem) => item.targetIndex === audioIndex);
        this.cdr.markForCheck();
      },
      error: () => {},
    });
  }

  slugify(dayIndex: number): string {
    return dayIndex.toString().padStart(2, '0');
  }

  dayRoute(dayIndex: number): string[] {
    return ['/sabbath-school', this.quarter, 'lessons', this.lessonId, this.slugify(dayIndex + 1)];
  }

  onDaysDialogClick(event: MouseEvent, dialog: HTMLDialogElement): void {
    if (event.target !== dialog) {
      return;
    }
    dialog.close();
  }

  onReaderClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const verseLink = target.closest('a.verse');
    if (verseLink) {
      event.preventDefault();
      this.openBibleVerse(verseLink.getAttribute('verse') || '');
      return;
    }

    const appealTitle = target.closest('.ss-donation-appeal-title');
    if (appealTitle) {
      appealTitle.classList.toggle('ss-donation-appeal-title-expanded');
    }
  }

  openBibleVerse(verseKey = ''): void {
    this.selectedVerseKey = verseKey;
    this.selectedTranslation = this.resolveTranslation();
    this.renderBibleVerse();
    this.bibleModalOpen = true;
  }

  selectTranslation(name: string): void {
    if (name === this.selectedTranslation) {
      return;
    }

    this.selectedTranslation = name;
    this.saveBibleTranslation();
    this.renderBibleVerse();
  }

  private resolveTranslation(): string {
    const translations = this.bibleTranslations;

    if (translations.includes(this.selectedTranslation)) {
      return this.selectedTranslation;
    }

    const preferred = PREFERRED_BIBLE_TRANSLATIONS[this.locale];
    if (translations.includes(preferred)) {
      return preferred;
    }

    return translations[0] || '';
  }

  private contentIndex(day: string): string {
    return `${this.locale}-${this.quarter}-${this.lessonId}-${day}`;
  }

  private renderBibleVerse(): void {
    const translation = this.bibleData.find((t) => t.name === this.selectedTranslation);
    const markdown = this.buildBibleMarkdown(translation?.verses ?? {});

    if (!markdown.trim()) {
      this.selectedBibleHtml = '';
      return;
    }

    const html = marked.parse(markdown) as string;
    this.selectedBibleHtml = this.sanitizer.bypassSecurityTrustHtml(wrapBibleSections(html));
  }

  private buildBibleMarkdown(verses: Record<string, string>): string {
    const markdown = this.selectedVerseKey
      ? (verses[this.selectedVerseKey] ?? '')
      : Object.values(verses).join('\n\n');

    return markdown.replace(/\\n/g, '\n');
  }

  get currentDayIndex(): number {
    const lessonDetail = this.lessonDetail;
    const read = this.read;
    if (!lessonDetail || !read) {
      return -1;
    }

    return lessonDetail.days.findIndex((day) => day.id === read.id);
  }

  get prevDayRoute(): string[] | null {
    const index = this.currentDayIndex;
    if (index <= 0) {
      return null;
    }

    return this.dayRoute(index - 1);
  }

  get nextDayRoute(): string[] | null {
    const days = this.lessonDetail?.days;
    const index = this.currentDayIndex;
    if (!days || index < 0 || index >= days.length - 1) {
      return null;
    }

    return this.dayRoute(index + 1);
  }
}
