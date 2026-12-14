import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  LOCALE_ID,
  OnInit,
  PLATFORM_ID,
  ViewEncapsulation,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { DomSanitizer, SafeHtml, SafeUrl } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BlogApiService } from '../blog-api.service';
import { getOgImage, SeoService } from '../../shared/services/seo.service';
import type { BlogPost, BlogPostSummary } from '../interfaces/blog-post.interface';
import { BlogPostCardComponent } from '../blog-post-card/blog-post-card.component';
import { ReaderSettingsComponent } from '../../shared/components/reader-settings/reader-settings.component';
import { ReaderSettingsTriggerDirective } from '../../shared/components/reader-settings/reader-settings-trigger.directive';
import {
  ReaderSettingsService,
  provideReaderSettings,
} from '../../shared/components/reader-settings/reader-settings.service';
import { LanguageAlternatesService } from '../../i18n/language-alternates.service';
import { resolveAppLocale } from '../../i18n/locale';
import type { AppLocale } from '../../i18n/locale';

interface ShareLinks {
  facebook: SafeUrl;
  x: SafeUrl;
  whatsapp: SafeUrl;
  viber: SafeUrl;
  email: SafeUrl;
}

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    BlogPostCardComponent,
    ReaderSettingsComponent,
    ReaderSettingsTriggerDirective,
  ],
  selector: 'app-blog-post',
  templateUrl: './blog-post.component.html',
  styleUrls: ['./blog-post.component.scss'],
  // [innerHTML] bypasses style encapsulation (same tradeoff as sabbath-school-read.component.ts).
  encapsulation: ViewEncapsulation.None,
  providers: [provideReaderSettings('blog')],
})
export class BlogPostComponent implements OnInit {
  readonly readerSettings = inject(ReaderSettingsService);
  private readonly api = inject(BlogApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly seo = inject(SeoService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly alternates = inject(LanguageAlternatesService);
  private readonly locale: AppLocale = resolveAppLocale(inject(LOCALE_ID));
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  post: BlogPost | null = null;
  notFound = false;
  relatedPosts: BlogPostSummary[] = [];
  contentHtml: SafeHtml = '';
  shareLinks: ShareLinks | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.alternates.clear();
      this.seo.setJsonLd(null);
    });
  }

  get isFallback(): boolean {
    return this.post !== null && this.post.lang !== this.locale;
  }

  private canonicalTarget(post: BlogPost): { locale: AppLocale; path: string } {
    if (post.lang === 'bg') {
      return { locale: 'bg', path: post.alternates.bg ?? post.path };
    }
    return { locale: 'en', path: post.path };
  }

  ngOnInit(): void {
    // Post data comes from blogPostResolver (see blog.routes.ts), which the Router
    // re-runs and race-guards on every navigation - no manual guarding needed here.
    this.route.data
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => this.applyPost((data['post'] as BlogPost | null) ?? null));
  }

  private applyPost(post: BlogPost | null): void {
    if (!post) {
      this.showNotFound();
      return;
    }

    this.post = post;
    this.notFound = false;
    this.contentHtml = this.sanitizer.bypassSecurityTrustHtml(post.contentHtml);
    this.relatedPosts = this.api.getRelatedPosts(post.slug);
    // Untranslated posts have no target-locale path; send the switcher to the blog index.
    this.alternates.set(post.alternates, 'blog');
    this.shareLinks = this.buildShareLinks(post);
    this.updateSeo(post);
    this.cdr.markForCheck();

    if (this.isBrowser) {
      window.scrollTo(0, 0);
    }
  }

  private showNotFound(): void {
    this.post = null;
    this.notFound = true;
    this.relatedPosts = [];
    this.contentHtml = '';
    this.shareLinks = null;
    this.alternates.clear();
    this.seo.setJsonLd(null);
    this.cdr.markForCheck();
  }

  private buildShareLinks(post: BlogPost): ShareLinks {
    const canonical = this.canonicalTarget(post);
    const url = this.seo.pageUrl(canonical.path, canonical.locale);
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(post.title);

    return {
      facebook: this.sanitizer.bypassSecurityTrustUrl(
        `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      ),
      x: this.sanitizer.bypassSecurityTrustUrl(
        `https://x.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      ),
      whatsapp: this.sanitizer.bypassSecurityTrustUrl(
        `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      ),
      viber: this.sanitizer.bypassSecurityTrustUrl(
        `viber://forward?text=${encodedTitle}%20${encodedUrl}`,
      ),
      email: this.sanitizer.bypassSecurityTrustUrl(
        `mailto:?subject=${encodedTitle}&body=${encodedUrl}`,
      ),
    };
  }

  private updateSeo(post: BlogPost): void {
    const canonical = this.canonicalTarget(post);
    const image = post.cover ?? getOgImage('default');
    this.seo.setPageMeta({
      title: post.title,
      description: post.description,
      path: post.path,
      canonicalPath: canonical.path,
      canonicalLocale: canonical.locale,
      alternatePaths: post.alternates,
      image,
      imageAlt: post.title,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated,
      tags: [post.categoryLabel],
      keywords: [
        post.categoryLabel,
        $localize`:@@blog.post.keyword.blog:блог`,
        $localize`:@@blog.post.keyword.article:статия`,
        $localize`:@@blog.post.keyword.adventistChurchSofia:адвентна църква София`,
      ],
    });

    if (post.lang !== this.locale) {
      this.seo.setJsonLd(null);
      return;
    }

    this.seo.setJsonLd({
      headline: post.title,
      description: post.description,
      url: this.seo.pageUrl(post.path, this.locale),
      datePublished: post.date,
      dateModified: post.updated,
      image: this.seo.absoluteUrl(image),
      authorName: post.author,
      section: post.categoryLabel,
      keywords: [post.categoryLabel],
    });
  }
}
