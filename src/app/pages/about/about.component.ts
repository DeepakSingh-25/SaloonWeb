import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentService } from '../../core/site-content.service';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AboutComponent {
  readonly site = inject(SiteContentService);
  readonly team = computed(() => [1, 2, 3, 4, 5, 6].map(n => ({
    n,
    name: this.site.text(`about.team.${n}.name`),
    role: this.site.text(`about.team.${n}.role`),
    text: this.site.text(`about.team.${n}.text`)
  })).filter(member => member.name));
}
