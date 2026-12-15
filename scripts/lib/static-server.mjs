import fs from 'node:fs';
import path from 'node:path';
import { BG_CSR_SHELL_PATH, EN_CSR_SHELL_PATH } from './site-config.mjs';

export const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
});

function getStat(filePath) {
  try {
    return fs.statSync(filePath);
  } catch {
    return null;
  }
}

function isWithinRoot(root, candidate) {
  const relative = path.relative(root, candidate);
  return (
    relative === '' ||
    (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

/** Resolves a URL pathname to a static file or a directory index inside `root`. */
export function resolveStaticFile(root, pathname) {
  const rootDir = path.resolve(root);
  const candidate = path.resolve(rootDir, `.${pathname}`);
  if (!isWithinRoot(rootDir, candidate)) {
    return null;
  }

  const stat = getStat(candidate);
  if (!stat) {
    return null;
  }
  if (stat.isFile()) {
    return candidate;
  }
  if (!stat.isDirectory()) {
    return null;
  }

  const indexFile = path.join(candidate, 'index.html');
  return getStat(indexFile)?.isFile() ? indexFile : null;
}

/** Returns the localized CSR shell path for a request pathname. */
export function resolveFallbackFile(root, pathname) {
  return path.join(
    root,
    /^\/en(\/|$)/.test(pathname) ? EN_CSR_SHELL_PATH : BG_CSR_SHELL_PATH,
  );
}

export function sendText(res, statusCode, text) {
  res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

export function sendFile(res, file, { transformHtml } = {}) {
  const contentType = MIME_TYPES[path.extname(file)] ?? 'application/octet-stream';

  if (transformHtml && contentType.startsWith('text/html')) {
    let html;
    try {
      html = transformHtml(fs.readFileSync(file, 'utf8'));
    } catch {
      sendText(res, 500, 'Internal server error');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(html);
    return;
  }

  const stream = fs.createReadStream(file);
  stream.once('open', () => {
    res.writeHead(200, { 'Content-Type': contentType });
    stream.pipe(res);
  });
  stream.on('error', () => {
    if (res.headersSent) {
      res.end();
      return;
    }
    sendText(res, 404, 'Not found');
  });
}
