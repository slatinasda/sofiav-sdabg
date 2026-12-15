import { Component, LOCALE_ID, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import type { BlogPostSummary } from '../interfaces/blog-post.interface';
import { resolveAppLocale } from '../../i18n/locale';
import type { AppLocale } from '../../i18n/locale';
import { BulgarianOnlyBadgeComponent } from '../../shared/components/bulgarian-only-badge/bulgarian-only-badge.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, BulgarianOnlyBadgeComponent],
  selector: 'app-blog-post-card',
  templateUrl: './blog-post-card.component.html',
  styleUrls: ['./blog-post-card.component.scss'],
})
export class BlogPostCardComponent {
  readonly post = input.required<BlogPostSummary>();
  readonly size = input<'featured' | 'compact'>('compact');
  readonly showReadMore = input(true);

  private readonly locale: AppLocale = resolveAppLocale(inject(LOCALE_ID));

  readonly isFallback = computed(() => this.post().lang !== this.locale);
}
