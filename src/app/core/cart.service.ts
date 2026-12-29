import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { BeautyProduct } from '../data/catalogue';
import { ProductCatalogService } from './product-catalog.service';

export interface CartItem {product: BeautyProduct; quantity: number;}

@Injectable({providedIn: 'root'})
export class CartService {
  private readonly catalog = inject(ProductCatalogService);
  private readonly storageKey = 'roselle-cart';
  private readonly quantities = signal<Record<string, number>>({});
  private timer?: ReturnType<typeof setTimeout>;
  readonly open = signal(false);
  readonly notice = signal('');
  readonly storageAvailable = signal(true);
  readonly items = computed<CartItem[]>(() => this.catalog.products().filter(p => this.quantities()[p.id]).map(product => ({product, quantity: this.quantities()[product.id]})));
  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly total = computed(() => this.items().reduce((sum, item) => sum + item.quantity * item.product.price, 0));

  constructor() {
    try {this.quantities.set(this.parse(localStorage.getItem(this.storageKey)));} catch {this.storageAvailable.set(false);}
    if (Object.keys(this.quantities()).length) this.catalog.load();
    const storageListener = (event: StorageEvent) => {if (event.key === this.storageKey) {this.quantities.set(this.parse(event.newValue));this.catalog.load();}};
    window.addEventListener('storage', storageListener);
    inject(DestroyRef).onDestroy(() => {window.removeEventListener('storage', storageListener);clearTimeout(this.timer);});
  }

  private parse(raw: string | null): Record<string, number> {
    const safe: Record<string, number> = {};
    try {
      const stored: unknown = JSON.parse(raw || '{}');
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        for (const [id, n] of Object.entries(stored)) {
          if (typeof n === 'number' && Number.isInteger(n) && n > 0) safe[id] = Math.min(n, 99);
        }
      }
    } catch { /* Corrupt data is replaced by an empty bag. */ }
    return safe;
  }

  private save(): void {
    try {localStorage.setItem(this.storageKey, JSON.stringify(this.quantities()));this.storageAvailable.set(true);} catch {this.storageAvailable.set(false);}
  }

  add(id: string): void {
    const product = this.catalog.products().find(p => p.id === id);
    if (!product) return;
    if ((this.quantities()[id] || 0) >= 99) {this.notify('You have reached the limit of 99 for this item.');return;}
    this.change(id, 1);
    this.notify(`${product.name} added to your bag.${this.storageAvailable() ? '' : ' Browser storage is unavailable for this visit.'}`);
  }

  change(id: string, delta: number): void {
    if (!this.catalog.products().some(p => p.id === id)) return;
    const next = {...this.quantities()};
    next[id] = Math.max(0, Math.min(99, (next[id] || 0) + delta));
    if (!next[id]) delete next[id];
    this.quantities.set(next);this.save();
  }
  remove(id: string): void {const next = {...this.quantities()};delete next[id];this.quantities.set(next);this.save();}
  clear(): void {this.quantities.set({});this.save();}
  show(): void {this.open.set(true);}
  hide(): void {this.open.set(false);}
  notify(message: string): void {clearTimeout(this.timer);this.notice.set(message);this.timer = setTimeout(() => this.notice.set(''), 4500);}
}
