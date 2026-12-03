import { Component, computed, input, signal } from '@angular/core';
import { FrameMeter, nextFrame } from '../frame-meter';
import { Lang } from '../i18n';
import { injectAppWorker } from '../worker-client';

const LIMIT = 3_000_000;

const T = {
  en: {
    title: 'In-app fallback',
    lead: 'Some environments have no web workers, for example server-side rendering or very old browsers. The same worker class can then run inside the app, with the same API.',
    button: 'Call worker running in the app',
    running: 'Running…',
    result: (primes: number, limit: string) => `${primes} primes below ${limit}, computed without a worker.`,
    whatTitle: 'What is happening?',
    what: '<code>createClient(AppWorker, true)</code> creates the worker class on the main thread instead of in a real worker. Your code does not change, but the protection is gone: watch the animation freeze while the primes are counted. This is a safety net, not a replacement.',
  },
  de: {
    title: 'Fallback ohne Worker',
    lead: 'Manche Umgebungen haben keine Web Worker, zum Beispiel Server-Side Rendering oder sehr alte Browser. Dann läuft dieselbe Worker-Klasse in der App, mit derselben API.',
    button: 'Worker in der App aufrufen',
    running: 'Läuft…',
    result: (primes: number, limit: string) => `${primes} Primzahlen unter ${limit}, ohne Worker berechnet.`,
    whatTitle: 'Was passiert hier?',
    what: '<code>createClient(AppWorker, true)</code> erzeugt die Worker-Klasse im Main Thread statt in einem echten Worker. Dein Code bleibt gleich, aber der Schutz ist weg: Die Animation friert ein, während die Primzahlen gezählt werden. Das ist ein Sicherheitsnetz, kein Ersatz.',
  },
};

@Component({
  imports: [FrameMeter],
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead">{{ t().lead }}</p>
    <app-frame-meter [lang]="lang()" />
    <section class="card">
      <button (click)="run()" [disabled]="running()">{{ running() ? t().running : t().button }}</button>
      @if (primes() !== undefined) {
        <p>{{ t().result(primes()!, limit.toLocaleString(lang())) }}</p>
      }
    </section>
    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      <p [innerHTML]="t().what"></p>
    </section>
  `,
})
export default class Fallback {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly limit = LIMIT;
  protected readonly primes = signal<number | undefined>(undefined);
  protected readonly running = signal(false);
  private readonly client = injectAppWorker(true);

  protected async run(): Promise<void> {
    this.running.set(true);
    try {
      await this.client.connect();
      await nextFrame();
      this.primes.set(await this.client.call(w => w.countPrimes(LIMIT)));
    } finally {
      this.running.set(false);
    }
  }
}
