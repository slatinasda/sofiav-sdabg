import { DOCUMENT } from '@angular/common';
import { Inject, Injectable, LOCALE_ID } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { AppTitleService } from '../../app-title.service';
import { ChurchInfo, getChurchInfo } from '../church-info';
import { environment } from '../../../environments/environment';
import {
  SUPPORTED_LOCALES,
  getRuntimeLocale,
  localePath,
  resolveAppLocale,
} from '../../i18n/locale';
import type { AppLocale, LocaleAlternates } from '../../i18n/locale';

export interface BlogPostingSchema {
  headline: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
  authorName: string;
  section?: string;
  keywords?: string[];
}

/** Page metadata with app-relative paths; canonical overrides and translated alternates are optional. */
export interface PageMeta {
  title: string;
  appendSiteName?: boolean;
  socialTitle?: string;
  description: string;
  path: string;
  canonicalPath?: string;
  canonicalLocale?: AppLocale;
  alternatePaths?: LocaleAlternates;
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  keywords?: string[];
  noIndex?: boolean;
}

interface MetaSelector {
  name?: string;
  property?: string;
}

interface PageMetaContext {
  url: string;
  socialTitle: string;
  image: SocialImage;
  alternateLocale: AppLocale | undefined;
}

interface SocialImage {
  url: string;
  alt: string;
  mimeType: string;
  width?: number;
  height?: number;
}

export type OgImageKey = 'default' | 'beliefs' | 'blog' | 'sabbathSchool' | 'sermons' | 'songbook';

const OG_IMAGE_FILES: Record<AppLocale, Record<OgImageKey, string>> = {
  bg: {
    default: 'seo/og-default.jpg',
    beliefs: 'seo/og-beliefs.jpg',
    blog: 'seo/og-blog.jpg',
    sabbathSchool: 'seo/og-sabbath-school.jpg',
    sermons: 'seo/og-sermons.jpg',
    songbook: 'seo/og-songbook.jpg',
  },
  en: {
    default: 'seo/og-en-default.jpg',
    beliefs: 'seo/og-en-beliefs.jpg',
    blog: 'seo/og-en-blog.jpg',
    sabbathSchool: 'seo/og-en-sabbath-school.jpg',
    sermons: 'seo/og-en-sermons.jpg',
    songbook: 'seo/og-en-songbook.jpg',
  },
};

export function getOgImage(key: OgImageKey, locale: AppLocale = getRuntimeLocale()): string {
  return OG_IMAGE_FILES[locale][key];
}

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const X_HANDLE = '@SlatinaChurch';

interface LocaleSeoConfig {
  hreflang: string;
  ogLocale: string;
  inLanguage: string;
}

const LOCALE_SEO: Record<AppLocale, LocaleSeoConfig> = {
  bg: { hreflang: 'bg-BG', ogLocale: 'bg_BG', inLanguage: 'bg-BG' },
  en: { hreflang: 'en', ogLocale: 'en_US', inLanguage: 'en-US' },
};

interface SiteSeoSchemaCopy {
  slogan: string;
  streetAddress: string;
  addressRegion: string;
  areaServed: string;
  rssTitle: string;
}

const SITE_SCHEMA_COPY: Record<AppLocale, SiteSeoSchemaCopy> = {
  bg: {
    slogan: 'Опознайте Исус заедно с нас.',
    streetAddress: 'ул. Гео Милев 136',
    addressRegion: 'кв. Слатина',
    areaServed: 'София',
    rssTitle: 'Блог RSS',
  },
  en: {
    slogan: 'Get to know Jesus with us.',
    streetAddress: '136 Geo Milev St',
    addressRegion: 'Slatina',
    areaServed: 'Sofia',
    rssTitle: 'Blog RSS',
  },
};

const GENERATED_IMAGE_PREFIX = 'seo/';
const ARTICLE_TAG_ATTR = 'data-seo-article-tag';
const JSON_LD_ATTR = 'data-seo-json-ld';
const SITE_JSON_LD_ATTR = 'data-seo-site-json-ld';
const HREFLANG_ATTR = 'data-seo-hreflang';
const RSS_LINK_ATTR = 'data-seo-rss';
const THEME_COLOR = '#55a79a';

const SAME_AS_LINKS = [
  'https://www.youtube.com/channel/UCJGsHxYVN2cwmA9ds13vmyw',
  'https://x.com/SlatinaChurch',
  'https://www.facebook.com/AdventistChurchSlatina',
  'https://github.com/slatinasda/sofiav-sdabg/',
];

const IMAGE_MIME_TYPES: Record<string, string> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly locale: AppLocale;
  private readonly churchInfo: ChurchInfo;

  constructor(
    private appTitleService: AppTitleService,
    private meta: Meta,
    @Inject(DOCUMENT) private document: Document,
    @Inject(LOCALE_ID) localeId: string,
  ) {
    this.locale = resolveAppLocale(localeId);
    this.churchInfo = getChurchInfo(this.locale);
  }

  absoluteUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }

    const baseUrl = environment.siteUrl.replace(/\/+$/, '');
    return `${baseUrl}/${path.replace(/^\/+/, '')}`;
  }

  /** Absolute public URL for an app-relative page path in the given locale. */
  pageUrl(path: string, locale: AppLocale = this.locale): string {
    return this.absoluteUrl(localePath(locale, path));
  }

  /** Locale-specific RSS path, e.g. `/rss.xml` or `/en/rss.xml`. */
  get rssPath(): string {
    return localePath(this.locale, 'rss.xml');
  }

  setPageMeta(pageMeta: PageMeta): void {
    const alternates = pageMeta.alternatePaths ?? {
      bg: pageMeta.path,
      en: pageMeta.path,
    };
    const otherLocale: AppLocale = this.locale === 'bg' ? 'en' : 'bg';
    const hasAlternate = !pageMeta.noIndex && alternates[otherLocale] !== undefined;
    const context: PageMetaContext = {
      url: pageMeta.noIndex
        ? this.pageUrl(pageMeta.path)
        : this.pageUrl(
            pageMeta.canonicalPath ?? pageMeta.path,
            pageMeta.canonicalLocale ?? this.locale,
          ),
      socialTitle: pageMeta.socialTitle ?? pageMeta.title,
      image: this.resolveSocialImage(pageMeta),
      alternateLocale: hasAlternate ? otherLocale : undefined,
    };

    this.appTitleService.setTitle(pageMeta.title, pageMeta.appendSiteName);
    this.setDocumentMeta(pageMeta);
    this.setOpenGraphMeta(pageMeta, context);
    this.setTwitterMeta(pageMeta, context);
    this.setArticleMeta(pageMeta);
    this.setKeywords(pageMeta.keywords ?? []);
    this.setRssLink();

    if (pageMeta.noIndex) {
      this.removeCanonicalUrl();
      this.removeHreflangLinks();
      return;
    }

    this.setCanonicalUrl(context.url);
    this.setHreflangLinks(alternates);
  }

  setSiteJsonLd(): void {
    this.removeSiteJsonLd();

    const siteBase = environment.siteUrl.replace(/\/+$/, '');
    const copy = SITE_SCHEMA_COPY[this.locale];
    const churchId = `${siteBase}/#church`;
    const schema = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Church',
          '@id': churchId,
          name: this.churchInfo.name,
          alternateName: this.churchInfo.abbreviation,
          url: `${siteBase}/`,
          logo: this.absoluteUrl('assets/img/logos/logo-sda-square.svg'),
          image: this.absoluteUrl(getOgImage('default', this.locale)),
          description: this.churchInfo.description,
          slogan: copy.slogan,
          email: 'slatina.church@gmail.com',
          address: {
            '@type': 'PostalAddress',
            streetAddress: copy.streetAddress,
            addressLocality: this.churchInfo.city,
            addressRegion: copy.addressRegion,
            addressCountry: 'BG',
          },
          areaServed: copy.areaServed,
          sameAs: SAME_AS_LINKS,
        },
        {
          '@type': 'WebSite',
          '@id': `${siteBase}/#website`,
          url: `${siteBase}/`,
          name: this.churchInfo.shortName,
          description: this.churchInfo.description,
          publisher: { '@id': churchId },
          inLanguage: LOCALE_SEO[this.locale].inLanguage,
        },
      ],
    };

    this.appendJsonLd(schema, SITE_JSON_LD_ATTR);
  }

  setJsonLd(schema: BlogPostingSchema | null): void {
    this.removeJsonLd();

    if (!schema) {
      return;
    }

    this.appendJsonLd(this.buildBlogPostingSchema(schema), JSON_LD_ATTR);
  }

  private setDocumentMeta(pageMeta: PageMeta): void {
    this.setMeta({ name: 'description' }, pageMeta.description);
    this.setMeta({ name: 'robots' }, pageMeta.noIndex ? 'noindex,follow' : 'index,follow');
    this.setMeta({ name: 'theme-color' }, THEME_COLOR);
  }

  private setOpenGraphMeta(pageMeta: PageMeta, context: PageMetaContext): void {
    this.setMeta({ property: 'og:locale' }, LOCALE_SEO[this.locale].ogLocale);
    this.setMeta(
      { property: 'og:locale:alternate' },
      context.alternateLocale ? LOCALE_SEO[context.alternateLocale].ogLocale : undefined,
    );
    this.setMeta({ property: 'og:type' }, pageMeta.type ?? 'website');
    this.setMeta({ property: 'og:site_name' }, this.churchInfo.shortName);
    this.setMeta({ property: 'og:title' }, context.socialTitle);
    this.setMeta({ property: 'og:description' }, pageMeta.description);
    this.setMeta({ property: 'og:url' }, context.url);
    this.setMeta({ property: 'og:image' }, context.image.url);
    this.setMeta({ property: 'og:image:secure_url' }, context.image.url);
    this.setMeta({ property: 'og:image:type' }, context.image.mimeType);
    this.setMeta({ property: 'og:image:alt' }, context.image.alt);
    this.setMeta({ property: 'og:image:width' }, context.image.width?.toString());
    this.setMeta({ property: 'og:image:height' }, context.image.height?.toString());
  }

  private setTwitterMeta(pageMeta: PageMeta, context: PageMetaContext): void {
    this.setMeta({ name: 'twitter:card' }, 'summary_large_image');
    this.setMeta({ name: 'twitter:site' }, X_HANDLE);
    this.setMeta({ name: 'twitter:creator' }, X_HANDLE);
    this.setMeta({ name: 'twitter:title' }, context.socialTitle);
    this.setMeta({ name: 'twitter:description' }, pageMeta.description);
    this.setMeta({ name: 'twitter:image' }, context.image.url);
    this.setMeta({ name: 'twitter:image:alt' }, context.image.alt);
  }

  private setArticleMeta(pageMeta: PageMeta): void {
    this.setMeta({ property: 'article:published_time' }, pageMeta.publishedTime);
    this.setMeta({ property: 'article:modified_time' }, pageMeta.modifiedTime);
    this.setArticleTags(pageMeta.tags ?? []);
  }

  private setKeywords(keywords: string[]): void {
    this.setMeta({ name: 'keywords' }, keywords.length ? keywords.join(', ') : undefined);
  }

  private resolveSocialImage(pageMeta: PageMeta): SocialImage {
    const imagePath = pageMeta.image ?? getOgImage('default', this.locale);
    const isGeneratedCard = imagePath.startsWith(GENERATED_IMAGE_PREFIX);

    return {
      url: this.absoluteUrl(imagePath),
      alt: pageMeta.imageAlt ?? this.churchInfo.name,
      mimeType: this.imageMimeType(imagePath),
      width: pageMeta.imageWidth ?? (isGeneratedCard ? OG_IMAGE_WIDTH : undefined),
      height: pageMeta.imageHeight ?? (isGeneratedCard ? OG_IMAGE_HEIGHT : undefined),
    };
  }

  private buildBlogPostingSchema(schema: BlogPostingSchema): Record<string, unknown> {
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: schema.headline,
      description: schema.description,
      url: schema.url,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': schema.url,
      },
      datePublished: schema.datePublished,
      ...(schema.dateModified ? { dateModified: schema.dateModified } : {}),
      ...(schema.image
        ? {
            image: {
              '@type': 'ImageObject',
              url: schema.image,
            },
          }
        : {}),
      author: {
        '@type': 'Organization',
        name: schema.authorName,
        url: environment.siteUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: this.churchInfo.name,
        url: environment.siteUrl,
        logo: {
          '@type': 'ImageObject',
          url: this.absoluteUrl('assets/img/logos/logo-sda-square.svg'),
        },
      },
      ...(schema.section ? { articleSection: schema.section } : {}),
      ...(schema.keywords?.length ? { keywords: schema.keywords.join(', ') } : {}),
      inLanguage: LOCALE_SEO[this.locale].inLanguage,
    };
  }

  private setCanonicalUrl(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }

    link.setAttribute('href', url);
  }

  private removeCanonicalUrl(): void {
    this.document.head.querySelector('link[rel="canonical"]')?.remove();
  }

  private setHreflangLinks(alternates: LocaleAlternates): void {
    this.removeHreflangLinks();

    for (const locale of SUPPORTED_LOCALES) {
      const path = alternates[locale];
      if (path === undefined) {
        continue;
      }

      this.appendHreflangLink(LOCALE_SEO[locale].hreflang, this.pageUrl(path, locale));
    }

    const defaultLocale: AppLocale = alternates.bg !== undefined ? 'bg' : 'en';
    const defaultPath = alternates[defaultLocale] ?? alternates.en ?? alternates.bg;
    if (defaultPath !== undefined) {
      this.appendHreflangLink('x-default', this.pageUrl(defaultPath, defaultLocale));
    }
  }

  private appendHreflangLink(hreflang: string, href: string): void {
    const link = this.document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    link.setAttribute(HREFLANG_ATTR, 'true');
    this.document.head.appendChild(link);
  }

  private removeHreflangLinks(): void {
    this.document.head.querySelectorAll(`link[${HREFLANG_ATTR}]`).forEach((el) => el.remove());
  }

  private setRssLink(): void {
    const href = this.absoluteUrl(this.rssPath);
    const title = SITE_SCHEMA_COPY[this.locale].rssTitle;
    let link = this.document.head.querySelector<HTMLLinkElement>(`link[${RSS_LINK_ATTR}]`);

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('type', 'application/rss+xml');
      link.setAttribute(RSS_LINK_ATTR, 'true');
      this.document.head.appendChild(link);
    }

    link.setAttribute('title', title);
    link.setAttribute('href', href);
  }

  private setMeta(tag: MetaSelector, content?: string): void {
    if (content) {
      this.meta.updateTag({ ...tag, content });
      return;
    }

    const selector = tag.property
      ? `property="${tag.property}"`
      : tag.name
        ? `name="${tag.name}"`
        : null;

    if (!selector) {
      return;
    }

    this.meta.removeTag(selector);
  }

  private setArticleTags(tags: string[]): void {
    this.document.head.querySelectorAll(`meta[${ARTICLE_TAG_ATTR}]`).forEach((el) => el.remove());

    for (const tag of tags) {
      const meta = this.document.createElement('meta');
      meta.setAttribute('property', 'article:tag');
      meta.setAttribute('content', tag);
      meta.setAttribute(ARTICLE_TAG_ATTR, 'true');
      this.document.head.appendChild(meta);
    }
  }

  private removeJsonLd(): void {
    this.document.head.querySelectorAll(`script[${JSON_LD_ATTR}]`).forEach((el) => el.remove());
  }

  private removeSiteJsonLd(): void {
    this.document.head
      .querySelectorAll(`script[${SITE_JSON_LD_ATTR}]`)
      .forEach((el) => el.remove());
  }

  private appendJsonLd(schema: Record<string, unknown>, attr: string): void {
    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute(attr, 'true');
    script.textContent = JSON.stringify(schema);
    this.document.head.appendChild(script);
  }

  private imageMimeType(imagePath: string): string {
    const cleanPath = imagePath.split(/[?#]/)[0];
    const extension = cleanPath.split('.').pop()?.toLowerCase();

    if (!extension) {
      return 'image/jpeg';
    }

    return IMAGE_MIME_TYPES[extension] ?? 'image/jpeg';
  }
}
