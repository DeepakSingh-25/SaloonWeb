import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

export interface BeautyOffer {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  imageKey: string;
  startsOn: string | null;
  endsOn: string | null;
  isActive: boolean;
  sortOrder: number;
  updatedAtUtc: string;
}

export type OfferInput = Pick<BeautyOffer, 'title' | 'eyebrow' | 'description' | 'imageKey' | 'startsOn' | 'endsOn' | 'isActive' | 'sortOrder'>;

export function indiaToday(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function offerStatus(offer: BeautyOffer, today = indiaToday()): 'Live' | 'Scheduled' | 'Expired' | 'Inactive' {
  if (!offer.isActive) return 'Inactive';
  if (offer.startsOn && offer.startsOn > today) return 'Scheduled';
  if (offer.endsOn && offer.endsOn < today) return 'Expired';
  return 'Live';
}

@Injectable({ providedIn: 'root' })
export class OfferCatalogService {
  private readonly http = inject(HttpClient);
  readonly offers = signal<BeautyOffer[]>([]);
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  private loaded = false;

  load(): void {
    if (this.loaded) return;
    this.loaded = true;
    this.refresh();
  }

  refresh(): void {
    this.state.set('loading');
    this.http.get<BeautyOffer[]>('/api/offers').subscribe({
      next: offers => { this.offers.set(offers); this.state.set('ready'); },
      error: () => { this.offers.set([]); this.state.set('error'); }
    });
  }
}
