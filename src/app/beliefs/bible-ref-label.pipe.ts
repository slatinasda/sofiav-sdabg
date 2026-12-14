import { LOCALE_ID, Pipe, inject } from '@angular/core';
import type { PipeTransform } from '@angular/core';
import { resolveAppLocale } from '../i18n/locale';
import { localizeBibleReference } from './bible-gateway';

@Pipe({
  standalone: true,
  name: 'bibleRefLabel',
})
export class BibleRefLabelPipe implements PipeTransform {
  private readonly locale = resolveAppLocale(inject(LOCALE_ID));

  transform(label: string, query: string): string {
    return localizeBibleReference(label, query, this.locale);
  }
}
