#!/usr/bin/env node

/**
 * Verifies that src/locale/messages.en.xlf is in sync with the extracted
 * Bulgarian source messages in src/locale/messages.xlf:
 * - no duplicate or stale IDs
 * - every source ID has a matching, non-empty English target
 * - source text matches the latest extracted source
 */

import fs from 'node:fs';
import path from 'node:path';

const sourcePath = path.resolve('src/locale/messages.xlf');
const translationPath = path.resolve('src/locale/messages.en.xlf');

function fail(message) {
  console.error(`[verify-i18n] ${message}`);
  process.exit(1);
}

function parseUnits(xml, { includeTargets }) {
  const units = new Map();
  const duplicates = [];
  const unitPattern = /<unit id="([^"]+)">([\s\S]*?)<\/unit>/g;
  let match;

  while ((match = unitPattern.exec(xml))) {
    const [, id, body] = match;
    const source = body.match(/<segment>\s*<source>([\s\S]*?)<\/source>/)?.[1] ?? null;
    const target = includeTargets
      ? (body.match(/<target>([\s\S]*?)<\/target>/)?.[1] ?? null)
      : null;

    if (units.has(id)) {
      duplicates.push(id);
    }
    units.set(id, { source, target });
  }

  return { units, duplicates };
}

function verifyHeader(xml, errors) {
  if (!/<xliff[^>]*\bsrcLang="bg"/.test(xml)) {
    errors.push('messages.en.xlf is missing srcLang="bg".');
  }
  if (!/<xliff[^>]*\btrgLang="en"/.test(xml)) {
    errors.push('messages.en.xlf is missing trgLang="en".');
  }
}

function verifyNoDuplicates(label, duplicates, errors) {
  for (const id of duplicates) {
    errors.push(`Duplicate ${label} ID: ${id}`);
  }
}

function verifyTranslations(sourceUnits, translationUnits, errors) {
  for (const [id, unit] of sourceUnits) {
    const translated = translationUnits.get(id);
    if (!translated) {
      errors.push(`Missing English translation for: ${id}`);
      continue;
    }
    if (!translated.source) {
      errors.push(`Missing source in messages.en.xlf for: ${id}`);
    } else if (translated.source !== unit.source) {
      errors.push(`Source text changed for ${id}; update messages.en.xlf.`);
    }
    if (!translated.target?.trim()) {
      errors.push(`Empty English target for: ${id}`);
    }
  }

  for (const id of translationUnits.keys()) {
    if (!sourceUnits.has(id)) {
      errors.push(`Stale translation ID not found in source extraction: ${id}`);
    }
  }
}

function main() {
  for (const file of [sourcePath, translationPath]) {
    if (!fs.existsSync(file)) {
      fail(`Missing ${path.relative(process.cwd(), file)}.`);
    }
  }

  const sourceXml = fs.readFileSync(sourcePath, 'utf8');
  const translationXml = fs.readFileSync(translationPath, 'utf8');
  const source = parseUnits(sourceXml, { includeTargets: false });
  const translation = parseUnits(translationXml, { includeTargets: true });
  const errors = [];

  verifyHeader(translationXml, errors);
  verifyNoDuplicates('source', source.duplicates, errors);
  verifyNoDuplicates('translation', translation.duplicates, errors);
  verifyTranslations(source.units, translation.units, errors);

  if (errors.length) {
    console.error('[verify-i18n] Failed:\n' + errors.map((error) => `  - ${error}`).join('\n'));
    process.exit(1);
  }

  console.log(
    `[verify-i18n] Verified ${source.units.size} source IDs against ${translation.units.size} English translations.`,
  );
}

main();
