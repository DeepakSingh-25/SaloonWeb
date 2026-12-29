import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrandComponent } from '../brand/brand.component';
import { CartService } from '../../core/cart.service';
import { SiteContentService } from '../../core/site-content.service';

@Component({selector: 'app-footer', standalone: true, imports: [RouterLink, ReactiveFormsModule, BrandComponent], templateUrl: './footer.component.html', styleUrl: './footer.component.css'})
export class FooterComponent {
  readonly site = inject(SiteContentService);
  readonly year = new Date().getFullYear();
  readonly email = new FormControl('', {nonNullable: true, validators: [Validators.required, Validators.email]});
  readonly status = signal('');
  readonly saving = signal(false);
  private readonly http = inject(HttpClient);
  readonly submitted = signal(false);
  readonly input = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  private readonly notifications = inject(CartService);
  subscribe(event: Event): void {
    event.preventDefault();this.submitted.set(true);
    if(this.email.invalid){this.status.set('Please enter a valid email address.');this.input()?.nativeElement.focus();return;}
    if(this.saving()) return;
    this.saving.set(true);this.status.set('Saving your email…');
    this.http.post<void>('/api/newsletter', {email: this.email.value}).subscribe({
      next: () => {this.saving.set(false);this.submitted.set(false);this.email.reset();this.status.set('Thank you. Your email is on our list.');},
      error: (response: HttpErrorResponse) => {this.saving.set(false);this.status.set(response.status === 429 ? 'Too many attempts. Please try again in a few minutes.' : response.error?.error || 'Your email could not be saved. Please try again.');}
    });
  }
  social(name: string): void {this.notifications.notify(`${name} profile coming soon.`);}
}
