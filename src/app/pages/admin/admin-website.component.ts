import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService, ContentField } from '../../core/admin.service';
import { SiteContentService } from '../../core/site-content.service';
import { uniqueValues } from '../../data/catalogue';
import { AdminImagePickerComponent } from './admin-image-picker.component';

const PATHS: Record<string, string> = { 'Our story': '/about', Services: '/services', Products: '/products', Contact: '/contact', 'Studio details': '/contact' };

@Component({
  selector: 'app-admin-website',
  standalone: true,
  imports: [RouterLink, AdminImagePickerComponent],
  templateUrl: './admin-website.component.html',
  styleUrls: ['./admin.component.css', './admin-services.component.css', './admin-offers.component.css', './admin-website.component.css']
})
export class AdminWebsiteComponent {
  private readonly admin = inject(AdminService);
  private readonly site = inject(SiteContentService);
  readonly fields = signal<ContentField[]>([]);
  readonly changes = signal<Record<string, string>>({});
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal('Studio details');
  readonly saving = signal(false);
  readonly saveError = signal('');
  readonly saved = signal(false);
  readonly pages = computed(() => uniqueValues(this.fields().map(field => field.page)));
  readonly path = computed(() => PATHS[this.page()] ?? '/');
  readonly changeCount = computed(() => Object.keys(this.changes()).length);
  readonly sections = computed(() => {
    const fields = this.fields().filter(field => field.page === this.page());
    return uniqueValues(fields.map(field => field.section)).map(title => ({ title, fields: fields.filter(field => field.section === title) }));
  });
  readonly days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  readonly times = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`);

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.content().subscribe({
      next: fields => { this.fields.set(fields); this.loading.set(false); },
      error: () => { this.error.set('Website content could not be loaded. Please try again.'); this.loading.set(false); }
    });
  }

  value(field: ContentField): string { return this.changes()[field.key] ?? field.value; }
  onInput(field: ContentField, event: Event): void { this.change(field, (event.target as HTMLInputElement).value); }
  change(field: ContentField, value: string): void {
    this.saved.set(false);
    this.changes.update(changes => {
      const next = { ...changes, [field.key]: value };
      if (value === field.value) delete next[field.key];
      return next;
    });
  }
  pageChanges(page: string): number { return this.fields().filter(field => field.page === page && field.key in this.changes()).length; }
  discard(): void { this.changes.set({}); this.saveError.set(''); }

  save(): void {
    if (this.saving() || !this.changeCount()) return;
    this.saving.set(true);
    this.saveError.set('');
    this.admin.saveContent(this.changes()).subscribe({
      next: fields => {
        this.fields.set(fields);
        this.changes.set({});
        this.saving.set(false);
        this.saved.set(true);
        this.site.load().subscribe();
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        this.saveError.set(response.error?.error || 'Your changes could not be saved. Please try again.');
      }
    });
  }

  @HostListener('window:beforeunload', ['$event']) onUnload(event: BeforeUnloadEvent): void { if (this.changeCount()) event.preventDefault(); }
}
