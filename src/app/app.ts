import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { examples } from './app.routes';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <p class="eyebrow">Angular &middot; Web Workers &middot; Zoneless</p>
      <h1>Keep your UI <span class="gradient">smooth</span>.<br />Move heavy work off the main thread.</h1>
      <p class="tagline">
        Interactive examples for
        <a href="https://www.npmjs.com/package/@wbds/angular-web-worker">&#64;wbds/angular-web-worker</a>: run any class
        in a web worker and call it like a normal service.
      </p>
      <nav>
        @for (example of examples; track example.path) {
          <a [routerLink]="example.path" routerLinkActive="active">{{ example.title }}</a>
        }
      </nav>
    </header>
    <main><router-outlet /></main>
    <footer>
      Source on <a href="https://github.com/rengert/web-worker-demo">GitHub</a> &middot; Library on
      <a href="https://www.npmjs.com/package/@wbds/angular-web-worker">npm</a>
    </footer>
  `,
})
export class App {
  protected readonly examples = examples;
}
