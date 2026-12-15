#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { SITE_URL } from './lib/site-config.mjs';

const ngBin = path.resolve('node_modules/@angular/cli/bin/ng.js');
const args = [
  ngBin,
  'build',
  '--configuration',
  'production',
  '--define',
  `__SITE_URL__=${JSON.stringify(SITE_URL)}`,
  ...process.argv.slice(2),
];

const result = spawnSync(process.execPath, args, { stdio: 'inherit' });

if (result.error) {
  console.error(`[build-app] Failed to start Angular CLI: ${result.error.message}`);
  process.exitCode = 1;
} else if (result.signal) {
  process.kill(process.pid, result.signal);
} else {
  process.exitCode = result.status ?? 1;
}
