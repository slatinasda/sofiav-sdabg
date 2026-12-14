#!/usr/bin/env node

/**
 * Verifies the localized build output and removes files Angular copies into
 * every locale subPath that should only live at the site root.
 */

import fs from 'node:fs';
import path from 'node:path';

const browserDir = path.resolve('dist/sofiav-sdabg/browser');
const bgIndex = path.join(browserDir, 'index.html');
const enIndex = path.join(browserDir, 'en/index.html');
const enCsrShell = path.join(browserDir, 'en/index.csr.html');

function fail(message) {
  console.error(`[postbuild-i18n] ${message}`);
  process.exit(1);
}

for (const file of [bgIndex, enIndex, enCsrShell]) {
  if (!fs.existsSync(file)) {
    fail(`Expected ${path.relative(process.cwd(), file)} to exist after the localized build.`);
  }
}

// Guard against nested locale output if public/ ever contains an en/ folder.
fs.rmSync(path.join(browserDir, 'en/en'), { recursive: true, force: true });

// These files are generated for the BG site at the root. Angular copies public/*
// into every locale subPath, so remove the stray /en/ duplicates.
for (const file of ['sitemap.xml', 'robots.txt', 'rss.xml', 'llms.txt']) {
  fs.rmSync(path.join(browserDir, 'en', file), { force: true });
}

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
