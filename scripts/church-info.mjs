import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const churchInfoPath = path.resolve(__dirname, '../src/app/shared/church-info.json');

export const CHURCH_INFO_BY_LOCALE = JSON.parse(fs.readFileSync(churchInfoPath, 'utf8'));

export function getChurchInfo(locale = 'bg') {
  return CHURCH_INFO_BY_LOCALE[locale] ?? CHURCH_INFO_BY_LOCALE.bg;
}
