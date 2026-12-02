import { Component, signal } from '@angular/core';
import { injectAppWorker } from '../worker-client';

@Component({
  template: `
    <h2>Worker state</h2>
    <p class="lead">
      A worker is not just a function you call: it is a long-living object that can keep data, for example a large
      search index or a parsed file, so you do not have to send it over again on every call.
    </p>
    <section class="card">
      <div class="big-number">{{ counter() ?? '–' }}</div>
      <p class="hint">Counter in the worker {{ counter() === undefined ? '(not read yet)' : '' }}</p>
      <button (click)="increment()">Increment in worker</button>
      <button (click)="reset()">Set to 0</button>
      <button (click)="read()">Read</button>
    </section>
    <section class="callout">
      <h3>What is happening?</h3>
      <p>
        A property decorated with <code>&#64;Accessable()</code> can be read with <code>client.get()</code> and written
        with <code>client.set()</code>. The value lives in the worker; the app only holds a copy. Every access is an
        asynchronous message, which is why all three buttons await a promise.
      </p>
    </section>
  `,
})
export default class State {
  protected readonly counter = signal<number | undefined>(undefined);
  private readonly client = injectAppWorker();

  protected async increment(): Promise<void> {
    await this.client.connect();
    this.counter.set(await this.client.call(w => w.increment()));
  }

  protected async reset(): Promise<void> {
    await this.client.connect();
    await this.client.set(w => w.counter, 0);
    await this.read();
  }

  protected async read(): Promise<void> {
    await this.client.connect();
    this.counter.set(await this.client.get(w => w.counter));
  }
}
