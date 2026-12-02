import { Component, signal } from '@angular/core';
import { injectAppWorker } from '../worker-client';

const LIMIT = 5_000_000;

@Component({
  template: `
    <h2>Progress events</h2>
    <p class="lead">
      A long job should tell the user how far it is. The worker pushes progress updates while it computes, and the UI
      shows them live, because the main thread is free to render them.
    </p>
    <section class="card">
      <div class="big-number">{{ progress() }}<small>%</small></div>
      <progress max="100" [value]="progress()"></progress>
      <button (click)="run()" [disabled]="busy()">{{ busy() ? 'Counting primes…' : 'Start' }}</button>
      <p>{{ result() }}</p>
    </section>
    <section class="callout">
      <h3>What is happening?</h3>
      <p>
        The worker exposes an RxJS <code>Subject</code> decorated with <code>&#64;Subscribable()</code>. The app
        observes it with <code>client.observe()</code> and writes each value into a signal. Every value crosses the
        thread boundary as a message, so the worker only emits when the percentage actually changes.
      </p>
      <p>
        Try the same on the main thread and the bar would jump from 0 to 100 at the end: the browser cannot paint while
        the loop runs, no matter how often you update the value.
      </p>
    </section>
  `,
})
export default class Progress {
  protected readonly progress = signal(0);
  protected readonly result = signal('');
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
    this.result.set(`${primes} primes below ${LIMIT.toLocaleString()}.`);
    this.busy.set(false);
  }
}
