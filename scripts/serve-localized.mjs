#!/usr/bin/env node

/**
 * Serves the localized production output with the same fallback behaviour as
 * the nginx configuration: prerendered pages are served as files, client-rendered
 * and unknown routes fall back to the shell for their locale (BG at /, EN at /en/).
 *
 * With --watch, rebuilds both locales via `ng build --watch --configuration production`
 * and live-reloads open pages when the build output changes.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import {
  BG_CSR_SHELL_PATH,
  EN_CSR_SHELL_PATH,
  MEDIA_BASE_URL,
  MEDIA_FILES_PATH,
  SITE_URL,
  YOUTUBE_FEED_PATH,
} from './lib/site-config.mjs';
import {
  resolveFallbackFile,
  resolveStaticFile,
  sendFile,
  sendText,
} from './lib/static-server.mjs';

const distRoot = path.resolve('dist/sofiav-sdabg/browser');
const watch = process.argv.includes('--watch');
const host = process.env.HOST || '0.0.0.0';
const port = parsePort(process.env.PORT);

const LIVE_RELOAD_PATH = '/__live_reload';
const LIVE_RELOAD_SCRIPT =
  '<script>(() => { const source = new EventSource("/__live_reload"); source.onmessage = () => location.reload(); })();</script>';
const WATCH_SCAN_INTERVAL_MS = 400;
const BUILD_START_TIMEOUT_MS = 180000;
const UPSTREAM_TIMEOUT_MS = 30000;

const reloadHub = createReloadHub();
let buildProcess;
let scanTimer;
let server;
let shuttingDown = false;

function parsePort(value) {
  const parsed = Number(value || 4200);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
    console.error(`[serve-localized] Invalid PORT: ${value}`);
    process.exit(1);
  }
  return parsed;
}

function createReloadHub() {
  const clients = new Set();

  return {
    connect(req, res) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      clients.add(res);
      req.on('close', () => clients.delete(res));
    },
    broadcast() {
      for (const res of clients) {
        try {
          res.write('data: reload\n\n');
        } catch {
          clients.delete(res);
        }
      }
    },
    close() {
      for (const res of clients) {
        res.end();
      }
      clients.clear();
    },
  };
}

function getFingerprint(dir) {
  if (!fs.existsSync(dir)) {
    return '';
  }

  const entries = [];
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    let children;
    try {
      children = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of children) {
      const entryPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(entryPath);
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }

      try {
        const stat = fs.statSync(entryPath);
        entries.push(`${entryPath}:${stat.mtimeMs}:${stat.size}`);
      } catch {
        // The file disappeared while the build was replacing output; scan again next tick.
      }
    }
  }
  return entries.sort().join('|');
}

function startWatching() {
  let lastFingerprint = getFingerprint(distRoot);
  return setInterval(() => {
    const fingerprint = getFingerprint(distRoot);
    if (!fingerprint || fingerprint === lastFingerprint) {
      return;
    }
    lastFingerprint = fingerprint;
    reloadHub.broadcast();
  }, WATCH_SCAN_INTERVAL_MS);
}

function proxyUpstream(req, res, upstreamPath) {
  const upstreamUrl = new URL(upstreamPath, SITE_URL);
  const client = upstreamUrl.protocol === 'http:' ? http : https;
  const handleError = () => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    sendText(res, 502, 'Bad gateway');
  };

  const proxy = client.request(
    upstreamUrl,
    {
      method: req.method,
      headers: { ...req.headers, host: upstreamUrl.host },
    },
    (upstream) => {
      upstream.on('error', handleError);
      res.writeHead(upstream.statusCode ?? 502, upstream.headers);
      upstream.pipe(res);
    },
  );
  proxy.setTimeout(UPSTREAM_TIMEOUT_MS, () => proxy.destroy(new Error('Upstream timed out')));
  proxy.on('error', handleError);
  req.on('aborted', () => proxy.destroy());
  req.pipe(proxy);
}

function redirectMedia(res, url) {
  if (!MEDIA_BASE_URL) {
    sendText(res, 404, 'Media base URL is not configured');
    return;
  }

  res.writeHead(302, { Location: `${MEDIA_BASE_URL}${url.pathname}${url.search}` });
  res.end();
}

function injectLiveReload(html) {
  return html.replace('</body>', `${LIVE_RELOAD_SCRIPT}</body>`);
}

function sendBuildFile(res, file) {
  sendFile(res, file, { transformHtml: watch ? injectLiveReload : undefined });
}

function handleRequest(req, res) {
  let url;
  let pathname;
  try {
    url = new URL(req.url ?? '/', 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendText(res, 400, 'Malformed request URL');
    return;
  }

  if (pathname === LIVE_RELOAD_PATH) {
    reloadHub.connect(req, res);
    return;
  }

  if (pathname.startsWith(MEDIA_FILES_PATH)) {
    redirectMedia(res, url);
    return;
  }

  if (pathname === YOUTUBE_FEED_PATH) {
    proxyUpstream(req, res, `${url.pathname}${url.search}`);
    return;
  }

  const staticFile = resolveStaticFile(distRoot, pathname);
  if (staticFile) {
    sendBuildFile(res, staticFile);
    return;
  }

  const fallback = resolveFallbackFile(distRoot, pathname);
  if (!fs.existsSync(fallback)) {
    sendText(res, 503, 'Build output is not ready yet. Wait for the build to finish.');
    return;
  }
  sendBuildFile(res, fallback);
}

async function waitForFile(file, timeoutMs = BUILD_START_TIMEOUT_MS) {
  const started = Date.now();
  while (!fs.existsSync(file)) {
    if (Date.now() - started > timeoutMs) {
      throw new Error(`Timed out waiting for ${path.relative(process.cwd(), file)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

async function waitForBuildOutput() {
  await Promise.all([
    waitForFile(path.join(distRoot, 'index.html')),
    waitForFile(path.join(distRoot, 'en/index.html')),
    waitForFile(path.join(distRoot, BG_CSR_SHELL_PATH)),
    waitForFile(path.join(distRoot, EN_CSR_SHELL_PATH)),
  ]);
}

function startWatchBuild() {
  fs.rmSync(distRoot, { recursive: true, force: true });
  buildProcess = spawn(
    process.execPath,
    [
      path.resolve('node_modules/@angular/cli/bin/ng.js'),
      'build',
      '--configuration',
      'production',
      '--define',
      `__SITE_URL__=${JSON.stringify(SITE_URL)}`,
      '--watch',
    ],
    { stdio: 'inherit' },
  );
  buildProcess.on('error', (error) => {
    console.error(`[serve-localized] Failed to start Angular build: ${error.message}`);
    process.exit(1);
  });
  buildProcess.on('exit', (code) => {
    if (code) {
      process.exitCode = code;
    }
    shutdown();
  });
}

function shutdown() {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  clearInterval(scanTimer);
  reloadHub.close();
  if (buildProcess && !buildProcess.killed) {
    buildProcess.kill('SIGINT');
  }
  if (!server) {
    process.exit();
    return;
  }
  server.close(() => process.exit());
  setTimeout(() => process.exit(), 1000).unref();
}

async function main() {
  if (!watch && !fs.existsSync(path.join(distRoot, 'index.html'))) {
    console.error('[serve-localized] Missing dist build. Run `npm run build` first.');
    process.exit(1);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  if (watch) {
    startWatchBuild();
    await waitForBuildOutput();
  }

  server = http.createServer(handleRequest);
  server.listen(port, host, () => {
    console.log(`[serve-localized] BG: http://localhost:${port}/`);
    console.log(`[serve-localized] EN: http://localhost:${port}/en/`);
    if (watch) {
      scanTimer = startWatching();
    }
  });
}

await main();
