import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { SiteContentService } from '../../core/site-content.service';
import { GalleryService } from '../../core/gallery.service';
import { GalleryPhotograph, uniqueValues } from '../../data/catalogue';

@Component({
  selector: 'app-gallery',
  standalone: true,
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalleryComponent implements OnDestroy {
  readonly site = inject(SiteContentService);
  private readonly document = inject(DOCUMENT);
  private readonly lightbox = viewChild.required<ElementRef<HTMLDialogElement>>('lightbox');
  private opener: HTMLElement | null = null;
  private previousOverflow = '';
  private scrollLocked = false;

  private readonly gallery = inject(GalleryService);
  readonly filters = computed(() => ['all', ...uniqueValues(this.gallery.photos().map(photo => photo.category))]);
  readonly activeFilter = signal('all');
  readonly visiblePhotographs = computed(() => this.gallery.photos().filter(photo =>
    this.activeFilter() === 'all' || photo.category === this.activeFilter()));
  readonly currentIndex = signal(0);
  readonly currentPhotograph = computed(() => this.visiblePhotographs()[this.currentIndex()]);

  constructor() { this.gallery.load(); }

  filterBy(filter: string): void {
    this.activeFilter.set(filter);
    this.currentIndex.set(0);
  }

  openPhotograph(photograph: GalleryPhotograph, event: MouseEvent): void {
    const index = this.visiblePhotographs().findIndex(photo => photo.id === photograph.id);
    if (index < 0) return;
    this.currentIndex.set(index);
    this.opener = event.currentTarget as HTMLElement;
    this.previousOverflow = this.document.body.style.overflow;
    this.document.body.style.overflow = 'hidden';
    this.scrollLocked = true;
    this.lightbox().nativeElement.showModal();
  }

  close(): void {
    this.lightbox().nativeElement.close();
  }

  move(direction: number): void {
    const count = this.visiblePhotographs().length;
    if (count > 1) this.currentIndex.update(index => (index + direction + count) % count);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  onBackdropClick(event: MouseEvent): void {
    const dialog = this.lightbox().nativeElement;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) {
      this.close();
    }
  }

  onClosed(): void {
    this.unlockScroll();
    if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
    this.opener = null;
  }

  ngOnDestroy(): void {
    this.unlockScroll();
  }

  private unlockScroll(): void {
    if (!this.scrollLocked) return;
    this.document.body.style.overflow = this.previousOverflow;
    this.scrollLocked = false;
  }
}
