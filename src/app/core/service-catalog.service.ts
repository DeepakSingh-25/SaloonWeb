import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BeautyService, imageUrl } from '../data/catalogue';

export interface ServiceSetting {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  isAvailable: boolean;
  group: string;
  category: string;
  imageKey: string;
  imageAlt: string;
  description: string;
  detail: string;
  benefits: string[];
  steps: string[];
  isFeatured: boolean;
  sortOrder: number;
}

@Injectable({ providedIn: 'root' })
export class ServiceCatalogService {
  private readonly http = inject(HttpClient);
  readonly services = signal<BeautyService[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  private loaded = false;

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.refresh();
  }

  refresh(): void {
    this.state.set('loading');
    this.http.get<ServiceSetting[]>('/api/services').subscribe({
      next: settings => {
        this.services.set(settings.map(item => ({
          id: item.id, name: item.name, category: item.category, group: item.group, price: item.price,
          duration: item.durationMinutes, image: imageUrl(item.imageKey), alt: item.imageAlt || item.name,
          description: item.description, detail: item.detail, benefits: item.benefits, steps: item.steps,
          featured: item.isFeatured
        })));
        this.state.set('ready');
      },
      error: () => {
        this.services.set([]);
        this.state.set('error');
      }
    });
  }
}
