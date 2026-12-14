import moment from 'moment';
import 'moment/locale/bg';

import { AppLocale } from './locale';

/** Sets moment's global locale from the build locale ('en' is moment's built-in default). */
export function setMomentLocale(locale: AppLocale): void {
  moment.locale(locale);
}
