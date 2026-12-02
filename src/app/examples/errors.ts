import { Component, signal } from '@angular/core';
import { injectAppWorker } from '../worker-client';

@Component({
  template: `
    <h2>Error handling</h2>
    <p class="lead">
      Code in a worker can fail like any other code. Without help, the error would end up in the worker's console and
      the app would wait forever.
    </p>
    <section class="card">
      <button (click)="run()">Throw in worker</button>
      @if (result()) {
        <p class="error">{{ result() }}</p>
      }
    </section>
    <section class="callout">
      <h3>What is happening?</h3>
      <p>
        An error thrown in a <code>&#64;Callable()</code> method is caught in the worker, sent back as a message and
        rejects the promise returned by <code>client.call()</code>. So a normal <code>try / catch</code> around
        <code>await</code> works across threads.
      </p>
    </section>
  `,
})
export default class Errors {
  protected readonly result = signal('');
  private readonly client = injectAppWorker();

  protected async run(): Promise<void> {
    await this.client.connect();
    try {
      await this.client.call(w => w.fail('Something went wrong in the worker'));
    } catch (error) {
      this.result.set(`Caught: ${(error as Error).message ?? JSON.stringify(error)}`);
    }
  }
}
