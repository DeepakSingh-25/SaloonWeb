import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { GalleryComponent } from '../../shared/gallery/gallery.component';
import { ServiceCatalogService } from '../../core/service-catalog.service';
import { BeautyOffer, OfferCatalogService } from '../../core/offer-catalog.service';
import { SiteContentService } from '../../core/site-content.service';
import { imageUrl } from '../../data/catalogue';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, GalleryComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  readonly site = inject(SiteContentService);
  readonly catalog = inject(ServiceCatalogService);
  readonly offerCatalog = inject(OfferCatalogService);
  readonly featuredServices = computed(() => this.catalog.services().filter(service => service.featured).slice(0, 4));
  readonly reviews = computed(() => [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({
    quote: this.site.text(`home.reviews.${n}.quote`),
    name: this.site.text(`home.reviews.${n}.name`),
    detail: this.site.text(`home.reviews.${n}.detail`)
  })).filter(review => review.quote));
  readonly imageUrl = imageUrl;
  readonly openFaq = signal<number | null>(0);

  constructor() { this.catalog.load(); this.offerCatalog.load(); }

  offerDates(offer: BeautyOffer): string {
    const format = (date: string) => new Date(`${date}T12:00:00+05:30`)
      .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
    if (offer.startsOn && offer.endsOn) return `${format(offer.startsOn)} – ${format(offer.endsOn)}`;
    if (offer.startsOn) return `From ${format(offer.startsOn)}`;
    if (offer.endsOn) return `Until ${format(offer.endsOn)}`;
    return '';
  }

  toggleFaq(index: number): void {
    this.openFaq.update(current => current === index ? null : index);
  }
}
