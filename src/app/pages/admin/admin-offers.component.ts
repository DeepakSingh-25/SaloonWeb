import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { BeautyOffer, indiaToday, OfferCatalogService, OfferInput, offerStatus } from '../../core/offer-catalog.service';
import { imageUrl } from '../../data/catalogue';
import { AdminImagePickerComponent } from './admin-image-picker.component';

@Component({
  selector: 'app-admin-offers',
  standalone: true,
  imports: [RouterLink, AdminImagePickerComponent],
  templateUrl: './admin-offers.component.html',
  styleUrls: ['./admin.component.css', './admin-services.component.css', './admin-offers.component.css']
})
export class AdminOffersComponent {
  private readonly admin = inject(AdminService);
  private readonly publicOffers = inject(OfferCatalogService);
  readonly rows = signal<BeautyOffer[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly editingId = signal<string | null>(null);
  readonly draft = signal<OfferInput>(this.emptyDraft());
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly savedId = signal<string | null>(null);
  readonly today = signal(indiaToday());
  readonly confirmingId = signal<string | null>(null);
  readonly deleteError = signal('');
  readonly url = imageUrl;
  readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.rows().filter(row => `${row.title} ${row.eyebrow} ${row.description}`.toLowerCase().includes(term));
  });
  readonly liveCount = computed(() => this.rows().filter(row => offerStatus(row, this.today()) === 'Live').length);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.today.set(indiaToday());
    this.admin.offers().subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: () => { this.error.set('Offers could not be loaded. Please try again.'); this.loading.set(false); }
    });
  }

  status(offer: BeautyOffer): string { return offerStatus(offer, this.today()); }
  updateSearch(event: Event): void { this.search.set((event.target as HTMLInputElement).value); }
  change(key: 'title' | 'eyebrow' | 'description' | 'startsOn' | 'endsOn' | 'sortOrder', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (key === 'sortOrder') this.draft.update(draft => ({ ...draft, sortOrder: Number(value) }));
    else this.draft.update(draft => ({ ...draft, [key]: value || (key === 'startsOn' || key === 'endsOn' ? null : '') }));
  }
  pickImage(imageKey: string): void { this.draft.update(draft => ({ ...draft, imageKey })); }
  changeActive(event: Event): void { this.draft.update(draft => ({ ...draft, isActive: (event.target as HTMLInputElement).checked })); }

  add(): void {
    this.editingId.set('new');
    this.draft.set({ ...this.emptyDraft(), sortOrder: Math.min(10000, Math.max(0, ...this.rows().map(row => row.sortOrder)) + 10) });
    this.saveError.set('');
    this.savedId.set(null);
  }

  edit(offer: BeautyOffer): void {
    if (this.editingId() === offer.id) { this.cancel(); return; }
    this.editingId.set(offer.id);
    this.draft.set({ title: offer.title, eyebrow: offer.eyebrow, description: offer.description,
      imageKey: offer.imageKey, startsOn: offer.startsOn, endsOn: offer.endsOn,
      isActive: offer.isActive, sortOrder: offer.sortOrder });
    this.saveError.set('');
    this.savedId.set(null);
  }

  cancel(): void { if (!this.saving()) this.editingId.set(null); }

  save(): void {
    if (this.saving() || !this.editingId()) return;
    const input = this.draft();
    const title = input.title.trim();
    const eyebrow = input.eyebrow.trim();
    const description = input.description.trim();
    if (title.length < 2 || title.length > 120 || eyebrow.length < 2 || eyebrow.length > 80 ||
        description.length < 5 || description.length > 500) {
      this.saveError.set('Check title (2–120), label (2–80), and details (5–500 characters).'); return;
    }
    if (input.startsOn && input.endsOn && input.startsOn > input.endsOn) {
      this.saveError.set('Start date must be on or before end date.'); return;
    }
    if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0 || input.sortOrder > 10000) {
      this.saveError.set('Display order must be between 0 and 10000.'); return;
    }
    const id = this.editingId()!;
    this.saving.set(true);
    this.saveError.set('');
    const request = id === 'new' ? this.admin.createOffer({ ...input, title, eyebrow, description })
      : this.admin.updateOffer(id, { ...input, title, eyebrow, description });
    request.subscribe({
      next: saved => {
        this.rows.update(rows => [...rows.filter(row => row.id !== saved.id), saved]
          .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)));
        this.editingId.set(null);
        this.savedId.set(saved.id);
        this.saving.set(false);
        this.publicOffers.refresh();
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(response.error?.error || 'Offer could not be saved. Please try again.');
      }
    });
  }

  askDelete(id: string): void { this.confirmingId.set(id); this.deleteError.set(''); }

  remove(id: string): void {
    this.deleteError.set('');
    this.admin.remove('offers', id).subscribe({
      next: () => {
        this.rows.update(rows => rows.filter(row => row.id !== id));
        if (this.editingId() === id) this.editingId.set(null);
        this.confirmingId.set(null);
        this.publicOffers.refresh();
      },
      error: (response: HttpErrorResponse) => this.deleteError.set(response.error?.error || 'Offer could not be deleted. Please try again.')
    });
  }

  private emptyDraft(): OfferInput {
    return { title: '', eyebrow: '', description: '', imageKey: 'beauty.jpg',
      startsOn: null, endsOn: null, isActive: false, sortOrder: 10 };
  }
}
