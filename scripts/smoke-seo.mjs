#!/usr/bin/env node

/**
 * Playwright smoke test over dist/sofiav-sdabg/browser.
 * Serves the production output with the same fallback behaviour as the nginx
 * configuration, mocks external APIs and the YouTube feed, and checks localized
 * prerendered + client-rendered routes.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  BG_CSR_SHELL_PATH,
  EN_CSR_SHELL_PATH,
  MEDIA_FILES_PATH,
  SABBATH_SCHOOL_API_URL,
  YOUTUBE_FEED_PATH,
} from './lib/site-config.mjs';
import { CHURCH_LINKS } from './church-info.mjs';
import {
  resolveFallbackFile,
  resolveStaticFile,
  sendFile,
  sendText,
} from './lib/static-server.mjs';

const YOUTUBE_CHANNEL_URL = CHURCH_LINKS.youtubeChannelUrl;
const YOUTUBE_CHANNEL_ID = new URL(YOUTUBE_CHANNEL_URL).pathname.split('/').filter(Boolean).pop();

const PRERENDERED_ROUTES = [
  {
    url: '/',
    lang: 'bg',
    titlePart: 'Адвентна Църква Слатина',
    navText: 'Вярвания',
  },
  {
    url: '/en/',
    lang: 'en',
    titlePart: 'Adventist Church Slatina',
    navText: 'Beliefs',
  },
  {
    url: '/beliefs/god',
    lang: 'bg',
    titlePart: 'Бог |',
    navText: 'Вярвания',
    highlightText: 'Божието слово',
    linkVersion: 'BPB',
    linkLabel: '2 Пет. 1:20, 21',
  },
  {
    url: '/en/beliefs/god',
    lang: 'en',
    titlePart: 'God |',
    navText: 'Beliefs',
    highlightText: 'The Holy Scriptures',
    linkVersion: 'NKJV',
    linkLabel: '2 Pet. 1:20, 21',
  },
  {
    url: '/songbook',
    lang: 'bg',
    titlePart: 'Църковни песни',
    navText: 'Песни',
    highlightText: 'Църковни песни',
  },
  {
    url: '/en/songbook',
    lang: 'en',
    titlePart: 'Church songs',
    navText: 'Songs',
    highlightText: 'Church songs',
  },
  {
    url: '/blog',
    lang: 'bg',
    titlePart: 'Блог',
    navText: 'Блог',
  },
  {
    url: '/en/blog',
    lang: 'en',
    titlePart: 'Blog',
    navText: 'Blog',
  },
];

const LANGUAGE_SWITCH_CASES = [
  ['/', 'en', '/en/', 'Welcome!'],
  ['/en/', 'bg', '/', 'Добре дошли'],
  ['/beliefs/god', 'en', '/en/beliefs/god', 'The Holy Scriptures'],
  ['/en/beliefs/god', 'bg', '/beliefs/god', 'Божието слово'],
  ['/songbook', 'en', '/en/songbook', 'Church songs'],
  ['/en/songbook', 'bg', '/songbook', 'Църковни песни'],
  ['/blog', 'en', '/en/blog', 'Blog'],
  ['/en/blog', 'bg', '/blog', 'Блог'],
  ['/sabbath-school', 'en', '/en/sabbath-school', 'No lessons available right now.'],
  ['/en/sabbath-school', 'bg', '/sabbath-school', 'Няма налични уроци в момента.'],
  ['/video-archive', 'en', '/en/video-archive', 'No videos available'],
  ['/en/video-archive', 'bg', '/video-archive', 'Няма налични видеа'],
  ['/does-not-exist', 'en', '/en/does-not-exist', 'The page could not be found!'],
  ['/en/does-not-exist', 'bg', '/does-not-exist', 'Страницата не може да бъде намерена!'],
];

const NAVIGATION_CYCLES = [
  {
    homePath: '/',
    steps: [
      { label: 'Вярвания', expectedPath: '/beliefs/god', expectedText: 'Божието слово' },
      {
        label: 'Песни',
        group: 'Ресурси',
        expectedPath: '/songbook',
        expectedText: 'Църковни песни',
      },
      {
        label: 'Съботен урок',
        optional: true,
        expectedPathPrefix: '/sabbath-school/',
      },
      { label: 'Проповеди', expectedPath: '/video-archive', expectedText: 'Видео архив' },
      { label: 'Блог', expectedPath: '/blog', expectedText: 'Блог' },
    ],
  },
  {
    homePath: '/en/',
    steps: [
      { label: 'Beliefs', expectedPath: '/en/beliefs/god', expectedText: 'The Holy Scriptures' },
      {
        label: 'Songs',
        group: 'Resources',
        expectedPath: '/en/songbook',
        expectedText: 'Church songs',
      },
      {
        label: 'Sabbath Lesson',
        optional: true,
        expectedPathPrefix: '/en/sabbath-school/',
      },
      { label: 'Sermons', expectedPath: '/en/video-archive', expectedText: 'Video archive' },
      { label: 'Blog', expectedPath: '/en/blog', expectedText: 'Blog' },
    ],
  },
];

const CLIENT_ROUTES = [
  {
    url: '/sabbath-school',
    lang: 'bg',
    expectedText: 'Няма налични уроци в момента.',
  },
  {
    url: '/en/sabbath-school',
    lang: 'en',
    expectedText: 'No lessons available right now.',
  },
  {
    url: '/video-archive',
    lang: 'bg',
    expectedText: 'Няма налични видеа',
  },
  {
    url: '/en/video-archive',
    lang: 'en',
    expectedText: 'No videos available',
  },
  {
    url: '/does-not-exist',
    lang: 'bg',
    expectedText: 'Страницата не може да бъде намерена!',
  },
  {
    url: '/en/does-not-exist',
    lang: 'en',
    expectedText: 'The page could not be found!',
  },
];

const root = path.resolve('dist/sofiav-sdabg/browser');
const nginxConfigPath = path.resolve('nginx/default.conf');
const EMPTY_YOUTUBE_FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <title>Mock channel</title>
  <author>
    <name>Mock channel</name>
    <uri>${YOUTUBE_CHANNEL_URL}</uri>
  </author>
</feed>`;

function createChecker() {
  const errors = [];
  const fail = (message) => errors.push(message);
  const assert = (condition, message) => {
    if (!condition) {
      fail(message);
    }
  };
  return { errors, fail, assert };
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      sendText(res, 400, 'Malformed request URL');
      return;
    }

    const file = resolveStaticFile(root, pathname) ?? resolveFallbackFile(root, pathname);
    sendFile(res, file);
  });
}

function mockSabbathSchoolResponse(url) {
  if (url.endsWith('/quarterlies/index.json') || url.endsWith('/audio.json')) {
    return '[]';
  }
  if (/\/quarterlies\/[^/]+\/index\.json$/.test(url)) {
    return JSON.stringify({
      quarterly: {
        title: 'Mock quarterly',
        description: '',
        human_date: '',
        cover: '',
        features: [],
        credits: [],
        introduction: '',
      },
      lessons: [],
    });
  }
  if (url.includes('/misc/publishing/info')) {
    return '{"data":null}';
  }
  return '{}';
}

async function mockExternalRequest(route, baseUrl) {
  const url = new URL(route.request().url());

  if (url.pathname === YOUTUBE_FEED_PATH) {
    return route.fulfill({
      status: 200,
      contentType: 'application/atom+xml; charset=utf-8',
      body: EMPTY_YOUTUBE_FEED,
    });
  }

  if (url.origin === baseUrl) {
    return route.continue();
  }

  if (url.href.startsWith(SABBATH_SCHOOL_API_URL)) {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: mockSabbathSchoolResponse(url.href),
    });
  }

  return route.fulfill({ status: 204, body: '' });
}

async function openPage(page, baseUrl, url) {
  const response = await page.goto(baseUrl + url, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
  if (!response) {
    throw new Error(`${url}: navigation returned no response`);
  }
  return response;
}

async function expectText(page, text, url, checker) {
  try {
    await page.getByText(text, { exact: false }).first().waitFor({ timeout: 15000 });
  } catch {
    checker.fail(`${url}: expected text not found: ${text}`);
  }
}

function verifyNginxConfig(checker) {
  const config = fs.existsSync(nginxConfigPath) ? fs.readFileSync(nginxConfigPath, 'utf8') : '';
  checker.assert(
    config.includes(`location = ${YOUTUBE_FEED_PATH}`),
    'nginx config is missing the YouTube feed proxy location',
  );
  checker.assert(
    config.includes(YOUTUBE_CHANNEL_ID),
    'nginx config is missing the YouTube channel ID',
  );
  checker.assert(
    config.includes(`location ${MEDIA_FILES_PATH}`),
    'nginx config is missing the media files proxy',
  );
  checker.assert(
    config.includes('proxy_force_ranges on'),
    'nginx config is missing media byte-range support',
  );
  checker.assert(config.includes(EN_CSR_SHELL_PATH), 'nginx config is missing the EN CSR fallback');
  checker.assert(config.includes(BG_CSR_SHELL_PATH), 'nginx config is missing the BG CSR fallback');
  checker.assert(
    !fs.existsSync(path.resolve('example.htaccess')),
    'example.htaccess must be removed',
  );
}

async function verifyBibleLinks(page, route, checker) {
  const links = page.locator('a.teaching-ref');
  checker.assert((await links.count()) > 0, `${route.url}: expected Bible links`);
  const hrefs = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('href') ?? ''),
  );
  checker.assert(
    hrefs.some((href) => href.includes(`version=${route.linkVersion}`)),
    `${route.url}: expected ${route.linkVersion} Bible links`,
  );
  if (route.linkVersion !== 'BPB') {
    checker.assert(
      hrefs.every((href) => !href.includes('version=BPB')),
      `${route.url}: found unexpected BPB link`,
    );
  }
  await expectText(page, route.linkLabel, route.url, checker);
}

async function verifyPrerenderedRoutes(page, baseUrl, checker) {
  for (const route of PRERENDERED_ROUTES) {
    await openVerifiedRoute(page, baseUrl, route, checker);
    const title = await page.title();
    checker.assert(title.includes(route.titlePart), `${route.url}: unexpected title: ${title}`);
    const nav = (await page.locator('.site-nav').first().textContent()) ?? '';
    checker.assert(
      nav.includes(route.navText),
      `${route.url}: expected nav text: ${route.navText}`,
    );
    if (route.highlightText) {
      await expectText(page, route.highlightText, route.url, checker);
    }
    if (route.linkVersion) {
      await verifyBibleLinks(page, route, checker);
    }
  }
}

async function switchLanguage(page, baseUrl, testCase, checker) {
  const [fromPath, targetLocale, targetPath, expectedTargetText] = testCase;
  await openPage(page, baseUrl, fromPath);
  await page.locator('.prefs-lang button').first().click();
  const link = page.locator(`.prefs-menu a[hreflang="${targetLocale}"]`).first();
  checker.assert(
    (await link.count()) === 1,
    `${fromPath}: language switcher missing ${targetLocale} link`,
  );
  const href = await link.getAttribute('href');
  checker.assert(
    href === targetPath,
    `${fromPath}: language switcher href ${href} != ${targetPath}`,
  );
  await link.click();
  await page.waitForURL((url) => url.pathname === targetPath);
  const lang = await page.locator('html').getAttribute('lang');
  checker.assert(
    lang === targetLocale,
    `${fromPath} -> ${targetPath}: expected lang ${targetLocale}`,
  );
  await expectText(page, expectedTargetText, targetPath, checker);
}

async function verifyLanguageSwitches(page, baseUrl, checker) {
  for (const testCase of LANGUAGE_SWITCH_CASES) {
    await switchLanguage(page, baseUrl, testCase, checker);
  }
}

async function clickNavigation(page, step, checker) {
  if (step.group) {
    // Items inside a dropdown group are only clickable once the group is open.
    await page.locator('.site-nav button.site-nav__link', { hasText: step.group }).first().click();
  }
  const link = page
    .locator('.site-nav a.site-nav__link, .site-nav a.site-nav__menu-item', {
      hasText: step.label,
    })
    .first();
  if (step.optional) {
    if (!(await link.count())) {
      return;
    }
    await link.click();
    await page.waitForURL((url) => url.pathname.startsWith(step.expectedPathPrefix));
    return;
  }

  await link.click();
  await page.waitForURL((url) => url.pathname === step.expectedPath);
  await expectText(page, step.expectedText, step.expectedPath, checker);
}

async function verifyNavigationCycles(page, baseUrl, checker) {
  for (const cycle of NAVIGATION_CYCLES) {
    await openPage(page, baseUrl, cycle.homePath);
    for (const step of cycle.steps) {
      await clickNavigation(page, step, checker);
    }
  }
}

async function openVerifiedRoute(page, baseUrl, route, checker) {
  const response = await openPage(page, baseUrl, route.url);
  checker.assert(response.status() === 200, `${route.url}: expected 200, got ${response.status()}`);
  const lang = await page.locator('html').getAttribute('lang');
  checker.assert(
    lang === route.lang,
    `${route.url}: expected html lang ${route.lang}, got ${lang}`,
  );
  return response;
}

async function verifyClientRoutes(page, baseUrl, checker) {
  for (const route of CLIENT_ROUTES) {
    const response = await openVerifiedRoute(page, baseUrl, route, checker);
    const shell = await response.text();
    checker.assert(
      shell.includes('data-i18n-csr-head'),
      `${route.url}: missing localized CSR fallback head`,
    );
    await expectText(page, route.expectedText, route.url, checker);
  }
}

async function main() {
  if (!fs.existsSync(root)) {
    console.error('[smoke-seo] Missing dist build. Run `npm run build` first.');
    process.exitCode = 1;
    return;
  }

  const checker = createChecker();
  const pageErrors = [];
  verifyNginxConfig(checker);

  const server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let browser;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext();
    await context.route('**/*', (route) => mockExternalRequest(route, baseUrl));
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('Failed to find a valid digest')) {
        pageErrors.push(message.text());
      }
    });

    await verifyPrerenderedRoutes(page, baseUrl, checker);
    await verifyLanguageSwitches(page, baseUrl, checker);
    await verifyNavigationCycles(page, baseUrl, checker);
    await verifyClientRoutes(page, baseUrl, checker);
  } finally {
    if (browser) {
      await browser.close();
    }
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
  }

  if (pageErrors.length) {
    checker.fail(
      `Browser errors:\n${[...new Set(pageErrors)].map((error) => `  - ${error}`).join('\n')}`,
    );
  }

  if (checker.errors.length) {
    console.error(
      `[smoke-seo] Failed:\n${checker.errors.map((error) => `  - ${error}`).join('\n')}`,
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `[smoke-seo] Verified ${PRERENDERED_ROUTES.length} prerendered and ${CLIENT_ROUTES.length} client-rendered routes.`,
  );
}

await main();
