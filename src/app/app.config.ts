import { ApplicationConfig, inject, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { SiteContentService } from './core/site-content.service';
import { SiteTitleStrategy } from './core/site-title.strategy';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [{provide: TitleStrategy, useClass: SiteTitleStrategy}, provideZonelessChangeDetection(), provideHttpClient(), provideAppInitializer(() => inject(SiteContentService).load()), provideRouter(routes, withInMemoryScrolling({scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled'}))]
};
