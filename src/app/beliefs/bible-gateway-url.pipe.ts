import { LOCALE_ID, Pipe, inject } from '@angular/core';
import type { PipeTransform } from '@angular/core';
import { resolveAppLocale } from '../i18n/locale';
import { bibleGatewayUrl } from './bible-gateway';

@Pipe({
  standalone: true,
  name: 'bibleGatewayUrl',
})
export class BibleGatewayUrlPipe implements PipeTransform {
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  transform(query: string): string {
    return bibleGatewayUrl(query, this.locale);
  }
}
