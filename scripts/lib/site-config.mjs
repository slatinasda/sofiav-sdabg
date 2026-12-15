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

function validatePath(value, label) {
  if (typeof value !== 'string' || !value.startsWith('/')) {
    throw new Error(`${label} must be an absolute path.`);
  }

  return value;
}

export const SITE_URL = normalizeBaseUrl(process.env.SITE_URL || siteConfig.siteUrl, 'siteUrl');
export const SITE_HOST = new URL(SITE_URL).host;
export const MEDIA_FILES_PATH = validatePath(siteConfig.mediaFilesPath, 'mediaFilesPath');
export const YOUTUBE_FEED_PATH = validatePath(siteConfig.youtubeFeedPath, 'youtubeFeedPath');
export const SABBATH_SCHOOL_API_URL = normalizeBaseUrl(
  siteConfig.sabbathSchoolApiUrl,
  'sabbathSchoolApiUrl',
);
export const BG_CSR_SHELL_PATH = '/index.csr.html';
export const EN_CSR_SHELL_PATH = '/en/index.csr.html';

const configuredMediaBaseUrl = process.env.MEDIA_BASE_URL || siteConfig.mediaBaseUrl || '';
export const MEDIA_BASE_URL =
  typeof configuredMediaBaseUrl === 'string' && configuredMediaBaseUrl.trim()
    ? normalizeBaseUrl(configuredMediaBaseUrl, 'mediaBaseUrl')
    : '';
