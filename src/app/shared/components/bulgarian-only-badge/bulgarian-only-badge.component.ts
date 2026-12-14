import { ChangeDetectionStrategy, Component, LOCALE_ID, inject } from '@angular/core';

import { DEFAULT_LOCALE, resolveAppLocale } from '../../../i18n/locale';

/** Marks Bulgarian-only content when the app is rendered in another locale. */
@Component({
  selector: 'app-bulgarian-only-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bulgarian-only-badge.component.html',
  styleUrls: ['./bulgarian-only-badge.component.scss'],
  host: {
    '[attr.hidden]': 'isHidden ? "" : null',
  },
})
export class BulgarianOnlyBadgeComponent {
  protected readonly isHidden = resolveAppLocale(inject(LOCALE_ID)) !== DEFAULT_LOCALE;
}
