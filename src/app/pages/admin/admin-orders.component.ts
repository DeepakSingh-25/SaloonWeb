import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { AdminOrder, AdminOrderPage, AdminRequestStatus, AdminService } from '../../core/admin.service';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin.component.css', './admin-dashboard.component.css', './admin-orders.component.css']
})
export class AdminOrdersComponent {
  readonly Math = Math;
  private readonly admin = inject(AdminService);
  readonly statuses: AdminRequestStatus[] = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
  readonly orders = signal<AdminOrderPage | null>(null);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly searchTerm = signal('');
  readonly editing = signal('');
  readonly draftStatus = signal<AdminRequestStatus>('Pending');
  readonly draftNotes = signal('');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly saved = signal('');
  private readonly searchChanges = new Subject<string>();
  private loadVersion = 0;

  constructor() {
    this.searchChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe(value => {
      this.searchTerm.set(value.trim());
      this.page.set(1);
      this.load();
    });
    this.load();
  }

  onSearch(event: Event): void { this.searchChanges.next((event.target as HTMLInputElement).value); }

  load(): void {
    const version = ++this.loadVersion;
    this.loading.set(true);
    this.error.set('');
    this.admin.orders(this.page(), this.searchTerm()).subscribe({
      next: result => { if (version !== this.loadVersion) return; this.orders.set(result); this.loading.set(false); },
      error: () => { if (version !== this.loadVersion) return; this.loading.set(false); this.error.set('Could not load orders. Please try again.'); }
    });
  }

  changePage(next: number): void { this.page.set(next); this.load(); }

  edit(order: AdminOrder): void {
    if (this.editing() === order.reference) { this.editing.set(''); return; }
    this.editing.set(order.reference);
    this.draftStatus.set(order.status);
    this.draftNotes.set(order.internalNotes ?? '');
    this.saveError.set('');
    this.saved.set('');
  }

  setStatus(event: Event): void { this.draftStatus.set((event.target as HTMLSelectElement).value as AdminRequestStatus); }
  setNotes(event: Event): void { this.draftNotes.set((event.target as HTMLTextAreaElement).value); }

  save(reference: string): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.saveError.set('');
    this.admin.updateOrder(reference, { status: this.draftStatus(), internalNotes: this.draftNotes().trim() || null }).subscribe({
      next: updated => {
        this.orders.update(page => page && { ...page, items: page.items.map(item => item.reference === reference ? updated : item) });
        this.saving.set(false);
        this.editing.set('');
        this.saved.set(reference);
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(response.error?.error || 'Could not save this order. Please try again.');
      }
    });
  }
}
