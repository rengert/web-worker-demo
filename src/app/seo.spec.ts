import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { SeoTitleStrategy } from './seo';

describe('SeoTitleStrategy', () => {
  it('sets title, lang, description, canonical and hreflang links per page', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withRouterConfig({ paramsInheritanceStrategy: 'always' })),
        { provide: TitleStrategy, useClass: SeoTitleStrategy },
      ],
    });
    const harness = await RouterTestingHarness.create();
    const document = TestBed.inject(DOCUMENT);
    const links = () =>
      [...document.head.querySelectorAll('link[data-seo]')].map(l =>
        [l.getAttribute('rel'), l.getAttribute('hreflang'), l.getAttribute('href')].filter(Boolean).join(' ')
      );

    await harness.navigateByUrl('/en/why');
    await harness.navigateByUrl('/de/why');

    expect(document.title).toBe('Warum Worker? · Angular Web Worker Demo');
    expect(document.documentElement.lang).toBe('de');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain('Main Thread');
    // The page needs no worker, so no WorkerManager is required. A second navigation replaces the links instead of adding more.
    expect(links()).toEqual([
      'canonical https://rengert.github.io/web-worker-demo/de/why/',
      'alternate en https://rengert.github.io/web-worker-demo/en/why/',
      'alternate de https://rengert.github.io/web-worker-demo/de/why/',
      'alternate x-default https://rengert.github.io/web-worker-demo/en/why/',
    ]);
  });
});
