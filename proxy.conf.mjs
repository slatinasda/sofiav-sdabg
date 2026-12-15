import {
  MEDIA_BASE_URL,
  MEDIA_FILES_PATH,
  SITE_URL,
  YOUTUBE_FEED_PATH,
} from './scripts/lib/site-config.mjs';

const proxyConfig = {
  [YOUTUBE_FEED_PATH]: {
    target: SITE_URL,
    secure: true,
    changeOrigin: true,
  },
};

if (MEDIA_BASE_URL) {
  proxyConfig[MEDIA_FILES_PATH] = {
    target: MEDIA_BASE_URL,
    secure: true,
    changeOrigin: true,
  };
}

export default proxyConfig;
