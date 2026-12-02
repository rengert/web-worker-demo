import { Component, signal } from '@angular/core';
import { FrameMeter, nextFrame } from '../frame-meter';
import { injectAppWorker } from '../worker-client';

@Component({
  imports: [FrameMeter],
  template: `
    <h2>In-app fallback</h2>
    <p class="lead">
      Some environments have no web workers, for example server-side rendering or very old browsers. The same worker
      class can then run inside the app, with the same API.
    </p>
    <app-frame-meter />
    <section class="card">
      <button (click)="run()">Call worker running in the app</button>
      <p>{{ result() }}</p>
    </section>
    <section class="callout">
      <h3>What is happening?</h3>
      <p>
        <code>createClient(AppWorker, true)</code> creates the worker class on the main thread instead of in a real
        worker. Your code does not change, but the protection is gone: watch the animation freeze while the primes are
        counted. This is a safety net, not a replacement.
      </p>
    </section>
  `,
})
export default class Fallback {
  protected readonly result = signal('');
  private readonly client = injectAppWorker(true);

  protected async run(): Promise<void> {
    await this.client.connect();
    this.result.set('Running…');
    await nextFrame();
    const primes = await this.client.call(w => w.countPrimes(3_000_000));
    this.result.set(`${primes} primes below 3,000,000, computed without a worker.`);
  }
}
