import { Component, computed, input, signal } from '@angular/core';
import { Lang } from '../i18n';
import { injectAppWorker } from '../worker-client';

const T = {
  en: {
    title: 'Error handling',
    lead: "Code in a worker can fail like any other code. Without help, the error would end up in the worker's console and the app would wait forever.",
    button: 'Throw in worker',
    caught: 'Caught:',
    whatTitle: 'What is happening?',
    what: 'An error thrown in a <code>@Callable()</code> method is caught in the worker, sent back as a message and rejects the promise returned by <code>client.call()</code>. So a normal <code>try / catch</code> around <code>await</code> works across threads.',
  },
  de: {
    title: 'Fehlerbehandlung',
    lead: 'Code im Worker kann scheitern wie jeder andere Code. Ohne Hilfe würde der Fehler in der Konsole des Workers landen und die App ewig warten.',
    button: 'Fehler im Worker werfen',
    caught: 'Abgefangen:',
    whatTitle: 'Was passiert hier?',
    what: 'Ein Fehler in einer <code>@Callable()</code>-Methode wird im Worker abgefangen, als Nachricht zurückgeschickt und lässt das Promise von <code>client.call()</code> fehlschlagen. Ein normales <code>try / catch</code> um <code>await</code> funktioniert also über Thread-Grenzen hinweg.',
  },
};

@Component({
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead">{{ t().lead }}</p>
    <section class="card">
      <button (click)="run()">{{ t().button }}</button>
      @if (message()) {
        <p class="error">{{ t().caught }} {{ message() }}</p>
      }
    </section>
    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      <p [innerHTML]="t().what"></p>
    </section>
  `,
})
export default class Errors {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly message = signal('');
  private readonly client = injectAppWorker();

  protected async run(): Promise<void> {
    await this.client.connect();
    try {
      await this.client.call(w => w.fail('Something went wrong in the worker'));
    } catch (error) {
      this.message.set((error as Error).message ?? JSON.stringify(error));
    }
  }
}
