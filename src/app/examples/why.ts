import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Lang } from '../i18n';

const T = {
  en: {
    title: 'Why web workers?',
    lead: 'Every browser tab has one main thread. It runs your JavaScript <em>and</em> draws the page. When your code is busy, the page cannot react. Web workers give you more threads, and this library makes using them feel like calling a normal Angular service.',
    oneThread: 'One thread, many jobs',
    budget:
      'At 60 fps the browser has <strong>16.7 ms</strong> per frame for your code, change detection, layout and paint. A task that takes longer than <strong>50 ms</strong> is a "long task": clicks, typing and animations wait until it is done.',
    timeline: 'Timeline comparison',
    without: 'Without worker',
    with: 'With worker',
    mainThread: 'main thread',
    workerThread: 'worker thread',
    heavyFrozen: 'heavy work (UI frozen)',
    heavy: 'heavy work',
    legend: 'Green blocks are painted frames. Each gap in a lane is time the user is waiting.',
    goodFits: 'Good fits',
    good: [
      'Parsing or transforming large JSON, CSV or Excel files',
      'Image, audio or PDF processing',
      'Search, filtering and sorting of big lists on the client',
      'Crypto, compression, diffing, simulations',
    ],
    notWorth: 'Not worth it',
    bad: [
      'Anything that needs the DOM (workers have none)',
      'Short tasks: sending a message costs a little, too',
      'Waiting for HTTP: that is already asynchronous',
      'Passing huge objects back and forth on every call',
    ],
    howTitle: 'How it works with @wbds/angular-web-worker',
    steps: [
      '<strong>Write a class</strong> and mark it with <code>@AngularWebWorker()</code>. Methods with <code>@Callable()</code> can be called from the app, properties with <code>@Accessable()</code> read and written, <code>@Subscribable()</code> subjects observed.',
      '<strong>Bootstrap it</strong> in a worker file with <code>bootstrapWorker(AppWorker)</code>.',
      '<strong>Call it</strong> from a component through a typed <code>WorkerClient</code>. Messages, ids and promises are handled for you.',
    ],
    cta: 'See the difference live →',
  },
  de: {
    title: 'Warum Web Worker?',
    lead: 'Jeder Browser-Tab hat genau einen Main Thread. Er führt dein JavaScript aus <em>und</em> zeichnet die Seite. Ist dein Code beschäftigt, kann die Seite nicht reagieren. Web Worker geben dir zusätzliche Threads, und diese Bibliothek macht sie so einfach nutzbar wie einen normalen Angular-Service.',
    oneThread: 'Ein Thread, viele Aufgaben',
    budget:
      'Bei 60 fps hat der Browser <strong>16,7 ms</strong> pro Frame für deinen Code, Change Detection, Layout und Zeichnen. Eine Aufgabe, die länger als <strong>50 ms</strong> dauert, ist ein „Long Task“: Klicks, Eingaben und Animationen warten, bis sie fertig ist.',
    timeline: 'Zeitleisten im Vergleich',
    without: 'Ohne Worker',
    with: 'Mit Worker',
    mainThread: 'Main Thread',
    workerThread: 'Worker-Thread',
    heavyFrozen: 'schwere Arbeit (UI eingefroren)',
    heavy: 'schwere Arbeit',
    legend: 'Grüne Blöcke sind gezeichnete Frames. Jede Lücke ist Zeit, in der der Nutzer wartet.',
    goodFits: 'Passt gut',
    good: [
      'Große JSON-, CSV- oder Excel-Dateien parsen oder umwandeln',
      'Bild-, Audio- oder PDF-Verarbeitung',
      'Suchen, Filtern und Sortieren großer Listen im Client',
      'Kryptografie, Kompression, Diffs, Simulationen',
    ],
    notWorth: 'Lohnt sich nicht',
    bad: [
      'Alles, was das DOM braucht (Worker haben keins)',
      'Kurze Aufgaben: Auch eine Nachricht kostet ein wenig Zeit',
      'Warten auf HTTP: Das ist ohnehin asynchron',
      'Riesige Objekte bei jedem Aufruf hin und her schicken',
    ],
    howTitle: 'So funktioniert es mit @wbds/angular-web-worker',
    steps: [
      '<strong>Schreib eine Klasse</strong> und markiere sie mit <code>@AngularWebWorker()</code>. Methoden mit <code>@Callable()</code> lassen sich aus der App aufrufen, Properties mit <code>@Accessable()</code> lesen und schreiben, <code>@Subscribable()</code>-Subjects beobachten.',
      '<strong>Starte sie</strong> in einer Worker-Datei mit <code>bootstrapWorker(AppWorker)</code>.',
      '<strong>Ruf sie auf</strong>, aus einer Komponente über einen typisierten <code>WorkerClient</code>. Nachrichten, IDs und Promises erledigt die Bibliothek.',
    ],
    cta: 'Den Unterschied live sehen →',
  },
};

@Component({
  imports: [RouterLink],
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead" [innerHTML]="t().lead"></p>

    <section class="callout">
      <h3>{{ t().oneThread }}</h3>
      <p [innerHTML]="t().budget"></p>
      <div class="timeline" [attr.aria-label]="t().timeline">
        <div class="lane">
          <span class="lane-label"
            >{{ t().without }}<br /><small>{{ t().mainThread }}</small></span
          >
          <div class="lane-track">
            <i class="f"></i><i class="f"></i><b class="task wide">{{ t().heavyFrozen }}</b
            ><i class="f"></i><i class="f"></i>
          </div>
        </div>
        <div class="lane">
          <span class="lane-label"
            >{{ t().with }}<br /><small>{{ t().mainThread }}</small></span
          >
          <div class="lane-track">
            @for (f of frames; track $index) {
              <i class="f"></i>
            }
          </div>
        </div>
        <div class="lane">
          <span class="lane-label"
            ><br /><small>{{ t().workerThread }}</small></span
          >
          <div class="lane-track">
            <i class="gap"></i><b class="task worker wide">{{ t().heavy }}</b>
          </div>
        </div>
      </div>
      <p class="hint">{{ t().legend }}</p>
    </section>

    <div class="grid-2">
      <section class="card">
        <h3>{{ t().goodFits }}</h3>
        <ul>
          @for (item of t().good; track item) {
            <li>{{ item }}</li>
          }
        </ul>
      </section>
      <section class="card">
        <h3>{{ t().notWorth }}</h3>
        <ul>
          @for (item of t().bad; track item) {
            <li>{{ item }}</li>
          }
        </ul>
      </section>
    </div>

    <section class="callout">
      <h3>{{ t().howTitle }}</h3>
      <ol class="steps">
        @for (step of t().steps; track $index) {
          <li [innerHTML]="step"></li>
        }
      </ol>
      <pre><code>const client = workerManager.createClient(AppWorker);
await client.connect();
const primes = await client.call(w => w.countPrimes(3_000_000));</code></pre>
    </section>

    <a class="cta" [routerLink]="['/', lang(), 'heavy-work']">{{ t().cta }}</a>
  `,
})
export default class Why {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly frames = Array.from({ length: 14 });
}
