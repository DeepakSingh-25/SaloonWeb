import { Component, DestroyRef, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart.service';
import { ProductCatalogService } from '../../core/product-catalog.service';
import { emailValidator, mobileValidator, trimmedLength } from '../../core/validators';

@Component({selector: 'app-cart', standalone: true, imports: [CurrencyPipe, ReactiveFormsModule, RouterLink], templateUrl: './cart.component.html', styleUrl: './cart.component.css'})
export class CartComponent {
  readonly cart = inject(CartService);
  private readonly catalog = inject(ProductCatalogService);
  private readonly http = inject(HttpClient);
  readonly bag = viewChild<ElementRef<HTMLDialogElement>>('bag');
  readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title');
  readonly step = signal<'bag' | 'details' | 'done'>('bag');
  readonly saving = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');
  readonly reference = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    customerName: ['', [trimmedLength(2, 100)]],
    mobile: ['', [mobileValidator]],
    email: ['', [emailValidator]],
    notes: ['', [Validators.maxLength(1000)]]
  });
  private opener: HTMLElement | null = null;
  private lastOrder = '';
  private requestId = '';

  constructor() {
    effect(() => {
      const dialog = this.bag()?.nativeElement;
      if(!dialog) return;
      if(this.cart.open() && !dialog.open){this.opener = document.activeElement as HTMLElement;dialog.showModal();document.body.classList.add('dialog-open');}
      else if(!this.cart.open() && dialog.open) dialog.close();
    });
    inject(DestroyRef).onDestroy(() => document.body.classList.remove('dialog-open'));
  }

  closed(): void {
    this.cart.hide();
    if (!this.saving()) { this.step.set('bag'); this.error.set(''); }
    document.body.classList.remove('dialog-open');
    if(this.opener?.isConnected)this.opener.focus({preventScroll: true});
  }
  backdrop(event: MouseEvent): void {const dialog = this.bag()?.nativeElement;if(event.target!==dialog||!dialog)return;const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)this.cart.hide();}
  remove(id: string): void {this.cart.remove(id);this.closeButton()?.nativeElement.focus();}
  change(id: string, delta: number): void {const removed=this.cart.items().find(item=>item.product.id===id)?.quantity===1&&delta<0;this.cart.change(id,delta);if(removed)this.closeButton()?.nativeElement.focus();}

  go(step: 'bag' | 'details' | 'done'): void {
    this.step.set(step);
    this.error.set('');
    setTimeout(() => this.title()?.nativeElement.focus());
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.submitted());
  }

  placeOrder(): void {
    if (this.saving()) return;
    this.submitted.set(true);
    this.error.set('');
    if (this.form.invalid) {
      const first = Object.entries(this.form.controls).find(([, control]) => control.invalid)?.[0];
      this.bag()?.nativeElement.querySelector<HTMLElement>(`[formControlName="${first}"]`)?.focus();
      return;
    }
    const order = {
      ...this.form.getRawValue(),
      total: Math.round(this.cart.total() * 100) / 100,
      items: this.cart.items().map(item => ({ productId: item.product.id, quantity: item.quantity }))
    };
    // Trying again with the same order keeps its id, so a lost reply never creates a second order.
    const content = JSON.stringify(order);
    if (content !== this.lastOrder) { this.lastOrder = content; this.requestId = this.newId(); }
    this.saving.set(true);
    this.http.post<{ reference: string }>('/api/orders', { requestId: this.requestId, ...order }).subscribe({
      next: result => {
        this.saving.set(false);
        this.submitted.set(false);
        this.lastOrder = '';
        this.form.reset();
        this.cart.clear();
        this.reference.set(result.reference);
        this.go('done');
        if (!this.cart.open()) this.cart.show();
      },
      error: (response: HttpErrorResponse) => {
        this.saving.set(false);
        if (response.status === 409) { this.catalog.refresh(); this.go('bag'); }
        this.error.set(response.status === 429 ? 'Too many attempts. Please try again in a few minutes.'
          : response.error?.error || 'Your order could not be saved. Please try again.');
      }
    });
  }

  /** crypto.randomUUID is missing on plain http addresses, so the id is built here. */
  private newId(): string {
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  }
}
