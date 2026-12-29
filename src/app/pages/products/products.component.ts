import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { uniqueValues } from '../../data/catalogue';
import { ProductCatalogService } from '../../core/product-catalog.service';
import { CartService } from '../../core/cart.service';
import { SiteContentService } from '../../core/site-content.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent {
  readonly site = inject(SiteContentService);
  readonly cart = inject(CartService);
  readonly selectedCategory = signal('all');
  readonly catalog = inject(ProductCatalogService);
  readonly categories = computed(() => [{ value: 'all', label: 'All products' },
    ...uniqueValues(this.catalog.products().map(product => product.category)).map(category => ({ value: category, label: category }))]);
  readonly visibleProducts = computed(() => this.catalog.products().filter(product => this.selectedCategory() === 'all' || product.category === this.selectedCategory()));

  constructor() { this.catalog.load(); }
}
