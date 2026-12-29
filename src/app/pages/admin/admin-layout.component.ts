import { Component, ViewEncapsulation, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, fromEvent } from 'rxjs';
import { AdminProfile, AdminService } from '../../core/admin.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin.component.css',
  encapsulation: ViewEncapsulation.None
})
export class AdminLayoutComponent {
  private readonly admin = inject(AdminService);
  readonly router = inject(Router);
  readonly profile = signal<AdminProfile | null>(null);
  readonly signOutError = signal('');
  readonly currentPage = signal(this.pageName());
  readonly sidebarCollapsed = signal(false);
  readonly mobileLayout = signal(typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches);
  readonly mobileSidebarOpen = signal(false);

  constructor() {
    this.admin.me().subscribe({ next: profile => this.profile.set(profile), error: () => this.router.navigateByUrl('/admin/login') });
    this.router.events.pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.currentPage.set(this.pageName());
      this.mobileSidebarOpen.set(false);
    });
    if (typeof window !== 'undefined') {
      fromEvent(window.matchMedia('(max-width: 900px)'), 'change').pipe(takeUntilDestroyed()).subscribe(() => {
        this.mobileLayout.set(window.matchMedia('(max-width: 900px)').matches);
        this.mobileSidebarOpen.set(false);
      });
    }
  }

  private pageName(): string {
    const path = this.router.url.split('?')[0].split('/').pop();
    return ({ dashboard: 'Overview', requests: 'Appointment requests', orders: 'Orders', services: 'Services', products: 'Products', gallery: 'Gallery', offers: 'Offers', newsletter: 'Newsletter', website: 'Website content' } as Record<string, string>)[path ?? ''] ?? 'Overview';
  }

  toggleSidebar(): void {
    if (this.mobileLayout()) this.mobileSidebarOpen.update(open => !open);
    else this.sidebarCollapsed.update(collapsed => !collapsed);
  }

  closeMobileSidebar(): void { this.mobileSidebarOpen.set(false); }

  signOut(): void {
    this.signOutError.set('');
    this.admin.logout().subscribe({
      next: () => this.router.navigateByUrl('/admin/login'),
      error: () => this.signOutError.set('Could not sign out. Please try again.')
    });
  }
}
