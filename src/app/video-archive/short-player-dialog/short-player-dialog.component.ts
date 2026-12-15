import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { VideoItem } from '../../shared/interfaces/video-item.interface';

const EMBED_URL = 'https://www.youtube-nocookie.com/embed/';
const EMBED_PARAMS = '?autoplay=1&rel=0&playsinline=1';

/**
 * Modal Shorts player with previous/next controls.
 * `index` is the open position in `shorts`; -1 closes it (Esc, backdrop, or close button).
 */
@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'app-short-player-dialog',
  templateUrl: './short-player-dialog.component.html',
  styleUrls: ['./short-player-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShortPlayerDialogComponent {
  readonly shorts = input.required<VideoItem[]>();
  readonly index = model(-1);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly current = computed<VideoItem | null>(
    () => this.shorts()[this.index()] ?? null,
  );
  protected readonly embedUrl = computed<SafeResourceUrl | null>(() => {
    const short = this.current();
    if (!short) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `${EMBED_URL}${encodeURIComponent(short.videoId)}${EMBED_PARAMS}`,
    );
  });
  protected readonly hasPrevious = computed(() => this.index() > 0);
  protected readonly hasNext = computed(() => {
    const index = this.index();
    return index >= 0 && index < this.shorts().length - 1;
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      const shouldBeOpen = this.current() !== null;

      if (shouldBeOpen === dialog.open) {
        return;
      }

      if (shouldBeOpen) {
        dialog.showModal();
        return;
      }

      dialog.close();
    });
  }

  protected previous(): void {
    if (!this.hasPrevious()) {
      return;
    }

    this.index.update((index) => index - 1);
  }

  protected next(): void {
    if (!this.hasNext()) {
      return;
    }

    this.index.update((index) => index + 1);
  }

  protected close(): void {
    this.index.set(-1);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.next();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.previous();
    }
  }

  protected onDialogClick(event: MouseEvent): void {
    // Clicking the backdrop targets the dialog element itself.
    if (event.target !== this.dialog().nativeElement) {
      return;
    }

    this.close();
  }
}
