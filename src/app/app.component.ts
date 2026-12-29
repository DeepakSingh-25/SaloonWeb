import { Component, ElementRef, HostListener, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { HeaderComponent } from './shared/header/header.component';
import { FooterComponent } from './shared/footer/footer.component';
import { CartComponent } from './shared/cart/cart.component';
import { SiteContentService } from './core/site-content.service';
import { CartService } from './core/cart.service';

@Component({selector: 'app-root', standalone: true, imports: [RouterOutlet, HeaderComponent, FooterComponent, CartComponent], templateUrl: './app.component.html', styleUrl: './app.component.css'})
export class AppComponent {
  readonly site = inject(SiteContentService);
  readonly cart = inject(CartService);
  readonly isAdminRoute = signal(false);
  readonly showBackToTop = signal(false);
  readonly main = viewChild<ElementRef<HTMLElement>>('mainContent');
  constructor() {
    const router = inject(Router);
    this.isAdminRoute.set(router.url.startsWith('/admin/'));
    router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.isAdminRoute.set(router.url.startsWith('/admin/'));
      this.cart.hide();this.main()?.nativeElement.focus({preventScroll: true});
    });
  }
  @HostListener('window:scroll') onScroll(): void {this.showBackToTop.set(window.scrollY > 600);}
  toTop(): void {window.scrollTo({top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});document.querySelector<HTMLAnchorElement>('app-header .brand')?.focus({preventScroll: true});}
}
