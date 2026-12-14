#!/usr/bin/env node

/**
 * Verifies the localized build output, cleans files Angular copies into each
 * locale subPath, adds localized fallback head metadata to the CSR shells, and
 * copies English-only generated static files from the blog build staging dir.
 */

import fs from 'node:fs';
import path from 'node:path';
import { getChurchInfo } from './church-info.mjs';

const SITE_URL = process.env.SITE_URL || 'https://sofia-v.sdabg.net';
const browserDir = path.resolve('dist/sofiav-sdabg/browser');
const enStaticDir = path.resolve('tmp/i18n-static/en');
const bgIndex = path.join(browserDir, 'index.html');
const bgCsrShell = path.join(browserDir, 'index.csr.html');
const enIndex = path.join(browserDir, 'en/index.html');
const enCsrShell = path.join(browserDir, 'en/index.csr.html');

const CSR_HEAD_MARKER = 'data-i18n-csr-head';

const SITE_SEO = {
  bg: {
    htmlLang: 'bg',
    title: 'Адвентна църква в София - Слатина | Богослужения в събота',
    description:
      'В кв. Слатина, София. Всяка събота: съботно училище и богослужение; през седмицата: проповеди, песни и блог. Заповядайте!',
    socialTitle: 'Съботно училище, богослужение и проповеди на живо',
    rssTitle: 'Блог RSS',
    ogLocale: 'bg_BG',
    alternateOgLocale: 'en_US',
    inLanguage: 'bg-BG',
    homePath: '/',
    rssPath: '/rss.xml',
    ogImage: '/seo/og-default.jpg',
    slogan: 'Опознайте Исус заедно с нас.',
    streetAddress: 'ул. Гео Милев 136',
    addressRegion: 'кв. Слатина',
    areaServed: 'София',
  },
  en: {
    htmlLang: 'en',
    title: 'Seventh-day Adventist Church in Sofia - Slatina | Saturday Worship',
    description:
      'In Slatina, Sofia. Every Saturday: Sabbath School and worship service; during the week: sermons, songs and blog. Join us!',
    socialTitle: 'Sabbath School, worship service and live sermons',
    rssTitle: 'Blog RSS',
    ogLocale: 'en_US',
    alternateOgLocale: 'bg_BG',
    inLanguage: 'en-US',
    homePath: '/en/',
    rssPath: '/en/rss.xml',
    ogImage: '/seo/og-en-default.jpg',
    slogan: 'Get to know Jesus with us.',
    streetAddress: '136 Geo Milev St',
    addressRegion: 'Slatina',
    areaServed: 'Sofia',
  },
};

const SAME_AS_LINKS = [
  'https://www.youtube.com/channel/UCJGsHxYVN2cwmA9ds13vmyw',
  'https://x.com/SlatinaChurch',
  'https://www.facebook.com/AdventistChurchSlatina',
  'https://github.com/slatinasda/sofiav-sdabg/',
];

function fail(message) {
  console.error(`[postbuild-i18n] ${message}`);
  process.exit(1);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function buildCsrFallbackHead(locale) {
  const seo = SITE_SEO[locale];
  const church = getChurchInfo(locale);
  const baseUrl = SITE_URL.replace(/\/+$/, '');
  const ogImageUrl = `${baseUrl}${seo.ogImage}`;
  const rssUrl = `${baseUrl}${seo.rssPath}`;
  const churchId = `${baseUrl}/#church`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Church',
        '@id': churchId,
        name: church.name,
        alternateName: church.abbreviation,
        url: `${baseUrl}/`,
        logo: `${baseUrl}/assets/img/logos/logo-sda-square.svg`,
        image: ogImageUrl,
        description: church.description,
        slogan: seo.slogan,
        email: 'slatina.church@gmail.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: seo.streetAddress,
          addressLocality: church.city,
          addressRegion: seo.addressRegion,
          addressCountry: 'BG',
        },
        areaServed: seo.areaServed,
        sameAs: SAME_AS_LINKS,
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: `${baseUrl}/`,
        name: church.shortName,
        description: church.description,
        publisher: { '@id': churchId },
        inLanguage: seo.inLanguage,
      },
    ],
  };

  return [
    `    <!-- Localized fallback head for client-rendered routes (${CSR_HEAD_MARKER}) -->`,
    `    <title>${escapeHtml(seo.title)}</title>`,
    `    <meta name="description" content="${escapeHtml(seo.description)}" />`,
    `    <meta name="robots" content="index,follow" />`,
    `    <meta name="author" content="${escapeHtml(church.name)}" />`,
    `    <link rel="alternate" type="application/rss+xml" title="${escapeHtml(seo.rssTitle)}" href="${rssUrl}" />`,
    `    <meta property="og:locale" content="${seo.ogLocale}" />`,
    `    <meta property="og:locale:alternate" content="${seo.alternateOgLocale}" />`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="${escapeHtml(church.shortName)}" />`,
    `    <meta property="og:title" content="${escapeHtml(seo.socialTitle)}" />`,
    `    <meta property="og:description" content="${escapeHtml(seo.description)}" />`,
    `    <meta property="og:url" content="${baseUrl}${seo.homePath}" />`,
    `    <meta property="og:image" content="${ogImageUrl}" />`,
    `    <meta property="og:image:secure_url" content="${ogImageUrl}" />`,
    `    <meta property="og:image:type" content="image/jpeg" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:image:alt" content="${escapeHtml(church.name)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:site" content="@SlatinaChurch" />`,
    `    <meta name="twitter:creator" content="@SlatinaChurch" />`,
    `    <meta name="twitter:title" content="${escapeHtml(seo.socialTitle)}" />`,
    `    <meta name="twitter:description" content="${escapeHtml(seo.description)}" />`,
    `    <meta name="twitter:image" content="${ogImageUrl}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtml(church.name)}" />`,
    `    <script type="application/ld+json" data-seo-site-json-ld="true">${JSON.stringify(jsonLd)}</script>`,
    `  `,
  ].join('\n');
}

function injectCsrHead(filePath, locale) {
  let html = fs.readFileSync(filePath, 'utf8');

  if (html.includes(CSR_HEAD_MARKER)) {
    return;
  }

  if (!html.includes('</head>')) {
    fail(`${path.relative(process.cwd(), filePath)} is missing </head>.`);
  }

  html = html.replace('</head>', `${buildCsrFallbackHead(locale)}</head>`);
  fs.writeFileSync(filePath, html);
}

for (const file of [bgIndex, bgCsrShell, enIndex, enCsrShell]) {
  if (!fs.existsSync(file)) {
    fail(`Expected ${path.relative(process.cwd(), file)} to exist after the localized build.`);
  }
}

// Guard against nested locale output if public/ ever contains an en/ folder.
fs.rmSync(path.join(browserDir, 'en/en'), { recursive: true, force: true });

// These files are generated for the BG site at the root. Angular copies public/*
// into every locale subPath, so remove the stray /en/ duplicates before placing
// the real English-only generated files.
for (const file of ['sitemap.xml', 'robots.txt', 'rss.xml', 'llms.txt']) {
  fs.rmSync(path.join(browserDir, 'en', file), { force: true });
}

for (const file of ['rss.xml', 'llms.txt']) {
  const source = path.join(enStaticDir, file);
  if (!fs.existsSync(source)) {
    fail(
      `Missing English static file ${path.relative(process.cwd(), source)}. Run prebuild:blog first.`,
    );
  }
  fs.copyFileSync(source, path.join(browserDir, 'en', file));
}

injectCsrHead(bgCsrShell, 'bg');
injectCsrHead(enCsrShell, 'en');

const bgHtml = fs.readFileSync(bgIndex, 'utf8');
const enHtml = fs.readFileSync(enIndex, 'utf8');

if (!/<html[^>]*\blang="bg"/.test(bgHtml)) {
  fail('BG index.html is missing lang="bg".');
}
if (!/<html[^>]*\blang="en"/.test(enHtml)) {
  fail('EN index.html is missing lang="en".');
}
if (!/<base[^>]*\bhref="\/en\/"/.test(enHtml)) {
  fail('EN index.html is missing <base href="/en/">.');
}

console.log('[postbuild-i18n] Verified BG and EN build output.');
