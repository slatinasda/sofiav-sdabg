#!/usr/bin/env node

/**
 * Reads markdown posts from a content repo checkout and emits per-locale blog data:
 *   - posts-index.<lang>.json: lightweight per-post metadata for the blog list/search
 *   - posts/<lang>/<slug>.json: full rendered post loaded on demand per detail page
 *   - posts-fulltext.<lang>.json: { slug: plainText } map for opt-in full-text search
 *   - categories.json: category labels/slugs for each supported locale
 *   - public/sitemap.xml, rss.xml, robots.txt, llms.txt (BG)
 *   - tmp/i18n-static/en/rss.xml and llms.txt (copied into /en/ by postbuild)
 *   - public/blog/<year>/<month>/<folder>/ shared post images
 *
 * EN index contains real English posts plus BG fallback entries for untranslated posts.
 */

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked, Renderer } from 'marked';
import { getChurchInfo } from './church-info.mjs';

// Keep the fallback in sync with src/environments/environment.prod.ts.
const SITE_URL = process.env.SITE_URL || 'https://sofia-v.sdabg.net';
const LOCALES = ['bg', 'en'];
const CHURCH_INFO = {
  bg: getChurchInfo('bg'),
  en: getChurchInfo('en'),
};
const DEFAULT_AUTHOR = {
  bg: CHURCH_INFO.bg.shortName,
  en: CHURCH_INFO.en.shortName,
};
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COVER_MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};
const ASSET_PATH_PREFIXES = ['/files/', '/assets/', '/seo/', '/api/'];

const rootDir = process.cwd();
const contentDir = path.resolve(rootDir, process.env.BLOG_CONTENT_PATH || './blog-content/posts');
const categoriesFilePath = path.join(path.dirname(contentDir), 'categories.json');
const assetsOutDir = path.resolve(rootDir, 'src/assets/blog/generated');
const postsOutDir = path.join(assetsOutDir, 'posts');
const publicDir = path.resolve(rootDir, 'public');
const publicBlogDir = path.join(publicDir, 'blog');
const enStaticOutDir = path.resolve(rootDir, 'tmp/i18n-static/en');

const STATIC_ROUTES = ['', 'beliefs', 'songbook', 'video-archive', 'sabbath-school'];
const LEGACY_CATEGORIES = [
  { key: 'faith', bg: 'вяра', en: 'Faith' },
  { key: 'history', bg: 'история', en: 'History' },
];
const YEAR_PATTERN = /^\d{4}$/;
const MONTH_PATTERN = /^\d{2}$/;

function fail(message) {
  console.error(`[build-blog-content] ${message}`);
  process.exit(1);
}

function resolvePostPeriod(postDir, postDate) {
  const [folderYear, folderMonth] = path.relative(contentDir, postDir).split(path.sep);

  if (YEAR_PATTERN.test(folderYear) && MONTH_PATTERN.test(folderMonth)) {
    return { year: folderYear, month: folderMonth };
  }

  return {
    year: String(postDate.getUTCFullYear()),
    month: String(postDate.getUTCMonth() + 1).padStart(2, '0'),
  };
}

function buildPostPath(year, month, slug) {
  return `/blog/${year}/${month}/${slug}`;
}

function parseFrontmatterDate(value, field, label) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    fail(`${label} has an invalid "${field}" frontmatter value.`);
  }

  return date;
}

function loadCategories() {
  if (!fs.existsSync(categoriesFilePath)) {
    const entries = new Map(
      LEGACY_CATEGORIES.map((category) => [
        category.key,
        { key: category.key, bg: category.bg, en: category.en },
      ]),
    );
    return { entries, fromFile: false };
  }

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(categoriesFilePath, 'utf8'));
  } catch (error) {
    fail(`Invalid categories.json: ${error.message}`);
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    fail('categories.json must be an object keyed by category key.');
  }

  const entries = new Map();
  const seenLabels = new Map();

  for (const [key, value] of Object.entries(raw)) {
    if (!SLUG_PATTERN.test(key)) {
      fail(`Invalid category key "${key}" in categories.json (use kebab-case).`);
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      fail(`Category "${key}" in categories.json must have bg/en labels.`);
    }
    const bg = typeof value.bg === 'string' ? value.bg.trim() : '';
    const en = typeof value.en === 'string' ? value.en.trim() : '';
    if (!bg || !en) {
      fail(`Category "${key}" in categories.json is missing a bg or en label.`);
    }
    for (const identifier of [key, bg, en]) {
      const existing = seenLabels.get(identifier);
      if (existing) {
        fail(
          `Category identifier "${identifier}" is ambiguous between "${existing}" and "${key}" in categories.json.`,
        );
      }
      seenLabels.set(identifier, key);
    }
    entries.set(key, { key, bg, en });
  }

  return { entries, fromFile: true };
}

function createCategoryResolver({ entries, fromFile }) {
  const lookup = new Map();
  for (const entry of entries.values()) {
    lookup.set(entry.key, entry);
    lookup.set(entry.bg, entry);
    lookup.set(entry.en, entry);
  }

  return (value, label) => {
    const raw = String(value ?? '').trim();
    const entry = lookup.get(raw);
    if (entry) {
      return entry;
    }
    fail(
      `${label} has unknown category "${raw}".${
        fromFile
          ? ' Add it to categories.json.'
          : ' Add a categories.json file (or use a known category).'
      }`,
    );
  };
}

function copyPostImages(postDir, destDir) {
  const files = fs.readdirSync(postDir, { withFileTypes: true }).filter((entry) => entry.isFile());

  for (const file of files) {
    if (!(path.extname(file.name).toLowerCase() in COVER_MIME_TYPES)) {
      continue;
    }

    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(path.join(postDir, file.name), path.join(destDir, file.name));
  }
}

function collectPostDirs(dir) {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));
  const result = [];

  for (const entry of entries) {
    const subDir = path.join(dir, entry.name);
    const hasBg = fs.existsSync(path.join(subDir, 'index.md'));
    const hasEn = fs.existsSync(path.join(subDir, 'index.en.md'));

    if (hasBg || hasEn) {
      if (!hasBg) {
        fail(`Post folder "${subDir}" has index.en.md but is missing the required index.md.`);
      }
      result.push({ folder: entry.name, postDir: subDir });
    } else {
      result.push(...collectPostDirs(subDir));
    }
  }

  return result;
}

function readPostFile({ folder, postDir, year, month, locale, resolveCategory }) {
  const fileName = locale === 'bg' ? 'index.md' : 'index.en.md';
  const filePath = path.join(postDir, fileName);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const label = `Post "${folder}/${fileName}"`;
  const { data: frontmatter, content: markdown } = matter(fs.readFileSync(filePath, 'utf-8'));

  if (frontmatter.draft) {
    return null;
  }
  if (!frontmatter.title) fail(`${label} is missing required "title" frontmatter.`);
  if (!frontmatter.description) fail(`${label} is missing required "description" frontmatter.`);
  if (!frontmatter.date) fail(`${label} is missing required "date" frontmatter.`);
  if (!frontmatter.category) fail(`${label} is missing required "category" frontmatter.`);

  const date = parseFrontmatterDate(frontmatter.date, 'date', label);
  const category = resolveCategory(frontmatter.category, label);
  const slug = frontmatter.slug ? String(frontmatter.slug).trim() : folder;
  if (!SLUG_PATTERN.test(slug)) {
    fail(`${label} has invalid slug "${slug}" (use kebab-case).`);
  }

  const cover = frontmatter.cover ? String(frontmatter.cover) : undefined;
  if (cover && !fs.existsSync(path.join(postDir, cover))) {
    fail(`${label} references cover "${cover}" which does not exist.`);
  }

  const updated = frontmatter.updated
    ? parseFrontmatterDate(frontmatter.updated, 'updated', label)
    : undefined;

  return {
    slug,
    title: String(frontmatter.title),
    description: String(frontmatter.description),
    date,
    updated,
    category,
    author: frontmatter.author ? String(frontmatter.author) : DEFAULT_AUTHOR[locale],
    authorDefaulted: !frontmatter.author,
    cover,
    markdown,
    path: buildPostPath(year, month, slug),
  };
}

function collectRecords(categories) {
  if (!fs.existsSync(contentDir)) {
    console.warn(
      `[build-blog-content] Content dir not found at ${contentDir} - emitting an empty blog (set BLOG_CONTENT_PATH to override).`,
    );
    return [];
  }

  const resolveCategory = createCategoryResolver(categories);
  const postDirs = collectPostDirs(contentDir);
  const seenFolders = new Set();
  const records = [];

  for (const { folder, postDir } of postDirs) {
    if (!SLUG_PATTERN.test(folder)) {
      fail(
        `Invalid slug "${folder}" - post folder names must be kebab-case (e.g. "my-first-post").`,
      );
    }
    if (seenFolders.has(folder)) {
      fail(`Duplicate post folder "${folder}" (found at ${postDir}).`);
    }
    seenFolders.add(folder);

    const bgFile = fs.readFileSync(path.join(postDir, 'index.md'), 'utf-8');
    const bgFrontmatter = matter(bgFile).data;
    const periodDate = bgFrontmatter.date ? new Date(bgFrontmatter.date) : new Date();
    const { year, month } = resolvePostPeriod(postDir, periodDate);

    const bg = readPostFile({
      folder,
      postDir,
      year,
      month,
      locale: 'bg',
      resolveCategory,
    });
    const en = readPostFile({
      folder,
      postDir,
      year,
      month,
      locale: 'en',
      resolveCategory,
    });

    if (!bg && !en) {
      continue;
    }

    const imageBasePath = `/blog/${year}/${month}/${folder}`;
    copyPostImages(postDir, path.join(publicBlogDir, year, month, folder));

    const coverFilename = en?.cover ?? bg?.cover;
    const cover = coverFilename ? `${imageBasePath}/${coverFilename}` : undefined;

    records.push({
      folder,
      postDir,
      year,
      month,
      imageBasePath,
      cover,
      bg: bg ? { ...bg, year, month, cover } : null,
      en: en ? { ...en, year, month, cover } : null,
    });
  }

  return records;
}

function createPostRenderer({ locale, imageBasePath, record, postsByFolderPath }) {
  const renderer = new Renderer();
  const defaultImage = renderer.image.bind(renderer);
  const defaultLink = renderer.link.bind(renderer);

  renderer.image = (token) => {
    if (/^([a-z]+:)?\/\//i.test(token.href) || token.href.startsWith('/')) {
      return defaultImage(token);
    }
    return defaultImage({ ...token, href: `${imageBasePath}/${token.href}` });
  };

  renderer.link = (token) => {
    const href = rewriteHref(token.href, locale, record, postsByFolderPath);
    return defaultLink(href === token.href ? token : { ...token, href });
  };

  return renderer;
}

function rewriteHref(href, locale, record, postsByFolderPath) {
  if (!href || href.startsWith('#') || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) {
    return href;
  }
  if (!href.startsWith('/')) {
    return href;
  }

  const suffixIndex = href.search(/[?#]/);
  const pathname = suffixIndex === -1 ? href : href.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? '' : href.slice(suffixIndex);
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (normalized === '/blog' || normalized.startsWith('/blog/')) {
    return rewritePostHref(href, normalized, suffix, locale, record, postsByFolderPath);
  }

  if (locale !== 'en') {
    return href;
  }
  if (normalized === '/en' || normalized.startsWith('/en/')) {
    return href;
  }
  if (ASSET_PATH_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return href;
  }
  if (pathname === '/') {
    return `/en/${suffix}`;
  }
  return `/en${pathname}${suffix}`;
}

function rewritePostHref(href, normalized, suffix, locale, record, postsByFolderPath) {
  const target = postsByFolderPath.get(normalized);
  if (!target) {
    fail(
      `Post "${record.folder}/${record.locale}" links to unknown post "${href}" - target does not exist or is not published.`,
    );
  }
  if (locale === 'bg') {
    if (!target.bg) {
      fail(
        `Post "${record.folder}/index.md" links to "${href}" which has no published Bulgarian version.`,
      );
    }
    return `${target.bg.path}${suffix}`;
  }
  if (target.en) {
    return `/en${target.en.path}${suffix}`;
  }
  if (target.bg) {
    return `${target.bg.path}${suffix}`;
  }
  fail(`Post "${record.folder}/index.en.md" links to "${href}" with no published version.`);
}

function renderPostMarkdown(markdown, { locale, imageBasePath, folder, postsByFolderPath }) {
  return marked.parse(markdown, {
    renderer: createPostRenderer({
      locale,
      imageBasePath,
      record: { folder, locale },
      postsByFolderPath,
    }),
  });
}

function createBgPost(record, postsByFolderPath) {
  const { bg, en, year, month, folder, cover, imageBasePath } = record;
  const contentHtml = renderPostMarkdown(bg.markdown, {
    locale: 'bg',
    imageBasePath,
    folder,
    postsByFolderPath,
  });

  return {
    slug: bg.slug,
    year,
    month,
    path: bg.path,
    title: bg.title,
    description: bg.description,
    date: bg.date.toISOString(),
    updated: bg.updated?.toISOString(),
    categoryKey: bg.category.key,
    categoryLabel: bg.category.bg,
    categorySlug: bg.category.bg,
    author: bg.author,
    cover,
    lang: 'bg',
    alternates: {
      bg: bg.path,
      ...(en ? { en: en.path } : {}),
    },
    folder,
    contentHtml,
  };
}

function createEnPost(record, postsByFolderPath) {
  const { bg, en, year, month, folder, cover, imageBasePath } = record;
  const contentHtml = renderPostMarkdown(en.markdown, {
    locale: 'en',
    imageBasePath,
    folder,
    postsByFolderPath,
  });

  return {
    slug: en.slug,
    year,
    month,
    path: en.path,
    title: en.title,
    description: en.description,
    date: en.date.toISOString(),
    updated: en.updated?.toISOString(),
    categoryKey: en.category.key,
    categoryLabel: en.category.en,
    categorySlug: en.category.key,
    author: en.author,
    cover,
    lang: 'en',
    alternates: {
      ...(bg ? { bg: bg.path } : {}),
      en: en.path,
    },
    folder,
    contentHtml,
  };
}

function createEnFallbackPost(bgPost, record) {
  const { bg } = record;
  const { contentHtml, ...summary } = bgPost;

  return {
    ...summary,
    categoryLabel: bg.category.en,
    categorySlug: bg.category.key,
    author: bg.authorDefaulted ? DEFAULT_AUTHOR.en : bg.author,
    alternates: { bg: bg.path },
    contentHtml,
  };
}

function createSummaries(records) {
  const postsByFolderPath = new Map(
    records.map((record) => [`/blog/${record.year}/${record.month}/${record.folder}`, record]),
  );
  const bgPosts = [];
  const enPosts = [];

  for (const record of records) {
    const bgPost = record.bg ? createBgPost(record, postsByFolderPath) : null;
    if (bgPost) {
      bgPosts.push(bgPost);
    }

    if (record.en) {
      enPosts.push(createEnPost(record, postsByFolderPath));
      continue;
    }
    if (bgPost) {
      // English fallback entry: BG article shown in the EN blog, canonicalized to BG.
      enPosts.push(createEnFallbackPost(bgPost, record));
    }
  }

  const sortByDateDesc = (a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime() || a.slug.localeCompare(b.slug);
  bgPosts.sort(sortByDateDesc);
  enPosts.sort(sortByDateDesc);

  assertUniqueSlugs(bgPosts, 'bg');
  assertUniqueSlugs(enPosts, 'en');

  return { bgPosts, enPosts, postsByFolderPath };
}

function assertUniqueSlugs(posts, locale) {
  const seenSlugs = new Map();
  const seenPaths = new Map();
  const localeLabel = locale.toUpperCase();

  for (const post of posts) {
    const existingSlug = seenSlugs.get(post.slug);
    if (existingSlug) {
      fail(
        `Duplicate ${localeLabel} slug "${post.slug}" in "${existingSlug}" and "${post.folder}".`,
      );
    }
    seenSlugs.set(post.slug, post.folder);

    const pathKey = `${post.year}/${post.month}/${post.slug}`;
    const existingPath = seenPaths.get(pathKey);
    if (existingPath) {
      fail(`Duplicate ${localeLabel} post path for "${post.folder}" and "${existingPath}".`);
    }
    seenPaths.set(pathKey, post.folder);
  }
}

function ensurePostsDir(locale) {
  const dir = path.join(postsOutDir, locale);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function writePostsJson(postsByLocale, categories) {
  fs.mkdirSync(assetsOutDir, { recursive: true });
  fs.mkdirSync(postsOutDir, { recursive: true });

  // Remove legacy single-language generated files if still present.
  for (const legacy of ['posts-index.json', 'posts-fulltext.json']) {
    fs.rmSync(path.join(assetsOutDir, legacy), { force: true });
  }
  for (const entry of fs.readdirSync(postsOutDir, { withFileTypes: true })) {
    if (entry.isFile()) {
      fs.rmSync(path.join(postsOutDir, entry.name), { force: true });
    }
  }

  for (const locale of LOCALES) {
    const posts = postsByLocale[locale];
    const localeDir = ensurePostsDir(locale);
    const index = posts.map(({ contentHtml, ...summary }) => summary);
    fs.writeFileSync(
      path.join(assetsOutDir, `posts-index.${locale}.json`),
      JSON.stringify(index, null, 2),
    );
    fs.writeFileSync(
      path.join(assetsOutDir, `posts-fulltext.${locale}.json`),
      JSON.stringify(createFullText(posts)),
    );

    const currentSlugs = new Set(posts.map((post) => post.slug));
    for (const file of fs.readdirSync(localeDir)) {
      if (!file.endsWith('.json')) continue;
      const slug = file.replace(/\.json$/, '');
      if (!currentSlugs.has(slug)) {
        fs.unlinkSync(path.join(localeDir, file));
      }
    }

    for (const post of posts) {
      fs.writeFileSync(path.join(localeDir, `${post.slug}.json`), JSON.stringify(post, null, 2));
    }

    if (posts.length === 0) {
      fs.writeFileSync(path.join(localeDir, '.empty.json'), '{}');
    } else {
      fs.rmSync(path.join(localeDir, '.empty.json'), { force: true });
    }
  }

  const generatedCategories = {};
  for (const [key, entry] of categories.entries) {
    generatedCategories[key] = {
      bg: { label: entry.bg, slug: entry.bg },
      en: { label: entry.en, slug: key },
    };
  }
  fs.writeFileSync(
    path.join(assetsOutDir, 'categories.json'),
    JSON.stringify(generatedCategories, null, 2),
  );
}

function createFullText(posts) {
  const stripHtml = (html) => html.replace(/<[^>]*>/g, ' ');
  return Object.fromEntries(
    posts.map((post) => [post.slug, stripHtml(post.contentHtml).toLowerCase()]),
  );
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pageUrl(locale, appPath) {
  const clean = appPath.startsWith('/') ? appPath : `/${appPath}`;
  if (locale === 'bg') {
    return `${SITE_URL}${clean}`;
  }
  return `${SITE_URL}/en${clean === '/' ? '/' : clean}`;
}

function sitemapLoc(url) {
  return url.replace(/\/$/, '') || SITE_URL;
}

function collectCategories(posts) {
  const categories = new Map();
  for (const post of posts) {
    if (!categories.has(post.categoryKey)) {
      categories.set(post.categoryKey, {
        key: post.categoryKey,
        label: post.categoryLabel,
        slug: post.categorySlug,
      });
    }
  }
  return categories;
}

function categoryPath(category) {
  return `/blog/category/${category.slug}`;
}

function getTranslatedEnglishPosts(enPosts) {
  return enPosts.filter((post) => post.lang === 'en');
}

function buildAlternateLinks(alternates) {
  if (!alternates) {
    return [];
  }
  const links = [];
  if (alternates.bg !== undefined) {
    links.push({ hreflang: 'bg-BG', href: pageUrl('bg', alternates.bg) });
  }
  if (alternates.en !== undefined) {
    links.push({ hreflang: 'en', href: pageUrl('en', alternates.en) });
  }
  const defaultLocale =
    alternates.bg !== undefined ? 'bg' : alternates.en !== undefined ? 'en' : null;
  if (defaultLocale) {
    links.push({
      hreflang: 'x-default',
      href: pageUrl(defaultLocale, alternates[defaultLocale]),
    });
  }
  return links;
}

function writeSitemap(bgPosts, enPosts) {
  const urls = [];
  const addUrl = (locale, appPath, lastmod, alternates) => {
    urls.push({
      loc: sitemapLoc(pageUrl(locale, appPath)),
      lastmod,
      alternates: buildAlternateLinks(alternates),
    });
  };

  const staticPaths = STATIC_ROUTES.map((route) => (route === '' ? '/' : `/${route}`));
  for (const appPath of staticPaths) {
    addUrl('bg', appPath, undefined, { bg: appPath, en: appPath });
  }
  addUrl('bg', '/blog', bgPosts[0]?.date, { bg: '/blog', en: '/blog' });

  const bgCategories = collectCategories(bgPosts);
  const enCategories = collectCategories(enPosts);

  for (const category of bgCategories.values()) {
    const bgPath = categoryPath(category);
    const enCategory = enCategories.get(category.key);
    const alternates = enCategory ? { bg: bgPath, en: categoryPath(enCategory) } : { bg: bgPath };
    addUrl('bg', bgPath, bgPosts[0]?.date, alternates);
  }

  for (const post of bgPosts) {
    const alternates = post.alternates.en
      ? { bg: post.path, en: post.alternates.en }
      : { bg: post.path };
    addUrl('bg', post.path, post.updated || post.date, alternates);
  }

  for (const appPath of staticPaths) {
    addUrl('en', appPath, undefined, { bg: appPath, en: appPath });
  }
  addUrl('en', '/blog', enPosts[0]?.date, { bg: '/blog', en: '/blog' });

  for (const category of enCategories.values()) {
    const enPath = categoryPath(category);
    const bgCategory = bgCategories.get(category.key);
    const alternates = bgCategory ? { bg: categoryPath(bgCategory), en: enPath } : { en: enPath };
    addUrl('en', enPath, enPosts[0]?.date, alternates);
  }

  for (const post of getTranslatedEnglishPosts(enPosts)) {
    const alternates = post.alternates.bg
      ? { bg: post.alternates.bg, en: post.path }
      : { en: post.path };
    addUrl('en', post.path, post.updated || post.date, alternates);
  }

  const body = urls
    .map((url) => {
      const alternateLines = url.alternates
        .map(
          (alternate) =>
            `\n    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(alternate.href)}"/>`,
        )
        .join('');
      return `  <url>\n    <loc>${escapeXml(url.loc)}</loc>${
        url.lastmod ? `\n    <lastmod>${url.lastmod.slice(0, 10)}</lastmod>` : ''
      }${alternateLines}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml);
}

function coverEnclosure(post) {
  if (!post.cover) {
    return '';
  }

  const coverPath = path.join(publicDir, post.cover);
  const mimeType = COVER_MIME_TYPES[path.extname(coverPath).toLowerCase()];
  if (!mimeType || !fs.existsSync(coverPath)) {
    return '';
  }

  const url = `${SITE_URL}${post.cover}`;
  const length = fs.statSync(coverPath).size;
  return `\n      <enclosure url="${escapeXml(url)}" length="${length}" type="${mimeType}" />
      <media:content url="${escapeXml(url)}" medium="image" type="${mimeType}" />`;
}

function buildRss(posts, locale, { channelTitle, channelLink, channelDescription, language }) {
  const items = posts
    .map(
      (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${pageUrl(locale, p.path)}</link>
      <guid>${pageUrl(locale, p.path)}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <category>${escapeXml(p.categoryLabel)}</category>
      <description>${escapeXml(p.description)}</description>${coverEnclosure(p)}
    </item>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(channelTitle)}</title>
    <link>${channelLink}</link>
    <description>${escapeXml(channelDescription)}</description>
    <language>${language}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

function writeRss(bgPosts, enPosts) {
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(
    path.join(publicDir, 'rss.xml'),
    buildRss(bgPosts, 'bg', {
      channelTitle: `Блог | ${CHURCH_INFO.bg.shortName}`,
      channelLink: `${SITE_URL}/blog`,
      channelDescription: 'Последни новини и статии',
      language: 'bg-bg',
    }),
  );

  fs.mkdirSync(enStaticOutDir, { recursive: true });
  fs.writeFileSync(
    path.join(enStaticOutDir, 'rss.xml'),
    buildRss(getTranslatedEnglishPosts(enPosts), 'en', {
      channelTitle: `Blog | ${CHURCH_INFO.en.shortName}`,
      channelLink: `${SITE_URL}/en/blog`,
      channelDescription: 'Latest news and articles',
      language: 'en-us',
    }),
  );
}

function writeRobotsTxt() {
  const aiCrawlers = [
    'GPTBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-Web',
    'anthropic-ai',
    'CCBot',
    'Google-Extended',
    'PerplexityBot',
  ];

  const content = [
    'User-agent: *',
    'Allow: /',
    '',
    ...aiCrawlers.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', '']),
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');

  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), content);
}

function buildBgLlmsTxt(bgPosts) {
  const categories = [...collectCategories(bgPosts).values()];
  const postLines = bgPosts.map(
    (post) => `- [${post.title}](${pageUrl('bg', post.path)}): ${post.description}`,
  );

  return `# ${CHURCH_INFO.bg.name}

> ${CHURCH_INFO.bg.description}
> Съдържа информация за богослуженията, основните вярвания, съботно училище, видео архив
> с проповеди, църковна песнарка и блог с новини от живота на общността.

## Основни раздели

- [Начало](${SITE_URL}/): Информация за богослуженията, живо излъчване и контакти.
- [Вярвания](${SITE_URL}/beliefs): Основните вярвания на Адвентната църква по теми - Бог, човечеството, спасение, църквата, християнски живот, възстановяване.
- [Съботно училище](${SITE_URL}/sabbath-school): Тримесечни уроци за съботно училище.
- [Видео архив](${SITE_URL}/video-archive): Записи от проповеди и богослужения.
- [Песнарка](${SITE_URL}/songbook): Църковна песнарка с текстове и аудио.
- [Блог](${SITE_URL}/blog): Новини, статии и свидетелства от живота на църковната общност.${
    categories.length
      ? `\n\n## Категории в блога\n\n${categories
          .map((category) => `- [${category.label}](${pageUrl('bg', categoryPath(category))})`)
          .join('\n')}`
      : ''
  }

## Блог публикации

${postLines.length ? postLines.join('\n') : '(все още няма публикувани статии)'}

## Допълнителни ресурси

- [XML карта на сайта](${SITE_URL}/sitemap.xml)
- [RSS фийд на блога](${SITE_URL}/rss.xml)
- [English version](${SITE_URL}/en/llms.txt)
`;
}

function buildEnLlmsTxt(enPosts) {
  const categories = [...collectCategories(enPosts).values()];
  const postLines = getTranslatedEnglishPosts(enPosts).map(
    (post) => `- [${post.title}](${pageUrl('en', post.path)}): ${post.description}`,
  );

  return `# ${CHURCH_INFO.en.name}

> ${CHURCH_INFO.en.description}
> Contains information about services, core beliefs, Sabbath School, a video archive
> of sermons, the church songbook and a blog with news from the community.
> Languages: [English](${SITE_URL}/en/llms.txt) · [Български](${SITE_URL}/llms.txt)

## Main sections

- [Home](${SITE_URL}/en/): Service times, live stream and contacts.
- [Beliefs](${SITE_URL}/en/beliefs): Core Seventh-day Adventist beliefs by topic - God, humanity, salvation, the church, Christian living, restoration.
- [Sabbath School](${SITE_URL}/en/sabbath-school): Quarterly Sabbath School lessons.
- [Video archive](${SITE_URL}/en/video-archive): Recordings of sermons and services.
- [Songbook](${SITE_URL}/en/songbook): Church songbook with lyrics and audio.
- [Blog](${SITE_URL}/en/blog): News, articles and testimonies from church community life.${
    categories.length
      ? `\n\n## Blog categories\n\n${categories
          .map((category) => `- [${category.label}](${pageUrl('en', categoryPath(category))})`)
          .join('\n')}`
      : ''
  }

## Blog posts

${postLines.length ? postLines.join('\n') : '(no translated articles yet)'}

## Additional resources

- [XML sitemap](${SITE_URL}/sitemap.xml)
- [Blog RSS feed](${SITE_URL}/en/rss.xml)
- [Български version](${SITE_URL}/llms.txt)
`;
}

function writeLlmsTxt(bgPosts, enPosts) {
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), buildBgLlmsTxt(bgPosts));

  fs.mkdirSync(enStaticOutDir, { recursive: true });
  fs.writeFileSync(path.join(enStaticOutDir, 'llms.txt'), buildEnLlmsTxt(enPosts));
}

function main() {
  const categories = loadCategories();
  const records = collectRecords(categories);
  const { bgPosts, enPosts } = createSummaries(records);

  const missingEn = records.filter((record) => record.bg && !record.en);
  if (missingEn.length) {
    console.warn(
      `[build-blog-content] Posts without an English translation (EN fallback used): ${missingEn
        .map((record) => record.folder)
        .join(', ')}`,
    );
  }

  const postsByLocale = { bg: bgPosts, en: enPosts };
  writePostsJson(postsByLocale, categories);
  writeSitemap(bgPosts, enPosts);
  writeRss(bgPosts, enPosts);
  writeRobotsTxt();
  writeLlmsTxt(bgPosts, enPosts);

  console.log(
    `[build-blog-content] Wrote ${bgPosts.length} BG post(s) and ${enPosts.length} EN entry(ies) (${getTranslatedEnglishPosts(enPosts).length} translated).`,
  );
}

main();
