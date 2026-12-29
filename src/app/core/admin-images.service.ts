import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, from, map, switchMap, tap } from 'rxjs';

const HEADERS = { 'X-Requested-With': 'XMLHttpRequest' };
const MAX_SIDE = 1800;

/** Photos the owner can pick: their uploads first, then the ones shipped with the website. */
@Injectable({ providedIn: 'root' })
export class AdminImagesService {
  private readonly http = inject(HttpClient);
  readonly names = signal<string[]>([]);
  readonly error = signal('');

  load(): void {
    this.http.get<string[]>('/api/admin/images').subscribe({
      next: names => { this.names.set(names); this.error.set(''); },
      error: () => this.error.set('Photos could not be loaded. Please try again.')
    });
  }

  upload(file: File): Observable<string> {
    return from(this.shrink(file)).pipe(
      switchMap(blob => this.http.post<{ name: string }>('/api/admin/images', blob, { headers: { ...HEADERS, 'Content-Type': blob.type } })),
      map(result => result.name),
      tap(name => this.names.update(names => [name, ...names]))
    );
  }

  remove(name: string): Observable<void> {
    return this.http.delete<void>(`/api/admin/images/${encodeURIComponent(name)}`, { headers: HEADERS }).pipe(
      tap(() => this.names.update(names => names.filter(item => item !== name)))
    );
  }

  /** Phone photos are large and can carry location data. Redrawing them fixes both. */
  private async shrink(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return new Promise((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The photo could not be prepared.')), 'image/jpeg', .86));
  }
}
