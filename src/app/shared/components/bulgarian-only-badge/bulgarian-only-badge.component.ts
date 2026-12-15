import { ChangeDetectionStrategy, Component, LOCALE_ID, inject, input } from '@angular/core';

import { DEFAULT_LOCALE, resolveAppLocale } from '../../../i18n/locale';

/**
 * Marks Bulgarian-only content. Hidden in the Bulgarian build, where every page is Bulgarian and
 * the label would be noise.
 *
 * - `inline` (default): soft teal chip for use beside text, e.g. a page heading.
 * - `overlay`: light chip that stays legible on top of photos and thumbnails. Absolutely
 *   positioned in the top-left corner of its nearest positioned ancestor.
 */
@Component({
  selector: 'app-bulgarian-only-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bulgarian-only-badge.component.html',
  styleUrls: ['./bulgarian-only-badge.component.scss'],
  host: {
    '[attr.hidden]': 'isHidden ? "" : null',
    '[class.badge--overlay]': 'variant() === "overlay"',
  },
})
export class BulgarianOnlyBadgeComponent {
  readonly variant = input<'inline' | 'overlay'>('inline');

  protected readonly isHidden = resolveAppLocale(inject(LOCALE_ID)) === DEFAULT_LOCALE;
}
