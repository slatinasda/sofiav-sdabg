#!/usr/bin/env node

/**
 * Playwright smoke test over dist/sofiav-sdabg/browser.
 * Serves the production output with the same fallback behaviour as example.htaccess,
 * mocks external APIs, and checks localized prerendered + client-rendered routes.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  resolveFallbackFile,
  resolveStaticFile,
  sendFile,
  sendText,
} from './lib/static-server.mjs';

const root = path.resolve('dist/sofiav-sdabg/browser');
const htaccessPath = path.resolve('example.htaccess');

const PRERENDERED_ROUTES = [
  {
    url: '/',
    lang: 'bg',
    titlePart: 'Адвентна църква',
    navText: 'Вярвания',
  },
  {
    url: '/en/',
    lang: 'en',
    titlePart: 'Seventh-day Adventist Church',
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
      { label: 'Проповеди', expectedPath: '/video-archive', expectedText: 'Последни проповеди' },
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
      { label: 'Sermons', expectedPath: '/en/video-archive', expectedText: 'Latest sermons' },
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
  const url = route.request().url();
  if (url.startsWith(baseUrl)) {
    return route.continue();
  }

  if (url.includes('sabbath-school.adventech.io/api/v2')) {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: mockSabbathSchoolResponse(url),
    });
  }

  if (url.includes('/api/youtube_feed.php')) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  }

  if (url.includes('/api/next_live_stream.php')) {
    return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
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

function verifyHtaccess(checker) {
  const htaccess = fs.existsSync(htaccessPath) ? fs.readFileSync(htaccessPath, 'utf8') : '';
  checker.assert(
    htaccess.includes('RewriteRule ^en(/.*)?$ /en/index.csr.html [L]'),
    'example.htaccess is missing the EN CSR fallback rule',
  );
  checker.assert(
    htaccess.includes('RewriteRule ^ /index.csr.html'),
    'example.htaccess is missing the BG CSR fallback rule',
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
    const response = await openPage(page, baseUrl, route.url);
    checker.assert(
      response.status() === 200,
      `${route.url}: expected 200, got ${response.status()}`,
    );
    const lang = await page.locator('html').getAttribute('lang');
    checker.assert(
      lang === route.lang,
      `${route.url}: expected html lang ${route.lang}, got ${lang}`,
    );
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

async function verifyClientRoutes(page, baseUrl, checker) {
  for (const route of CLIENT_ROUTES) {
    const response = await openPage(page, baseUrl, route.url);
    checker.assert(
      response.status() === 200,
      `${route.url}: expected 200, got ${response.status()}`,
    );
    const shell = await response.text();
    checker.assert(
      shell.includes('data-i18n-csr-head'),
      `${route.url}: missing localized CSR fallback head`,
    );
    const lang = await page.locator('html').getAttribute('lang');
    checker.assert(
      lang === route.lang,
      `${route.url}: expected html lang ${route.lang}, got ${lang}`,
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
  verifyHtaccess(checker);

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
