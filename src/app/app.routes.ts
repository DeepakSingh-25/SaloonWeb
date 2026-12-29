import { Routes } from '@angular/router';
import type { AdminWebsiteComponent } from './pages/admin/admin-website.component';
import { adminGuard } from './core/admin.service';

export const routes: Routes = [
  {path: '', title: 'Roselle — Beauty, in your own way.', loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)},
  {path: 'about', title: 'Our Story — Roselle Beauty Studio', loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent)},
  {path: 'services', title: 'Beauty Treatments & Pricing — Roselle', loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesComponent)},
  {path: 'service-details', title: 'Your Beauty Treatment — Roselle', loadComponent: () => import('./pages/service-details/service-details.component').then(m => m.ServiceDetailsComponent)},
  {path: 'products', title: 'The Beauty Edit — Roselle', loadComponent: () => import('./pages/products/products.component').then(m => m.ProductsComponent)},
  {path: 'contact', title: 'Book Your Beauty Ritual — Roselle', loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent)},
  {path: 'login', redirectTo: 'admin/login', pathMatch: 'full'},
  {path: 'signup', redirectTo: 'admin/login', pathMatch: 'full'},
  {path: 'admin/login', title: 'Admin Sign In — Roselle', loadComponent: () => import('./pages/admin/admin-auth.component').then(m => m.AdminAuthComponent)},
  {path: 'admin/signup', redirectTo: 'admin/login', pathMatch: 'full'},
  {path: 'admin/verify', title: 'Verify Sign In — Roselle', loadComponent: () => import('./pages/admin/admin-mfa.component').then(m => m.AdminMfaComponent)},
  {path: 'admin/setup-authenticator', redirectTo: 'admin/verify', pathMatch: 'full'},
  {path: 'admin', loadComponent: () => import('./pages/admin/admin-layout.component').then(m => m.AdminLayoutComponent), children: [
    {path: '', redirectTo: 'dashboard', pathMatch: 'full'},
    {path: 'dashboard', title: 'Overview — Roselle Admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin-overview.component').then(m => m.AdminOverviewComponent)},
    {path: 'requests', title: 'Appointment Requests — Roselle Admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin-dashboard.component').then(m => m.AdminDashboardComponent)},
    {path: 'orders', title: 'Orders — Roselle Admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin-orders.component').then(m => m.AdminOrdersComponent)},
    {path: 'services', title: 'Services — Roselle Admin', canActivate: [adminGuard], data: {kind: 'services'}, loadComponent: () => import('./pages/admin/admin-collection.component').then(m => m.AdminCollectionComponent)},
    {path: 'products', title: 'Products — Roselle Admin', canActivate: [adminGuard], data: {kind: 'products'}, loadComponent: () => import('./pages/admin/admin-collection.component').then(m => m.AdminCollectionComponent)},
    {path: 'gallery', title: 'Gallery — Roselle Admin', canActivate: [adminGuard], data: {kind: 'gallery'}, loadComponent: () => import('./pages/admin/admin-collection.component').then(m => m.AdminCollectionComponent)},
    {path: 'offers', title: 'Offers — Roselle Admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin-offers.component').then(m => m.AdminOffersComponent)},
    {path: 'newsletter', title: 'Newsletter — Roselle Admin', canActivate: [adminGuard], loadComponent: () => import('./pages/admin/admin-subscribers.component').then(m => m.AdminSubscribersComponent)},
    {path: 'website', title: 'Website Content — Roselle Admin', canActivate: [adminGuard], canDeactivate: [(component: AdminWebsiteComponent) => !component.changeCount() || window.confirm('Leave without saving your website changes?')], loadComponent: () => import('./pages/admin/admin-website.component').then(m => m.AdminWebsiteComponent)}
  ]},
  ...['index','about','services','service-details','products','contact'].map(page => ({path: `${page}.html`, redirectTo: page === 'index' ? '' : page, pathMatch: 'full' as const})),
  {path: '**', redirectTo: ''}
];
