import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminRequestPage, AdminService } from '../../core/admin.service';
import { GalleryService } from '../../core/gallery.service';
import { ProductCatalogService } from '../../core/product-catalog.service';
import { ServiceCatalogService } from '../../core/service-catalog.service';
import { OfferCatalogService } from '../../core/offer-catalog.service';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-overview.component.html'
})
export class AdminOverviewComponent {
  private readonly admin = inject(AdminService);
  readonly products = inject(ProductCatalogService);
  readonly gallery = inject(GalleryService);
  readonly catalog = inject(ServiceCatalogService);
  private readonly offers = inject(OfferCatalogService);
  readonly requestPage = signal<AdminRequestPage | null>(null);
  readonly requestError = signal(false);
  readonly serviceCount = computed(() => this.catalog.services().length);
  readonly offerCount = computed(() => this.offers.offers().length);

  readonly orderTotal = signal<number | null>(null);

  constructor() {
    this.catalog.refresh();
    this.products.refresh();
    this.gallery.refresh();
    this.offers.refresh();
    this.admin.orders(1).subscribe({ next: page => this.orderTotal.set(page.total), error: () => {} });
    this.admin.requests(1).subscribe({
      next: page => this.requestPage.set(page),
      error: () => this.requestError.set(true)
    });
  }
}
