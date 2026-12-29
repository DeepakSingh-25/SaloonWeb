import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { AdminImagesService } from '../../core/admin-images.service';
import { imageUrl } from '../../data/catalogue';

@Component({
  selector: 'app-admin-image-picker',
  standalone: true,
  template: `
    <div class="picker" role="group" [attr.aria-label]="label()">
      <img class="picker-current" [src]="url(value())" alt="Selected photo">
      <div class="picker-side">
        <span class="picker-label">{{ label() }}</span>
        <div class="picker-actions">
          <label class="picker-button" [class.is-busy]="busy()">{{ busy() ? 'Uploading…' : 'Upload photo' }}<input type="file" accept="image/jpeg,image/png,image/webp" [disabled]="busy()" (change)="upload($event)"></label>
          <button type="button" class="picker-button" (click)="toggle()" [attr.aria-expanded]="open()">{{ open() ? 'Close photos' : 'Choose existing' }}</button>
          @if (open() && isUpload(value())) { <button type="button" class="picker-button" (click)="remove()" [disabled]="busy()">Delete this upload</button> }
        </div>
        @if (error() || images.error()) { <p class="picker-error" role="alert">{{ error() || images.error() }}</p> }
      </div>
      @if (open()) {
        <div class="picker-grid">
          @for (name of images.names(); track name; let i = $index) {
            <button type="button" [class.is-selected]="name === value()" [attr.aria-pressed]="name === value()" [attr.aria-label]="isUpload(name) ? 'Uploaded photo ' + (i + 1) : name.replace('.jpg', '')" (click)="picked.emit(name)"><img [src]="url(name)" alt="" loading="lazy"></button>
          }
        </div>
      }
    </div>`,
  styles: `
    .picker { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 12px; align-items: start; }
    .picker-current { width: 96px; height: 96px; object-fit: cover; border-radius: 8px; border: 1px solid #e8dbe0; }
    .picker-label { display: block; margin-bottom: 8px; color: #54364a; font-size: 12px; font-weight: 700; }
    .picker-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .picker-button { position: relative; display: inline-flex; align-items: center; min-height: 38px; padding: 6px 12px; border: 1px solid #dfc8d2; border-radius: 8px; background: #fff; color: #8d2f56; font-size: 12px; font-weight: 600; cursor: pointer; }
    .picker-button:hover { background: #fdf3f7; }
    .picker-button:focus-within { outline: 2px solid #b64f78; outline-offset: 2px; }
    .picker-button.is-busy, .picker-button:disabled { opacity: .55; cursor: progress; }
    .picker-button input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; font-size: 0; }
    .picker-error { margin: 8px 0 0; color: #a12640; font-size: 12px; }
    .picker-grid { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; max-height: 260px; padding: 4px; overflow-y: auto; }
    .picker-grid button { padding: 0; border: 2px solid transparent; border-radius: 8px; background: none; overflow: hidden; }
    .picker-grid button.is-selected { border-color: #a3496e; }
    .picker-grid img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; }`
})
export class AdminImagePickerComponent {
  readonly images = inject(AdminImagesService);
  readonly value = input.required<string>();
  readonly label = input('Photo');
  readonly picked = output<string>();
  readonly open = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly url = imageUrl;

  isUpload(name: string): boolean { return name.startsWith('u-'); }

  toggle(): void {
    this.open.update(open => !open);
    if (this.open()) this.images.load();
  }

  upload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.busy.set(true);
    this.error.set('');
    this.images.upload(file).subscribe({
      next: name => { this.busy.set(false); this.picked.emit(name); },
      error: (problem: unknown) => {
        this.busy.set(false);
        this.error.set(problem instanceof HttpErrorResponse
          ? problem.error?.error || 'The photo could not be uploaded. Please try again.'
          : 'This file could not be read as a photo. Choose a JPG, PNG or WebP.');
      }
    });
  }

  remove(): void {
    this.busy.set(true);
    this.error.set('');
    this.images.remove(this.value()).subscribe({
      next: () => { this.busy.set(false); this.picked.emit('beauty.jpg'); },
      error: (problem: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(problem.error?.error || 'The photo could not be deleted.');
      }
    });
  }
}
