import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap, timeout } from 'rxjs';
import { imageUrl } from '../data/catalogue';

type Content = Record<string, string>;
const CACHE_KEY = 'roselle-content';

/** Website text, links and photos that the owner edits under Admin > Website content. */
@Injectable({ providedIn: 'root' })
export class SiteContentService {
  private readonly http = inject(HttpClient);
  private readonly content = signal<Content>({});
  readonly missing = computed(() => !Object.keys(this.content()).length);
  readonly whatsappNumber = computed(() => this.text('contact.whatsapp').replace(/\D/g, ''));

  /** Runs before the first page is shown. If the API is down, the last copy seen in this browser is used. */
  load(): Observable<void> {
    return this.http.get<Content>('/api/content').pipe(
      timeout(5000),
      tap(content => {
        this.content.set(content);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(content)); } catch { /* Storage is optional. */ }
      }),
      catchError(() => {
        try { this.content.set(JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') as Content); } catch { /* No usable copy. */ }
        return of(null);
      }),
      map(() => undefined)
    );
  }

  text(key: string): string { return this.content()[key] ?? ''; }
  lines(key: string): string[] { return this.text(key).split('\n').map(line => line.trim()).filter(Boolean); }
  /** Numbered questions; an empty question is left out. */
  questions(prefix: string): { q: string; a: string }[] {
    return [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ q: this.text(`${prefix}.${n}.q`), a: this.text(`${prefix}.${n}.a`) })).filter(item => item.q);
  }
  image(key: string): string { return imageUrl(this.text(key) || 'beauty.jpg'); }
  whatsappLink(message: string): string { return `https://wa.me/${this.whatsappNumber()}?text=${encodeURIComponent(message)}`; }
}
