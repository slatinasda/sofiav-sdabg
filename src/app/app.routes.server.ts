import { LOCALE_ID, inject } from '@angular/core';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { BLOG_PAGE_SIZE, getBlogPostsForLocale } from './blog/blog-api.service';
import type { BlogPostSummary } from './blog/interfaces/blog-post.interface';
import { resolveAppLocale } from './i18n/locale';

function currentBlogPosts(): BlogPostSummary[] {
  return getBlogPostsForLocale(resolveAppLocale(inject(LOCALE_ID)));
}

async function blogPostParams() {
  return currentBlogPosts().map((post) => ({
    year: post.year,
    month: post.month,
    slug: post.slug,
  }));
}

async function blogPageParams() {
  const totalPages = Math.max(1, Math.ceil(currentBlogPosts().length / BLOG_PAGE_SIZE));
  // Page 1 redirects to /blog (see blog.routes.ts), so only 2..totalPages need prerendering.
  return Array.from({ length: totalPages - 1 }, (_, i) => ({ page: String(i + 2) }));
}

async function blogCategoryParams() {
  return [...new Set(currentBlogPosts().map((post) => post.categorySlug))].map((category) => ({
    category,
  }));
}

export const serverRoutes: ServerRoute[] = [
  // Content relies on an external API, so serve a client-rendered shell instead of prerendering
  {
    path: 'sabbath-school/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'video-archive/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'blog',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'blog/page/:page',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: blogPageParams,
  },
  {
    path: 'blog/category/:category',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: blogCategoryParams,
  },
  {
    path: 'blog/:year/:month/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: blogPostParams,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
