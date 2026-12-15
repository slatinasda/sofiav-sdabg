import fs from 'node:fs';

const siteConfigPath = new URL('../../src/site.config.json', import.meta.url);
const siteConfig = JSON.parse(fs.readFileSync(siteConfigPath, 'utf8'));

if (typeof siteConfig.siteUrl !== 'string' || !siteConfig.siteUrl.trim()) {
  throw new Error('src/site.config.json must define a non-empty "siteUrl".');
}

function normalizeBaseUrl(value, label) {
  const normalized = value.trim().replace(/\/+$/, '');
  if (!normalized) {
    throw new Error(`${label} must be a non-empty URL.`);
  }

  try {
    new URL(normalized);
  } catch {
    throw new Error(`${label} must be an absolute URL: ${normalized}`);
  }

  return normalized;
}

export const SITE_URL = normalizeBaseUrl(process.env.SITE_URL || siteConfig.siteUrl, 'siteUrl');
export const SITE_HOST = new URL(SITE_URL).host;
