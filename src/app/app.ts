import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { examples } from './app.routes';
import { isLang, Lang, langs } from './i18n';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header [class.compact]="!onStartPage()">
      <div class="topbar">
        <p class="eyebrow">Angular &middot; Web Workers &middot; Zoneless</p>
        <nav class="lang-switch" [attr.aria-label]="lang() === 'de' ? 'Sprache' : 'Language'">
          @for (l of langs; track l) {
            <a [routerLink]="switchTo(l)" [class.active]="l === lang()" [attr.hreflang]="l" [attr.lang]="l">{{
              l.toUpperCase()
            }}</a>
          }
        </nav>
      </div>
      @if (lang() === 'de') {
        <h1>Halte deine UI <span class="gradient">flüssig</span>.<br />Schwere Arbeit raus aus dem Main Thread.</h1>
        <p class="tagline">
          Interaktive Beispiele für
          <a href="https://www.npmjs.com/package/@wbds/angular-web-worker">&#64;wbds/angular-web-worker</a>: Jede Klasse
          läuft in einem Web Worker und wird aufgerufen wie ein normaler Service.
        </p>
      } @else {
        <h1>Keep your UI <span class="gradient">smooth</span>.<br />Move heavy work off the main thread.</h1>
        <p class="tagline">
          Interactive examples for
          <a href="https://www.npmjs.com/package/@wbds/angular-web-worker">&#64;wbds/angular-web-worker</a>: run any
          class in a web worker and call it like a normal service.
        </p>
      }
      <nav #nav class="examples">
        @for (example of examples; track example.path) {
          <a
            #link
            [routerLink]="['/', lang(), example.path]"
            routerLinkActive="active"
            (isActiveChange)="$event && center(nav, link)"
            >{{ example.title[lang()] }}</a
          >
        }
      </nav>
    </header>
    <main><router-outlet /></main>
    <footer>
      {{ lang() === 'de' ? 'Quellcode auf' : 'Source on' }}
      <a href="https://github.com/rengert/web-worker-demo">GitHub</a> &middot;
      {{ lang() === 'de' ? 'Bibliothek auf' : 'Library on' }}
      <a href="https://www.npmjs.com/package/@wbds/angular-web-worker">npm</a>
    </footer>
  `,
})
export class App {
  protected readonly examples = examples;
  protected readonly langs = langs;
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );
  protected readonly lang = computed<Lang>(() => {
    const first = this.url().split(/[/?#]/)[1];
    return isLang(first) ? first : 'en';
  });

  /** Phones show the intro only here, so the examples start at the top of the screen. */
  protected readonly onStartPage = computed(() => this.url().includes('/why'));

  /** Swipes the link into view on phones. scrollIntoView would also move the page vertically, e.g. on reload. */
  protected center(nav: HTMLElement, link: HTMLElement): void {
    nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
  }

  /** The current page in another language. */
  protected switchTo(lang: Lang): string {
    const rest = this.url().split('/').slice(2).join('/');
    return `/${lang}/${rest}`;
  }
}
