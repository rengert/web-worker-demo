import { Component, computed, input, signal } from '@angular/core';
import { Lang } from '../i18n';
import { injectAppWorker } from '../worker-client';

const LIMIT = 5_000_000;

const T = {
  en: {
    title: 'Progress events',
    lead: 'A long job should tell the user how far it is. The worker pushes progress updates while it computes, and the UI shows them live, because the main thread is free to render them.',
    busy: 'Counting primes…',
    start: 'Start',
    result: (primes: number, limit: string) => `${primes} primes below ${limit}.`,
    whatTitle: 'What is happening?',
    what: [
      'The worker exposes an RxJS <code>Subject</code> decorated with <code>@Subscribable()</code>. The app observes it with <code>client.observe()</code> and writes each value into a signal. Every value crosses the thread boundary as a message, so the worker only emits when the percentage actually changes.',
      'Try the same on the main thread and the bar would jump from 0 to 100 at the end: the browser cannot paint while the loop runs, no matter how often you update the value.',
    ],
  },
  de: {
    title: 'Fortschritt',
    lead: 'Eine lange Aufgabe sollte zeigen, wie weit sie ist. Der Worker schickt während der Berechnung Fortschrittsmeldungen, und die UI zeigt sie live an, weil der Main Thread frei ist, sie zu zeichnen.',
    busy: 'Zähle Primzahlen…',
    start: 'Starten',
    result: (primes: number, limit: string) => `${primes} Primzahlen unter ${limit}.`,
    whatTitle: 'Was passiert hier?',
    what: [
      'Der Worker stellt ein RxJS-<code>Subject</code> bereit, das mit <code>@Subscribable()</code> markiert ist. Die App beobachtet es mit <code>client.observe()</code> und schreibt jeden Wert in ein Signal. Jeder Wert ist eine Nachricht zwischen den Threads, deshalb sendet der Worker nur, wenn sich der Prozentwert wirklich ändert.',
      'Im Main Thread würde der Balken am Ende einfach von 0 auf 100 springen: Der Browser kann nicht zeichnen, solange die Schleife läuft, egal wie oft du den Wert aktualisierst.',
    ],
  },
};

@Component({
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead">{{ t().lead }}</p>
    <section class="card">
      <div class="big-number">{{ progress() }}<small>%</small></div>
      <progress max="100" [value]="progress()"></progress>
      <button (click)="run()" [disabled]="busy()">{{ busy() ? t().busy : t().start }}</button>
      @if (primes() !== undefined) {
        <p>{{ t().result(primes()!, limit.toLocaleString(lang())) }}</p>
      }
    </section>
    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      @for (p of t().what; track $index) {
        <p [innerHTML]="p"></p>
      }
    </section>
  `,
})
export default class Progress {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly limit = LIMIT;
  protected readonly progress = signal(0);
  protected readonly primes = signal<number | undefined>(undefined);
  protected readonly busy = signal(false);
  private readonly client = injectAppWorker();

  protected async run(): Promise<void> {
    this.busy.set(true);
    await this.client.connect();
    const progress$ = await this.client.observe(w => w.progress);
    const subscription = progress$.subscribe(percent => this.progress.set(percent));
    const primes = await this.client.call(w => w.countPrimesWithProgress(LIMIT));
    subscription.unsubscribe();
    // Also releases the subscription inside the worker.
    await this.client.unsubscribe(progress$);
    this.primes.set(primes);
    this.busy.set(false);
  }
}
