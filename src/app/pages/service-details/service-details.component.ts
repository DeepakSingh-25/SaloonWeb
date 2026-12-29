import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { toSignal } from '@angular/core/rxjs-interop';
import { ServiceCatalogService } from '../../core/service-catalog.service';
import { ServiceCardComponent } from '../../shared/service-card/service-card.component';
import { SiteContentService } from '../../core/site-content.service';

@Component({
  selector: 'app-service-details',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, ServiceCardComponent],
  templateUrl: './service-details.component.html',
  styleUrl: './service-details.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServiceDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);
  readonly site = inject(SiteContentService);
  readonly catalog = inject(ServiceCatalogService);
  private readonly queryParams = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  readonly service = computed(() => this.catalog.services().find(item => !this.queryParams().get('service') || item.id === this.queryParams().get('service')));
  readonly relatedServices = computed(() => {
    const current = this.service();
    if (!current) return [];
    return [
      ...this.catalog.services().filter(item => item.group === current.group && item.id !== current.id),
      ...this.catalog.services().filter(item => item.group !== current.group),
    ].slice(0, 3);
  });

  constructor() {
    this.catalog.load();
    effect(() => this.title.setTitle(`${this.service()?.name || 'Treatment'} | ${this.site.text('brand.name')}`));
  }
}
