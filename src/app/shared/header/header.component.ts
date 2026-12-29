import { Component, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { BrandComponent } from '../brand/brand.component';
import { CartService } from '../../core/cart.service';

@Component({selector: 'app-header', standalone: true, imports: [RouterLink, RouterLinkActive, BrandComponent], templateUrl: './header.component.html', styleUrl: './header.component.css'})
export class HeaderComponent {
  readonly cart = inject(CartService);
  readonly expanded = signal(false);
  readonly scrolled = signal(false);
  readonly links = [{label: 'Home', path: '/'}, {label: 'About', path: '/about'}, {label: 'Services', path: '/services'}, {label: 'Products', path: '/products'}, {label: 'Pricing', path: '/services', fragment: 'pricing'}, {label: 'Contact', path: '/contact'}];
  readonly activeOptions = {paths: 'exact' as const, queryParams: 'ignored' as const, matrixParams: 'ignored' as const, fragment: 'exact' as const};
  constructor() {inject(Router).events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => this.expanded.set(false));}
  @HostListener('window:scroll') onScroll(): void {this.scrolled.set(window.scrollY > 12);}
  @HostListener('document:keydown.escape') onEscape(): void {if(this.expanded()){this.expanded.set(false);document.querySelector<HTMLButtonElement>('.navbar-toggler')?.focus();}}
  toggleMenu(): void {this.expanded.update(value => !value);}
}
