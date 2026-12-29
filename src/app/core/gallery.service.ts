import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { GalleryPhotograph, imageUrl } from '../data/catalogue';

interface PhotoRow { id: string; title: string; category: string; imageAlt: string; imageKey: string; isTall: boolean }

@Injectable({ providedIn: 'root' })
export class GalleryService {
  private readonly http = inject(HttpClient);
  readonly photos = signal<GalleryPhotograph[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  private loaded = false;

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.refresh();
  }

  refresh(): void {
    this.state.set('loading');
    this.http.get<PhotoRow[]>('/api/gallery').subscribe({
      next: rows => {
        this.photos.set(rows.map(row => ({
          id: row.id, title: row.title, category: row.category, source: imageUrl(row.imageKey),
          alt: row.imageAlt || row.title, tall: row.isTall
        })));
        this.state.set('ready');
      },
      error: () => { this.photos.set([]); this.state.set('error'); }
    });
  }
}
