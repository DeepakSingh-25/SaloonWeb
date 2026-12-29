import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentService } from '../../core/site-content.service';

@Component({selector: 'app-brand', standalone: true, imports: [RouterLink], templateUrl: './brand.component.html', styleUrl: './brand.component.css'})
export class BrandComponent {
  readonly site = inject(SiteContentService);
}
