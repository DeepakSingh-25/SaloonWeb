import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ServiceCatalogService } from '../../core/service-catalog.service';
import { ServiceCardComponent } from '../../shared/service-card/service-card.component';
import { SiteContentService } from '../../core/site-content.service';
import { uniqueValues } from '../../data/catalogue';

@Component({
  selector: 'app-services',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, ServiceCardComponent],
  templateUrl: './services.component.html',
  styleUrl: './services.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesComponent {
  readonly site = inject(SiteContentService);
  readonly catalog = inject(ServiceCatalogService);
  readonly search = signal('');
  readonly selectedCategory = signal('all');
  readonly categories = computed(() => [{ value: 'all', label: 'All treatments' },
    ...uniqueValues(this.catalog.services().map(service => service.group)).map(group => ({ value: group, label: group }))]);
  readonly visibleServices = computed(() => {
    const term = this.search().trim().toLowerCase();
    const selected = this.selectedCategory();
    return this.catalog.services().filter(service =>
      (selected === 'all' || service.group === selected) &&
      `${service.name} ${service.category} ${service.description}`.toLowerCase().includes(term),
    );
  });

  constructor() { this.catalog.load(); }

  updateSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  resetFilters(): void {
    this.search.set('');
    this.selectedCategory.set('all');
  }
}
