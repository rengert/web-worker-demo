import { Component, computed, input, signal } from '@angular/core';
import { Lang } from '../i18n';
import { injectAppWorker } from '../worker-client';

const T = {
  en: {
    title: 'Worker state',
    lead: 'A worker is not just a function you call: it is a long-living object that can keep data, for example a large search index or a parsed file, so you do not have to send it over again on every call.',
    counter: 'Counter in the worker',
    notRead: '(not read yet)',
    increment: 'Increment in worker',
    reset: 'Set to 0',
    read: 'Read',
    whatTitle: 'What is happening?',
    what: 'A property decorated with <code>@Accessable()</code> can be read with <code>client.get()</code> and written with <code>client.set()</code>. The value lives in the worker; the app only holds a copy. Every access is an asynchronous message, which is why all three buttons await a promise.',
  },
  de: {
    title: 'Zustand im Worker',
    lead: 'Ein Worker ist nicht nur eine Funktion, die man aufruft: Er ist ein langlebiges Objekt, das Daten halten kann, zum Beispiel einen großen Suchindex oder eine geparste Datei. So musst du sie nicht bei jedem Aufruf neu schicken.',
    counter: 'Zähler im Worker',
    notRead: '(noch nicht gelesen)',
    increment: 'Im Worker erhöhen',
    reset: 'Auf 0 setzen',
    read: 'Lesen',
    whatTitle: 'Was passiert hier?',
    what: 'Eine Property mit <code>@Accessable()</code> lässt sich mit <code>client.get()</code> lesen und mit <code>client.set()</code> schreiben. Der Wert lebt im Worker, die App hat nur eine Kopie. Jeder Zugriff ist eine asynchrone Nachricht, deshalb warten alle drei Buttons auf ein Promise.',
  },
};

@Component({
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead">{{ t().lead }}</p>
    <section class="card">
      <div class="big-number">{{ counter() ?? '–' }}</div>
      <p class="hint">{{ t().counter }} {{ counter() === undefined ? t().notRead : '' }}</p>
      <button (click)="increment()">{{ t().increment }}</button>
      <button (click)="reset()">{{ t().reset }}</button>
      <button (click)="read()">{{ t().read }}</button>
    </section>
    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      <p [innerHTML]="t().what"></p>
    </section>
  `,
})
export default class State {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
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
