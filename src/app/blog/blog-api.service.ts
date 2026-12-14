import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { SUPPORTED_LOCALES, resolveAppLocale } from '../i18n/locale';
import type { AppLocale, LocaleAlternates } from '../i18n/locale';
import type { BlogCategory, BlogPost, BlogPostSummary } from './interfaces/blog-post.interface';
import bgGeneratedIndex from '../../assets/blog/generated/posts-index.bg.json';
import enGeneratedIndex from '../../assets/blog/generated/posts-index.en.json';
import generatedCategories from '../../assets/blog/generated/categories.json';

const POSTS_BY_LOCALE: Record<AppLocale, BlogPostSummary[]> = {
  bg: bgGeneratedIndex as BlogPostSummary[],
  en: enGeneratedIndex as BlogPostSummary[],
};

interface GeneratedCategory {
  bg: { label: string; slug: string };
  en: { label: string; slug: string };
}

const CATEGORIES = generatedCategories as Record<string, GeneratedCategory>;

export const BLOG_PAGE_SIZE = 9;

export interface BlogPage {
  posts: BlogPostSummary[];
  page: number;
  totalPages: number;
}

export function getBlogPostsForLocale(locale: AppLocale): BlogPostSummary[] {
  return POSTS_BY_LOCALE[locale] ?? [];
}

// Only the locale's posts index loads eagerly; bodies and full-text are fetched on demand.
@Injectable({
  providedIn: 'root',
})
export class BlogApiService {
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));
  private readonly posts = getBlogPostsForLocale(this.locale);

  getPosts(): BlogPostSummary[] {
    return this.posts;
  }

  async getPostBySlug(slug: string): Promise<BlogPost | undefined> {
    if (!this.posts.some((post) => post.slug === slug)) {
      return undefined;
    }

    const module =
      this.locale === 'en'
        ? await import(`../../assets/blog/generated/posts/en/${slug}.json`)
        : await import(`../../assets/blog/generated/posts/bg/${slug}.json`);
    return module.default as BlogPost;
  }

  async getPostByPath(year: string, month: string, slug: string): Promise<BlogPost | undefined> {
    const post = await this.getPostBySlug(slug);

    if (!post || post.year !== year || post.month !== month) {
      return undefined;
    }

    return post;
  }

  getPostsByCategory(categorySlug: string): BlogPostSummary[] {
    return this.posts.filter((post) => post.categorySlug === categorySlug);
  }

  getCategories(): BlogCategory[] {
    const categories = new Map<string, BlogCategory>();

    for (const post of this.posts) {
      if (!categories.has(post.categoryKey)) {
        categories.set(post.categoryKey, {
          key: post.categoryKey,
          label: post.categoryLabel,
          slug: post.categorySlug,
        });
      }
    }

    return [...categories.values()];
  }

  getCategoryAlternates(categoryKey: string): LocaleAlternates {
    const category = CATEGORIES[categoryKey];
    if (!category) {
      return {};
    }

    const alternates: LocaleAlternates = {};
    for (const locale of SUPPORTED_LOCALES) {
      alternates[locale] = `blog/category/${category[locale].slug}`;
    }
    return alternates;
  }

  getPage(
    pageNumber: number,
    posts: BlogPostSummary[] = this.posts,
    pageSize = BLOG_PAGE_SIZE,
  ): BlogPage {
    const totalPages = Math.max(1, Math.ceil(posts.length / pageSize));
    const page = Math.min(Math.max(1, pageNumber), totalPages);
    const start = (page - 1) * pageSize;
    return {
      posts: posts.slice(start, start + pageSize),
      page,
      totalPages,
    };
  }

  getRelatedPosts(slug: string, limit = 2): BlogPostSummary[] {
    const current = this.posts.find((post) => post.slug === slug);
    if (!current) {
      return [];
    }

    const others = this.posts.filter((post) => post.slug !== slug);
    const sameCategory = others.filter((post) => post.categoryKey === current.categoryKey);
    const rest = others.filter((post) => post.categoryKey !== current.categoryKey);
    return [...sameCategory, ...rest].slice(0, limit);
  }

  // Matches title/description only unless fullTextIndex is passed (see getFullTextIndex()).
  searchPosts(
    query: string,
    posts: BlogPostSummary[] = this.posts,
    fullTextIndex?: ReadonlyMap<string, string>,
  ): BlogPostSummary[] {
    const term = query.trim().toLowerCase();
    if (!term) {
      return posts;
    }

    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(term) ||
        post.description.toLowerCase().includes(term) ||
        (fullTextIndex?.get(post.slug)?.includes(term) ?? false),
    );
  }

  // Fetches all post bodies (HTML stripped) as one combined file rather than per-post,
  // since full-text search needs every post's text at once. Only called on opt-in.
  async getFullTextIndex(): Promise<Map<string, string>> {
    const module =
      this.locale === 'en'
        ? await import('../../assets/blog/generated/posts-fulltext.en.json')
        : await import('../../assets/blog/generated/posts-fulltext.bg.json');
    return new Map(Object.entries(module.default as Record<string, string>));
  }
}
