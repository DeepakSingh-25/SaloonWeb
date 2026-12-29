import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { AdminRequest, AdminRequestPage, AdminRequestStatus, AdminService } from '../../core/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin.component.css', './admin-dashboard.component.css']
})
export class AdminDashboardComponent {
  readonly Math = Math;
  private readonly admin = inject(AdminService);
  readonly requests = signal<AdminRequestPage | null>(null);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly viewMode = signal<'grid' | 'list'>('grid');
  readonly searchInput = signal('');
  readonly searchTerm = signal('');
  readonly editingReference = signal<string | null>(null);
  readonly draftStatus = signal<AdminRequestStatus>('Pending');
  readonly draftDate = signal('');
  readonly draftTime = signal('');
  readonly draftNotes = signal('');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly savedReference = signal<string | null>(null);
  private readonly searchChanges = new Subject<string>();
  private requestVersion = 0;

  constructor() {
    this.searchChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe(value => {
      this.searchTerm.set(value.trim());
      this.page.set(1);
      this.load();
    });
    this.load();
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput.set(value);
    this.searchChanges.next(value);
  }

  initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0).toUpperCase()).join('');
  }

  load(): void {
    const version = ++this.requestVersion;
    this.loading.set(true);
    this.error.set('');
    this.admin.requests(this.page(), this.searchTerm()).subscribe({
      next: result => { if (version !== this.requestVersion) return; this.requests.set(result); this.loading.set(false); },
      error: () => { if (version !== this.requestVersion) return; this.loading.set(false); this.error.set('Could not load requests. Please try again.'); }
    });
  }

  changePage(next: number): void {
    if (next < 1 || next > Math.ceil((this.requests()?.total ?? 0) / 20)) return;
    this.page.set(next);
    this.load();
  }

  edit(request: AdminRequest): void {
    if (this.editingReference() === request.reference) { this.editingReference.set(null); return; }
    this.editingReference.set(request.reference);
    this.draftStatus.set(request.status as AdminRequestStatus);
    this.draftDate.set(request.confirmedDate || request.preferredDate);
    this.draftTime.set((request.confirmedTime || request.preferredTime).slice(0, 5));
    this.draftNotes.set(request.internalNotes || '');
    this.saveError.set('');
    this.savedReference.set(null);
  }

  setStatus(event: Event): void { this.draftStatus.set((event.target as HTMLSelectElement).value as AdminRequestStatus); }
  setDate(event: Event): void { this.draftDate.set((event.target as HTMLInputElement).value); }
  setTime(event: Event): void { this.draftTime.set((event.target as HTMLInputElement).value); }
  setNotes(event: Event): void { this.draftNotes.set((event.target as HTMLTextAreaElement).value); }

  save(reference: string): void {
    if (this.saving()) return;
    this.saveError.set('');
    const requiresConfirmation = this.draftStatus() === 'Confirmed' || this.draftStatus() === 'Completed';
    if (requiresConfirmation && (!this.draftDate() || !this.draftTime())) {
      this.saveError.set('Enter both confirmed date and time.');
      return;
    }
    if (this.draftNotes().trim().length > 1000) {
      this.saveError.set('Internal notes must be 1000 characters or fewer.');
      return;
    }
    this.saving.set(true);
    this.admin.updateRequest(reference, {
      status: this.draftStatus(),
      internalNotes: this.draftNotes().trim() || null,
      confirmedDate: requiresConfirmation ? this.draftDate() : null,
      confirmedTime: requiresConfirmation ? `${this.draftTime()}:00` : null
    }).subscribe({
      next: updated => {
        this.requests.update(page => page ? { ...page, items: page.items.map(item => item.reference === reference ? updated : item) } : page);
        this.saving.set(false);
        this.editingReference.set(null);
        this.savedReference.set(reference);
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(response.error?.error || 'Could not save this request. Please try again.');
      }
    });
  }

}
