#!/usr/bin/env node

/**
 * Verifies localized SEO output in dist/sofiav-sdabg/browser:
 * - html lang, title, description, robots, canonical per locale
 * - og:locale / og:locale:alternate and localized og:site_name
 * - reciprocal bg/en hreflang links plus x-default -> BG
 * - localized site JSON-LD
 * - localized fallback head in CSR shells
 */

import fs from 'node:fs';
import path from 'node:path';
import { getChurchInfo } from './church-info.mjs';

const SITE_URL = (process.env.SITE_URL || 'https://sofia-v.sdabg.net').replace(/\/+$/, '');
const browserDir = path.resolve('dist/sofiav-sdabg/browser');

const LOCALE_CONFIG = {
  bg: {
    htmlLang: 'bg',
    hreflang: 'bg-BG',
    ogLocale: 'bg_BG',
    alternateOgLocale: 'en_US',
    inLanguage: 'bg-BG',
  },
  en: {
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_US',
    alternateOgLocale: 'bg_BG',
    inLanguage: 'en-US',
  },
};

const errors = [];

function fail(file, message) {
  errors.push(`${path.relative(browserDir, file)}: ${message}`);
}

function getAttr(tag, attr) {
  const match = tag.match(new RegExp(`\\b${attr}="([^"]*)"`, 'i'));
  return match?.[1] ?? null;
}

function getMeta(html, key, value) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const tag = tags.find(
    (candidate) =>
      getAttr(candidate, key)?.toLowerCase() === value.toLowerCase() &&
      getAttr(candidate, 'content') !== null,
  );
  return tag ? getAttr(tag, 'content') : null;
}

function getAllMeta(html, key, value) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  return tags
    .filter((tag) => getAttr(tag, key)?.toLowerCase() === value.toLowerCase())
    .map((tag) => getAttr(tag, 'content'));
}

function getLinks(html, rel) {
  const tags = html.match(/<link\b[^>]*>/gi) ?? [];
  return tags.filter((tag) => getAttr(tag, 'rel')?.toLowerCase() === rel.toLowerCase());
}

function decodePathname(pathname) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

function routePathFromFile(file) {
  const relative = path.relative(browserDir, file).split(path.sep).join('/');
  const withoutIndex = relative === 'index.html' ? '' : relative.replace(/\/index\.html$/, '');
  return `/${decodePathname(withoutIndex)}`.replace(/\/+$/, '') || '/';
}

function walkHtml(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...walkHtml(entryPath));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      result.push(entryPath);
    }
  }
  return result;
}

function expectedRoute(locale, routePath) {
  if (locale === 'en') {
    return routePath === '/' ? '/en' : `/en${routePath}`;
  }
  return routePath === '/' ? '' : routePath;
}

function normalizeUrlPath(pathname) {
  const decoded = decodePathname(pathname);
  if (!decoded || decoded === '/') {
    return '/';
  }
  return decoded.replace(/\/+$/, '');
}

function verifyPrerenderedPage(file) {
  const html = fs.readFileSync(file, 'utf8');
  if (/<meta http-equiv="refresh"/i.test(html)) {
    return;
  }
  const relative = path.relative(browserDir, file).split(path.sep).join('/');
  const locale = relative.startsWith('en/') ? 'en' : 'bg';
  const config = LOCALE_CONFIG[locale];
  const church = getChurchInfo(locale);
  const routePath =
    locale === 'en'
      ? routePathFromFile(file).replace(/^\/en(?=\/|$)/, '') || '/'
      : routePathFromFile(file);

  if (!new RegExp(`<html[^>]*\\blang="${config.htmlLang}"`).test(html)) {
    fail(file, `expected lang="${config.htmlLang}"`);
  }

  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  if (!title) {
    fail(file, 'missing or empty <title>');
  }

  if (!getMeta(html, 'name', 'description')) {
    fail(file, 'missing meta description');
  }
  if (getMeta(html, 'name', 'robots') !== 'index,follow') {
    fail(file, `expected robots index,follow, got ${getMeta(html, 'name', 'robots')}`);
  }
  if (getMeta(html, 'property', 'og:locale') !== config.ogLocale) {
    fail(file, `expected og:locale ${config.ogLocale}`);
  }
  if (getMeta(html, 'property', 'og:locale:alternate') !== config.alternateOgLocale) {
    fail(file, `expected og:locale:alternate ${config.alternateOgLocale}`);
  }
  if (getMeta(html, 'property', 'og:site_name') !== church.shortName) {
    fail(file, `expected og:site_name ${church.shortName}`);
  }
  if (!getMeta(html, 'property', 'og:image:alt')) {
    fail(file, 'missing og:image:alt');
  }
  if (!getMeta(html, 'property', 'og:image')?.startsWith(SITE_URL)) {
    fail(file, 'missing absolute og:image');
  }

  const canonicalLinks = getLinks(html, 'canonical');
  if (canonicalLinks.length !== 1) {
    fail(file, `expected 1 canonical link, found ${canonicalLinks.length}`);
  } else {
    const href = getAttr(canonicalLinks[0], 'href');
    if (!href) {
      fail(file, 'canonical missing href');
    } else {
      const url = new URL(href);
      const expectedPath = normalizeUrlPath(expectedRoute(locale, routePath));
      if (url.origin !== new URL(SITE_URL).origin) {
        fail(file, `canonical has wrong origin: ${href}`);
      }
      if (normalizeUrlPath(url.pathname) !== expectedPath) {
        fail(file, `canonical path ${url.pathname} != expected ${expectedPath}`);
      }
    }
  }

  const hreflangLinks = getLinks(html, 'alternate').filter((tag) => getAttr(tag, 'hreflang'));
  const byLang = new Map(
    hreflangLinks.map((tag) => [getAttr(tag, 'hreflang'), getAttr(tag, 'href')]),
  );
  for (const required of ['bg-BG', 'en', 'x-default']) {
    if (!byLang.get(required)) {
      fail(file, `missing hreflang=${required}`);
    }
  }

  const bgHref = byLang.get('bg-BG');
  const enHref = byLang.get('en');
  const xDefaultHref = byLang.get('x-default');
  if (bgHref && enHref && xDefaultHref) {
    if (xDefaultHref !== bgHref) {
      fail(file, 'x-default should point to the BG URL');
    }
    if (!bgHref.startsWith(`${SITE_URL}/`) && bgHref !== SITE_URL) {
      fail(file, `bg hreflang has wrong URL: ${bgHref}`);
    }
    if (!enHref.startsWith(`${SITE_URL}/en`)) {
      fail(file, `en hreflang has wrong URL: ${enHref}`);
    }
  }

  const rssLink = getLinks(html, 'alternate').find(
    (tag) => getAttr(tag, 'type') === 'application/rss+xml',
  );
  const expectedRss = locale === 'en' ? `${SITE_URL}/en/rss.xml` : `${SITE_URL}/rss.xml`;
  if (!rssLink || getAttr(rssLink, 'href') !== expectedRss) {
    fail(file, `expected RSS alternate ${expectedRss}`);
  }

  const siteJsonLd = html
    .match(/<script\b[^>]*data-seo-site-json-ld="true"[^>]*>([\s\S]*?)<\/script>/i)?.[1]
    ?.trim();
  if (!siteJsonLd) {
    fail(file, 'missing localized site JSON-LD');
  } else {
    try {
      const schema = JSON.parse(siteJsonLd);
      const website = schema['@graph']?.find((node) => node['@type'] === 'WebSite');
      const churchNode = schema['@graph']?.find((node) => node['@type'] === 'Church');
      if (website?.['inLanguage'] !== config.inLanguage) {
        fail(file, `expected site JSON-LD inLanguage ${config.inLanguage}`);
      }
      if (churchNode?.name !== church.name) {
        fail(file, `expected site JSON-LD church name ${church.name}`);
      }
    } catch {
      fail(file, 'invalid site JSON-LD');
    }
  }
}

function verifyCsrShell(file, locale) {
  const html = fs.readFileSync(file, 'utf8');
  const config = LOCALE_CONFIG[locale];
  const church = getChurchInfo(locale);

  if (!new RegExp(`<html[^>]*\\blang="${config.htmlLang}"`).test(html)) {
    fail(file, `expected lang="${config.htmlLang}"`);
  }
  if (!html.includes('data-i18n-csr-head')) {
    fail(file, 'missing localized CSR fallback head');
  }
  if (!html.match(/<title>[^<]+<\/title>/i)) {
    fail(file, 'missing fallback <title>');
  }
  if (!getMeta(html, 'name', 'description')) {
    fail(file, 'missing fallback meta description');
  }
  if (getMeta(html, 'property', 'og:locale') !== config.ogLocale) {
    fail(file, `expected fallback og:locale ${config.ogLocale}`);
  }
  if (getMeta(html, 'property', 'og:site_name') !== church.shortName) {
    fail(file, `expected fallback og:site_name ${church.shortName}`);
  }
  if (getLinks(html, 'canonical').length) {
    fail(file, 'CSR shell should not contain a route-specific canonical link');
  }
  if (!html.match(/<script\b[^>]*data-seo-site-json-ld="true"/i)) {
    fail(file, 'missing fallback site JSON-LD');
  }
}

const htmlFiles = walkHtml(browserDir);
for (const file of htmlFiles) {
  const relative = path.relative(browserDir, file).split(path.sep).join('/');
  if (relative === 'index.csr.html') {
    verifyCsrShell(file, 'bg');
  } else if (relative === 'en/index.csr.html') {
    verifyCsrShell(file, 'en');
  } else if (
    relative === 'index.html' ||
    relative === 'en/index.html' ||
    relative.endsWith('/index.html')
  ) {
    verifyPrerenderedPage(file);
  }
}

if (fs.existsSync(path.join(browserDir, 'en/en'))) {
  errors.push('en/en directory must not exist');
}

if (errors.length) {
  console.error('[verify-seo] Failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`[verify-seo] Verified ${htmlFiles.length} HTML files.`);
