import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BeautyProduct, imageUrl } from '../data/catalogue';

type ProductRow = Omit<BeautyProduct, 'image'> & { imageKey: string };

@Injectable({ providedIn: 'root' })
export class ProductCatalogService {
  private readonly http = inject(HttpClient);
  readonly products = signal<BeautyProduct[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  private loaded = false;

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.refresh();
  }

  refresh(): void {
    this.state.set('loading');
    this.http.get<ProductRow[]>('/api/products').subscribe({
      next: rows => {
        this.products.set(rows.map(row => ({ ...row, image: imageUrl(row.imageKey) })));
        this.state.set('ready');
      },
      error: () => { this.products.set([]); this.state.set('error'); }
    });
  }
}
