import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AppTitleService } from '../../app-title.service';
import { getChurchInfo } from '../church-info';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, SeoService } from './seo.service';
import { AppLocale } from '../../i18n/locale';

const SEO_TAG_SELECTOR = [
  'meta[name]',
  'meta[property]',
  'link[rel="canonical"]',
  'link[data-seo-hreflang]',
  'link[data-seo-rss]',
  'script[data-seo-json-ld]',
  'script[data-seo-site-json-ld]',
].join(',');

function metaContent(selector: string): string | null {
  return document.head.querySelector<HTMLMetaElement>(selector)?.content ?? null;
}

function canonicalHref(): string | null {
  return document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? null;
}

function hreflangHref(lang: string): string | null {
  return (
    document.head
      .querySelector<HTMLLinkElement>(`link[data-seo-hreflang][hreflang="${lang}"]`)
      ?.getAttribute('href') ?? null
  );
}

function rssHref(): string | null {
  return (
    document.head.querySelector<HTMLLinkElement>('link[data-seo-rss]')?.getAttribute('href') ?? null
  );
}

function jsonLd(selector: string): Record<string, unknown> | null {
  const script = document.head.querySelector<HTMLScriptElement>(selector);
  return script?.textContent ? JSON.parse(script.textContent) : null;
}

describe('SeoService', () => {
  let service: SeoService;

  function configure(locale: AppLocale = 'bg'): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AppTitleService, { provide: LOCALE_ID, useValue: locale }],
    });
    service = TestBed.inject(SeoService);
  }

  beforeEach(() => {
    document.head.querySelectorAll(SEO_TAG_SELECTOR).forEach((element) => element.remove());
    configure('bg');
  });

  describe('absoluteUrl', () => {
    it('prefixes relative paths with the site URL', () => {
      expect(service.absoluteUrl('blog/post')).toBe('http://localhost:4200/blog/post');
      expect(service.absoluteUrl('/blog/post')).toBe('http://localhost:4200/blog/post');
      expect(service.absoluteUrl('')).toBe('http://localhost:4200/');
    });

    it('keeps already absolute URLs unchanged', () => {
      expect(service.absoluteUrl('https://cdn.example.com/cover.jpg')).toBe(
        'https://cdn.example.com/cover.jpg',
      );
    });
  });

  describe('pageUrl', () => {
    it('builds BG URLs at the root and EN URLs under /en', () => {
      expect(service.pageUrl('blog/post')).toBe('http://localhost:4200/blog/post');
      expect(service.pageUrl('')).toBe('http://localhost:4200/');
      expect(service.pageUrl('blog/post', 'en')).toBe('http://localhost:4200/en/blog/post');
      expect(service.pageUrl('', 'en')).toBe('http://localhost:4200/en/');
    });
  });

  describe('setPageMeta (BG)', () => {
    it('sets BG title, canonical, social tags, hreflang and RSS link', () => {
      const church = getChurchInfo('bg');

      service.setPageMeta({
        title: 'Начало',
        description: 'Описание',
        path: '',
      });

      expect(document.title).toBe(`Начало | ${church.shortName}`);
      expect(canonicalHref()).toBe('http://localhost:4200/');
      expect(metaContent('meta[name="robots"]')).toBe('index,follow');
      expect(metaContent('meta[property="og:locale"]')).toBe('bg_BG');
      expect(metaContent('meta[property="og:locale:alternate"]')).toBe('en_US');
      expect(metaContent('meta[property="og:site_name"]')).toBe(church.shortName);
      expect(metaContent('meta[property="og:image"]')).toBe(
        'http://localhost:4200/seo/og-default.jpg',
      );
      expect(metaContent('meta[property="og:image:alt"]')).toBe(church.name);
      expect(metaContent('meta[property="og:image:width"]')).toBe(String(OG_IMAGE_WIDTH));
      expect(metaContent('meta[property="og:image:height"]')).toBe(String(OG_IMAGE_HEIGHT));
      expect(metaContent('meta[name="twitter:card"]')).toBe('summary_large_image');

      expect(hreflangHref('bg-BG')).toBe('http://localhost:4200/');
      expect(hreflangHref('en')).toBe('http://localhost:4200/en/');
      expect(hreflangHref('x-default')).toBe('http://localhost:4200/');
      expect(rssHref()).toBe('http://localhost:4200/rss.xml');
    });

    it('keeps a complete title as-is when appendSiteName is false', () => {
      const title = 'Адвентна църква в София - Слатина | Богослужения в събота';

      service.setPageMeta({
        title,
        appendSiteName: false,
        description: 'Описание',
        path: '',
      });

      expect(document.title).toBe(title);
    });

    it('does not assume generated dimensions for a custom cover image', () => {
      service.setPageMeta({
        title: 'Статия',
        description: 'Описание',
        path: 'blog/post',
        image: 'https://cdn.example.com/cover.jpg',
      });

      expect(metaContent('meta[property="og:image"]')).toBe('https://cdn.example.com/cover.jpg');
      expect(metaContent('meta[property="og:image:width"]')).toBeNull();
      expect(metaContent('meta[property="og:image:height"]')).toBeNull();
      expect(metaContent('meta[property="og:image:type"]')).toBe('image/jpeg');
    });

    it('removes canonical and hreflang links for pages that must not be indexed', () => {
      service.setPageMeta({
        title: 'Начало',
        description: 'Описание',
        path: '',
      });
      expect(canonicalHref()).not.toBeNull();
      expect(hreflangHref('bg-BG')).not.toBeNull();

      service.setPageMeta({
        title: 'Страницата не е намерена',
        description: 'Описание',
        path: 'missing',
        noIndex: true,
      });

      expect(metaContent('meta[name="robots"]')).toBe('noindex,follow');
      expect(canonicalHref()).toBeNull();
      expect(hreflangHref('bg-BG')).toBeNull();
      expect(hreflangHref('en')).toBeNull();
      expect(hreflangHref('x-default')).toBeNull();
      expect(metaContent('meta[property="og:locale:alternate"]')).toBeNull();
    });
  });

  describe('setPageMeta (EN)', () => {
    beforeEach(() => {
      configure('en');
    });

    it('sets EN canonical, localized og tags, hreflang and RSS link', () => {
      const church = getChurchInfo('en');

      service.setPageMeta({
        title: 'Beliefs',
        description: 'English description',
        path: 'beliefs',
      });

      expect(document.title).toBe(`Beliefs | ${church.shortName}`);
      expect(canonicalHref()).toBe('http://localhost:4200/en/beliefs');
      expect(metaContent('meta[property="og:locale"]')).toBe('en_US');
      expect(metaContent('meta[property="og:locale:alternate"]')).toBe('bg_BG');
      expect(metaContent('meta[property="og:site_name"]')).toBe(church.shortName);
      expect(metaContent('meta[property="og:image"]')).toBe(
        'http://localhost:4200/seo/og-en-default.jpg',
      );
      expect(metaContent('meta[property="og:image:alt"]')).toBe(church.name);

      expect(hreflangHref('bg-BG')).toBe('http://localhost:4200/beliefs');
      expect(hreflangHref('en')).toBe('http://localhost:4200/en/beliefs');
      expect(hreflangHref('x-default')).toBe('http://localhost:4200/beliefs');
      expect(rssHref()).toBe('http://localhost:4200/en/rss.xml');
    });

    it('supports canonical overrides and explicit alternate paths', () => {
      service.setPageMeta({
        title: 'Bulgarian-only post',
        description: 'English description',
        path: 'blog/2026/07/bg-post',
        canonicalPath: 'blog/2026/07/bg-post',
        canonicalLocale: 'bg',
        alternatePaths: { bg: 'blog/2026/07/bg-post' },
      });

      expect(canonicalHref()).toBe('http://localhost:4200/blog/2026/07/bg-post');
      expect(hreflangHref('bg-BG')).toBe('http://localhost:4200/blog/2026/07/bg-post');
      expect(hreflangHref('en')).toBeNull();
      expect(hreflangHref('x-default')).toBe('http://localhost:4200/blog/2026/07/bg-post');
    });

    it('uses localized JSON-LD inLanguage and publisher name for BlogPosting', () => {
      const church = getChurchInfo('en');
      const url = 'http://localhost:4200/en/blog/post';

      service.setJsonLd({
        headline: 'Headline',
        description: 'Description',
        url,
        datePublished: '2026-01-01',
        authorName: church.name,
      });

      const script = document.head.querySelector<HTMLScriptElement>('script[data-seo-json-ld]');
      const schema = JSON.parse(script?.textContent ?? '{}');

      expect(schema['@type']).toBe('BlogPosting');
      expect(schema['mainEntityOfPage']).toEqual({ '@type': 'WebPage', '@id': url });
      expect(schema['publisher'].name).toBe(church.name);
      expect(schema['inLanguage']).toBe('en-US');
    });
  });

  describe('setSiteJsonLd', () => {
    it('renders the localized BG site graph', () => {
      const church = getChurchInfo('bg');
      service.setSiteJsonLd();

      const schema = jsonLd('script[data-seo-site-json-ld]');
      const website = (schema?.['@graph'] as Record<string, unknown>[] | undefined)?.find(
        (node) => node['@type'] === 'WebSite',
      );
      const churchNode = (schema?.['@graph'] as Record<string, unknown>[] | undefined)?.find(
        (node) => node['@type'] === 'Church',
      );

      expect(website?.['inLanguage']).toBe('bg-BG');
      expect(website?.['name']).toBe(church.shortName);
      expect(churchNode?.['name']).toBe(church.name);
    });

    it('renders the localized EN site graph and replaces the previous graph', () => {
      const church = getChurchInfo('en');
      service.setSiteJsonLd();
      configure('en');
      service.setSiteJsonLd();

      const scripts = document.head.querySelectorAll('script[data-seo-site-json-ld]');
      expect(scripts.length).toBe(1);

      const schema = jsonLd('script[data-seo-site-json-ld]');
      const website = (schema?.['@graph'] as Record<string, unknown>[] | undefined)?.find(
        (node) => node['@type'] === 'WebSite',
      );
      const churchNode = (schema?.['@graph'] as Record<string, unknown>[] | undefined)?.find(
        (node) => node['@type'] === 'Church',
      );

      expect(website?.['inLanguage']).toBe('en-US');
      expect(website?.['name']).toBe(church.shortName);
      expect(churchNode?.['name']).toBe(church.name);
    });
  });

  describe('setJsonLd', () => {
    it('renders a BlogPosting schema and keeps the site graph', () => {
      const church = getChurchInfo('bg');
      service.setSiteJsonLd();
      const url = 'http://localhost:4200/blog/post';

      service.setJsonLd({
        headline: 'Заглавие',
        description: 'Описание',
        url,
        datePublished: '2026-01-01',
        authorName: church.name,
      });

      const schema = jsonLd('script[data-seo-json-ld]');

      expect(schema?.['@type']).toBe('BlogPosting');
      expect(schema?.['mainEntityOfPage']).toEqual({ '@type': 'WebPage', '@id': url });
      expect((schema?.['publisher'] as Record<string, unknown> | undefined)?.['name']).toBe(
        church.name,
      );
      expect(schema?.['inLanguage']).toBe('bg-BG');
      expect(document.head.querySelector('script[data-seo-site-json-ld]')).not.toBeNull();
    });

    it('removes the schema when null is passed', () => {
      const church = getChurchInfo('bg');
      service.setJsonLd({
        headline: 'Заглавие',
        description: 'Описание',
        url: 'http://localhost:4200/blog/post',
        datePublished: '2026-01-01',
        authorName: church.name,
      });

      service.setJsonLd(null);

      expect(document.head.querySelector('script[data-seo-json-ld]')).toBeNull();
    });
  });
});
