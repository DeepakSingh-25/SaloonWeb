import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { AdminService, Subscriber } from '../../core/admin.service';

@Component({
  selector: 'app-admin-subscribers',
  standalone: true,
  imports: [DatePipe],
  styleUrls: ['./admin.component.css', './admin-services.component.css', './admin-offers.component.css'],
  styles: `
    .subscribers { margin: 0; padding: 0 18px; list-style: none; border: 1px solid #eadce2; border-radius: 12px; background: #fff; }
    .subscribers li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 12px 0; font-size: 13px; }
    .subscribers li + li { border-top: 1px solid #f0e8eb; }
    .subscribers a { overflow-wrap: anywhere; font-weight: 600; }
    .subscribers small { display: block; color: #786b73; font-size: 12px; }
    .admin-service-actions { margin: 0; }`,
  template: `
    <section class="admin-page admin-workspace-page" aria-labelledby="subscribers-title"><div class="admin-workspace-inner">
      <div class="admin-workspace-heading"><div><h1 id="subscribers-title">Newsletter</h1><p>People who left their email in the website footer. No emails are sent from here.</p></div></div>
      <div class="admin-offer-toolbar">
        <label class="admin-search"><i class="bi bi-search" aria-hidden="true"></i><span class="visually-hidden">Search emails</span><input type="search" [value]="search()" (input)="search.set($any($event.target).value)" placeholder="Search emails" autocomplete="off"></label>
        <button class="admin-offer-add" type="button" [disabled]="!shown().length" (click)="copy()">Copy {{ shown().length }} {{ shown().length === 1 ? 'email' : 'emails' }}</button>
      </div>
      <p class="admin-result-count" role="status">{{ message() || rows().length + ' in total' }}</p>
      @if (error()) { <div class="admin-service-message" role="alert">{{ error() }} <button type="button" (click)="load()">Reload</button></div> }
      @if (loading()) { <p class="admin-service-message" role="status">Loading emails…</p> }
      @else if (shown().length) {
        <ul class="subscribers">@for (row of shown(); track row.email) {
          <li><span><a [href]="'mailto:' + row.email">{{ row.email }}</a><small>Joined {{ row.createdAtUtc | date:'d MMM y, h:mm a' }}</small></span>
            <span class="admin-service-actions">
              @if (confirming() === row.email) { <strong class="admin-delete-question">Remove this email?</strong><button type="button" (click)="confirming.set('')">Keep</button><button type="button" class="is-danger" (click)="remove(row.email)">Remove</button> }
              @else { <button type="button" (click)="confirming.set(row.email)" [attr.aria-label]="'Remove ' + row.email">Remove</button> }
            </span></li>
        }</ul>
      } @else if (!error()) { <div class="admin-empty"><h2>No emails found</h2><p>{{ rows().length ? 'Try another search.' : 'New sign-ups from the website will appear here.' }}</p></div> }
    </div></section>`
})
export class AdminSubscribersComponent {
  private readonly admin = inject(AdminService);
  readonly rows = signal<Subscriber[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly message = signal('');
  readonly search = signal('');
  readonly confirming = signal('');
  readonly shown = computed(() => this.rows().filter(row => row.email.includes(this.search().trim().toLowerCase())));

  constructor() { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.admin.subscribers().subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: () => { this.error.set('Emails could not be loaded.'); this.loading.set(false); }
    });
  }

  async copy(): Promise<void> {
    try { await navigator.clipboard.writeText(this.shown().map(row => row.email).join(', ')); this.message.set('Copied.'); }
    catch { this.message.set('The browser did not allow copying.'); }
  }

  remove(email: string): void {
    this.admin.removeSubscriber(email).subscribe({
      next: () => { this.rows.update(rows => rows.filter(row => row.email !== email)); this.confirming.set(''); },
      error: (response: HttpErrorResponse) => this.error.set(response.error?.error || 'The email could not be removed.')
    });
  }
}
