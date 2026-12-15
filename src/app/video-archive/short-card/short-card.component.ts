import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { VideoItem } from '../../shared/interfaces/video-item.interface';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';
import { BulgarianOnlyBadgeComponent } from '../../shared/components/bulgarian-only-badge/bulgarian-only-badge.component';

/** 9:16 YouTube Short tile with overlaid title; emits `play` on click. */
@Component({
  standalone: true,
  imports: [RelativeTimePipe, BulgarianOnlyBadgeComponent],
  selector: 'app-short-card',
  templateUrl: './short-card.component.html',
  styleUrls: ['./short-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShortCardComponent {
  readonly short = input.required<VideoItem>();
  readonly play = output<void>();
}
