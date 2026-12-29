import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminService, CollectionItem } from '../../core/admin.service';
import { GalleryService } from '../../core/gallery.service';
import { ProductCatalogService } from '../../core/product-catalog.service';
import { ServiceCatalogService } from '../../core/service-catalog.service';
import { imageUrl, uniqueValues } from '../../data/catalogue';
import { AdminImagePickerComponent } from './admin-image-picker.component';

type Kind = 'services' | 'products' | 'gallery';
interface Field {
  key: string;
  label: string;
  type: 'text' | 'number' | 'area' | 'lines';
  min?: number;
  max: number;
  step?: number;
  wide?: boolean;
  optional?: boolean;
  /** Suggests values already used by other items. */
  suggest?: boolean;
}
interface Config {
  title: string;
  intro: string;
  item: string;
  items: string;
  link: string;
  fragment?: string;
  nameKey: string;
  groupKey: string;
  visibleKey: string;
  visibleLabel: string;
  visibleHelp: string;
  flag?: { key: string; label: string; help: string };
  fields: Field[];
}

const PRICE = { type: 'number', min: 0, max: 1_000_000, step: .01 } as const;
const ORDER: Field = { key: 'sortOrder', label: 'Display order (lowest first)', type: 'number', min: 0, max: 10000, step: 1 };
const ALT: Field = { key: 'imageAlt', label: 'What the photo shows (for screen readers)', type: 'text', max: 200, wide: true, optional: true };

const CONFIG: Record<Kind, Config> = {
  services: {
    title: 'Services & pricing', intro: 'Every treatment on your menu, price list and booking form.',
    item: 'treatment', items: 'treatments', link: '/services', nameKey: 'name', groupKey: 'group',
    visibleKey: 'isAvailable', visibleLabel: 'Available for booking', visibleHelp: 'When off, the treatment is hidden from the website and booking form.',
    flag: { key: 'isFeatured', label: 'Show on the home page', help: 'The first four selected treatments appear on the home page.' },
    fields: [
      { key: 'name', label: 'Treatment name', type: 'text', min: 2, max: 120 },
      { key: 'price', label: 'Starting price (₹)', ...PRICE },
      { key: 'group', label: 'Menu group', type: 'text', min: 2, max: 40, suggest: true },
      { key: 'category', label: 'Category label', type: 'text', min: 2, max: 80 },
      { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number', min: 5, max: 600, step: 1 },
      ORDER,
      { key: 'description', label: 'Short description', type: 'area', min: 5, max: 500, wide: true },
      { key: 'detail', label: 'Full description', type: 'area', min: 5, max: 2000, wide: true },
      { key: 'benefits', label: 'What’s included (one per line)', type: 'lines', max: 2000, wide: true, optional: true },
      { key: 'steps', label: 'How the visit goes (one step per line)', type: 'lines', max: 2000, wide: true, optional: true },
      ALT
    ]
  },
  products: {
    title: 'Products', intro: 'The products visitors can browse and add to their bag.',
    item: 'product', items: 'products', link: '/products', nameKey: 'name', groupKey: 'category',
    visibleKey: 'isAvailable', visibleLabel: 'Show on the website', visibleHelp: 'When off, the product is hidden from the products page and shopping bags.',
    fields: [
      { key: 'name', label: 'Product name', type: 'text', min: 2, max: 120 },
      { key: 'price', label: 'Price (₹)', ...PRICE },
      { key: 'category', label: 'Category', type: 'text', min: 2, max: 40, suggest: true },
      { key: 'size', label: 'Size', type: 'text', min: 1, max: 40 },
      { key: 'description', label: 'Description', type: 'area', min: 5, max: 500, wide: true },
      ORDER
    ]
  },
  gallery: {
    title: 'Gallery', intro: 'The photos in the gallery on your home page.',
    item: 'photo', items: 'photos', link: '/', fragment: 'gallery', nameKey: 'title', groupKey: 'category',
    visibleKey: 'isVisible', visibleLabel: 'Show on the website', visibleHelp: 'When off, the photo is hidden from the gallery.',
    flag: { key: 'isTall', label: 'Tall photo', help: 'Gives the photo more height in the gallery grid.' },
    fields: [
      { key: 'title', label: 'Title', type: 'text', min: 2, max: 120 },
      { key: 'category', label: 'Category', type: 'text', min: 2, max: 40, suggest: true },
      ALT, ORDER
    ]
  }
};

/** One list-and-editor screen for treatments, products and gallery photos. */
@Component({
  selector: 'app-admin-collection',
  standalone: true,
  imports: [RouterLink, AdminImagePickerComponent],
  templateUrl: './admin-collection.component.html',
  styleUrls: ['./admin.component.css', './admin-services.component.css', './admin-offers.component.css']
})
export class AdminCollectionComponent {
  private readonly admin = inject(AdminService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = inject(ActivatedRoute).snapshot.data['kind'] as Kind;
  readonly config = CONFIG[this.kind];
  private readonly publicList = { services: inject(ServiceCatalogService), products: inject(ProductCatalogService), gallery: inject(GalleryService) }[this.kind];

  readonly rows = signal<CollectionItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly group = signal('all');
  readonly viewMode = signal<'grid' | 'list'>('grid');
  readonly editingId = signal<string | null>(null);
  readonly draft = signal<Record<string, string | boolean>>({});
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly savedId = signal<string | null>(null);
  readonly confirmingId = signal<string | null>(null);
  readonly deleteError = signal('');
  readonly url = imageUrl;
  readonly groups = computed(() => uniqueValues(this.rows().map(row => String(row[this.config.groupKey]))));
  readonly visibleCount = computed(() => this.rows().filter(row => row[this.config.visibleKey]).length);
  readonly shown = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.rows().filter(row => (this.group() === 'all' || row[this.config.groupKey] === this.group())
      && `${row[this.config.nameKey]} ${row['category']} ${row['description'] ?? ''}`.toLowerCase().includes(term));
  });

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.list(this.kind).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: () => { this.error.set(`Your ${this.config.items} could not be loaded. Please try again.`); this.loading.set(false); }
    });
  }

  name(row: CollectionItem): string { return String(row[this.config.nameKey]); }

  details(row: CollectionItem): string {
    const price = `₹${Number(row['price']).toLocaleString('en-IN')}`;
    if (this.kind === 'services') return `From ${price}, ${row['durationMinutes']} min`;
    return this.kind === 'products' ? `${price}, ${row['size']}` : '';
  }

  setText(key: string, event: Event): void { this.setValue(key, (event.target as HTMLInputElement).value); }
  setFlag(key: string, event: Event): void { this.setValue(key, (event.target as HTMLInputElement).checked); }
  setValue(key: string, value: string | boolean): void { this.draft.update(draft => ({ ...draft, [key]: value })); }

  add(): void {
    const draft: Record<string, string | boolean> = { imageKey: 'beauty.jpg', [this.config.visibleKey]: true };
    for (const field of this.config.fields) draft[field.key] = '';
    draft['sortOrder'] = String(Math.min(10000, Math.max(0, ...this.rows().map(row => Number(row['sortOrder']))) + 10));
    this.open('new', draft);
  }

  edit(row: CollectionItem): void {
    const draft: Record<string, string | boolean> = { imageKey: String(row['imageKey']), [this.config.visibleKey]: Boolean(row[this.config.visibleKey]) };
    if (this.config.flag) draft[this.config.flag.key] = Boolean(row[this.config.flag.key]);
    for (const field of this.config.fields) {
      const value = row[field.key];
      draft[field.key] = Array.isArray(value) ? value.join('\n') : String(value ?? '');
    }
    this.open(row.id, draft);
  }

  cancel(): void { if (!this.saving()) this.editingId.set(null); }

  save(): void {
    const id = this.editingId();
    if (this.saving() || !id) return;
    const draft = this.draft();
    const input: Record<string, unknown> = { ...draft };
    for (const field of this.config.fields) {
      const value = String(draft[field.key] ?? '').trim();
      const problem = this.check(field, value);
      if (problem) { this.saveError.set(problem); return; }
      input[field.key] = field.type === 'number' ? Number(value)
        : field.type === 'lines' ? value.split('\n').map(line => line.trim()).filter(Boolean) : value;
    }
    this.saving.set(true);
    this.saveError.set('');
    (id === 'new' ? this.admin.create(this.kind, input) : this.admin.update(this.kind, id, input)).subscribe({
      next: saved => {
        this.rows.update(rows => [...rows.filter(row => row.id !== saved.id), saved]
          .sort((a, b) => Number(a['sortOrder']) - Number(b['sortOrder']) || a.id.localeCompare(b.id)));
        if (this.group() !== 'all' && !this.groups().includes(this.group())) this.group.set('all');
        this.editingId.set(null);
        this.savedId.set(saved.id);
        this.saving.set(false);
        this.publicList.refresh();
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(response.error?.error || `The ${this.config.item} could not be saved. Please try again.`);
      }
    });
  }

  askDelete(id: string): void { this.confirmingId.set(id); this.deleteError.set(''); }

  remove(id: string): void {
    this.deleteError.set('');
    this.admin.remove(this.kind, id).subscribe({
      next: () => {
        this.rows.update(rows => rows.filter(row => row.id !== id));
        if (!this.groups().includes(this.group())) this.group.set('all');
        if (this.editingId() === id) this.editingId.set(null);
        this.confirmingId.set(null);
        this.publicList.refresh();
      },
      error: (response: HttpErrorResponse) =>
        this.deleteError.set(response.error?.error || `The ${this.config.item} could not be deleted. Please try again.`)
    });
  }

  private open(id: string, draft: Record<string, string | boolean>): void {
    this.draft.set(draft);
    this.editingId.set(id);
    this.saveError.set('');
    this.savedId.set(null);
    this.confirmingId.set(null);
    setTimeout(() => {
      const editor = this.element.nativeElement.querySelector<HTMLElement>('.admin-offer-editor');
      editor?.scrollIntoView({ block: 'start' });
      editor?.querySelector<HTMLInputElement>('.admin-offer-fields input')?.focus({ preventScroll: true });
    });
  }

  private check(field: Field, value: string): string {
    const label = field.label.replace(/ \(.*\)$/, '');
    if (field.type === 'number') {
      const number = Number(value);
      const valid = value !== '' && Number.isFinite(number) && number >= field.min! && number <= field.max
        && (field.step === 1 ? Number.isInteger(number) : /^\d+(\.\d{1,2})?$/.test(value));
      return valid ? '' : `${label} must be a number from ${field.min} to ${field.max}.`;
    }
    if (field.optional && !value) return '';
    const min = field.min ?? 0;
    return value.length >= min && value.length <= field.max ? '' : `${label} must have ${min} to ${field.max} characters.`;
  }
}
