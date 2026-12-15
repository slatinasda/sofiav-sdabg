import siteConfig from '../site.config.json';

declare const __SITE_URL__: string | undefined;

const DEFAULT_SITE_URL = siteConfig.siteUrl.replace(/\/+$/, '');

function resolveSiteUrl(): string {
  if (typeof __SITE_URL__ !== 'string') {
    return DEFAULT_SITE_URL;
  }

  return __SITE_URL__.trim().replace(/\/+$/, '') || DEFAULT_SITE_URL;
}

export const environment = {
  production: true,
  siteUrl: resolveSiteUrl(),
};
