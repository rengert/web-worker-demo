import { ApplicationConfig, importProvidersFrom, provideZonelessChangeDetection } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, TitleStrategy, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { WorkerModule } from '@wbds/angular-web-worker';
import { AppWorker } from './app-worker';
import { routes } from './app.routes';
import { SeoTitleStrategy } from './seo';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideClientHydration(withEventReplay()),
    // The language is a route parameter (/en/…, /de/…); 'always' passes it down to every page as the `lang` input.
    provideRouter(routes, withComponentInputBinding(), withRouterConfig({ paramsInheritanceStrategy: 'always' })),
    { provide: TitleStrategy, useClass: SeoTitleStrategy },
    importProvidersFrom(
      WorkerModule.forWorkers([
        {
          worker: AppWorker,
          initFn: () => new Worker(new URL('./app.worker.ts', import.meta.url), { type: 'module' }),
        },
      ])
    ),
  ],
};
