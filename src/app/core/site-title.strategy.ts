import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SiteContentService } from './site-content.service';

/** Uses the tab title the owner saved for a public page, and the route's own title elsewhere. */
@Injectable()
export class SiteTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly site = inject(SiteContentService);

  override updateTitle(state: RouterStateSnapshot): void {
    const page = state.url.split(/[?#]/)[0].slice(1) || 'home';
    const title = this.site.text(`title.${page}`) || this.buildTitle(state);
    if (title) this.title.setTitle(title);
  }
}
