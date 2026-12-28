import { Component, computed, input, signal, viewChild } from '@angular/core';
import { FrameMeter, FrameStats, nextFrame } from '../frame-meter';
import { Lang } from '../i18n';
import { countPrimes } from '../primes';
import { injectAppWorker } from '../worker-client';

const LIMIT = 3_000_000;

type Where = 'main' | 'worker';
interface Run extends FrameStats {
  primes: number;
  ms: number;
}

const T = {
  en: {
    title: 'Heavy work: main thread vs. web worker',
    lead: (limit: string) =>
      `Both buttons do exactly the same thing: count the primes below ${limit}. The only difference is <em>where</em> the code runs. Watch the ball, the frame chart and the text field while the job is running.`,
    typing: 'Try typing here while a job is running…',
    sides: {
      main: {
        title: 'Main thread',
        button: 'Run on main thread',
        text: 'The loop runs right inside the component. Nothing else can happen until it returns.',
      },
      worker: {
        title: 'Web worker',
        button: 'Run in web worker',
        text: 'The loop runs in a background thread. The component only awaits a promise.',
      },
    },
    running: 'Running…',
    duration: 'Duration',
    longest: 'Longest frame',
    frozen: 'Frozen frames',
    frozenFor: (ms: number) => `The UI was frozen for ${ms} ms. No clicks, no typing, no animation.`,
    responsive: 'The UI stayed responsive the whole time.',
    failed: 'The run failed:',
    whatTitle: 'What is happening?',
    what: [
      "The browser runs your JavaScript, Angular's change detection, layout, painting and input handling on one single thread: the <strong>main thread</strong>. To show 60 frames per second it has about <strong>16.7 ms per frame</strong>. A function that runs for half a second simply does not give the browser a chance to draw anything in between, so the page freezes.",
      'A <strong>web worker</strong> is a second JavaScript thread without access to the DOM. The heavy loop runs there, the main thread only sends a message ("count primes up to N") and later receives the answer. In between it is free to animate, react to input and render. The total time stays about the same, but the user never notices it.',
    ],
  },
  de: {
    title: 'Schwere Arbeit: Main Thread gegen Web Worker',
    lead: (limit: string) =>
      `Beide Buttons machen genau dasselbe: Sie zählen die Primzahlen unter ${limit}. Der einzige Unterschied ist, <em>wo</em> der Code läuft. Achte während der Berechnung auf die Kugel, das Frame-Diagramm und das Textfeld.`,
    typing: 'Tipp hier etwas, während eine Berechnung läuft…',
    sides: {
      main: {
        title: 'Main Thread',
        button: 'Im Main Thread starten',
        text: 'Die Schleife läuft direkt in der Komponente. Bis sie fertig ist, passiert sonst nichts.',
      },
      worker: {
        title: 'Web Worker',
        button: 'Im Web Worker starten',
        text: 'Die Schleife läuft in einem Hintergrund-Thread. Die Komponente wartet nur auf ein Promise.',
      },
    },
    running: 'Läuft…',
    duration: 'Dauer',
    longest: 'Längster Frame',
    frozen: 'Eingefrorene Frames',
    frozenFor: (ms: number) => `Die UI war ${ms} ms eingefroren. Keine Klicks, keine Eingaben, keine Animation.`,
    responsive: 'Die UI hat die ganze Zeit reagiert.',
    failed: 'Der Lauf ist fehlgeschlagen:',
    whatTitle: 'Was passiert hier?',
    what: [
      'Der Browser führt dein JavaScript, Angulars Change Detection, Layout, Zeichnen und Eingaben auf einem einzigen Thread aus: dem <strong>Main Thread</strong>. Für 60 Bilder pro Sekunde hat er etwa <strong>16,7 ms pro Frame</strong>. Eine Funktion, die eine halbe Sekunde läuft, lässt dem Browser keine Chance, zwischendurch etwas zu zeichnen. Die Seite friert ein.',
      'Ein <strong>Web Worker</strong> ist ein zweiter JavaScript-Thread ohne Zugriff auf das DOM. Die schwere Schleife läuft dort, der Main Thread schickt nur eine Nachricht („zähle Primzahlen bis N“) und bekommt später die Antwort. Dazwischen kann er animieren, auf Eingaben reagieren und zeichnen. Die Gesamtzeit bleibt etwa gleich, aber der Nutzer merkt nichts davon.',
    ],
  },
};

@Component({
  imports: [FrameMeter],
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead" [innerHTML]="t().lead(limit.toLocaleString(lang()))"></p>

    <app-frame-meter [lang]="lang()" />
    <input class="typing" [placeholder]="t().typing" />

    <div class="versus side-by-side">
      @for (where of sides; track where) {
        @let side = t().sides[where];
        <section class="card" [class.worker]="where === 'worker'" [class.running]="running() === where">
          <h3>{{ side.title }}</h3>
          <p class="side-text">{{ side.text }}</p>
          <button (click)="run(where)" [disabled]="running()">
            {{ running() === where ? t().running : side.button }}
          </button>
          @if (runs()[where]; as r) {
            <dl class="stats">
              <div>
                <dt>{{ t().duration }}</dt>
                <dd>{{ r.ms }} ms</dd>
              </div>
              <div>
                <dt>{{ t().longest }}</dt>
                <dd [class.bad]="r.longestFrame >= 50">{{ r.longestFrame }} ms</dd>
              </div>
              <div>
                <dt>{{ t().frozen }}</dt>
                <dd [class.bad]="r.jankyFrames > 0">{{ r.jankyFrames }}</dd>
              </div>
            </dl>
            <p class="verdict">{{ r.longestFrame >= 50 ? t().frozenFor(r.longestFrame) : t().responsive }}</p>
          }
        </section>
      }
    </div>
    @if (error()) {
      <p class="error">{{ t().failed }} {{ error() }}</p>
    }

    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      @for (p of t().what; track $index) {
        <p [innerHTML]="p"></p>
      }
      <pre><code>// main thread
const primes = await client.call(w => w.countPrimes({{ limit }}));

// worker (app-worker.ts)
&#64;Callable() countPrimes(limit: number) {{ '{' }} return countPrimes(limit); {{ '}' }}</code></pre>
    </section>
  `,
})
export default class HeavyWork {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly limit = LIMIT;
  protected readonly sides: Where[] = ['main', 'worker'];
  protected readonly running = signal<Where | undefined>(undefined);
  protected readonly runs = signal<Partial<Record<Where, Run>>>({});
  protected readonly error = signal('');
  private readonly meter = viewChild.required(FrameMeter);
  private readonly client = injectAppWorker();

  protected async run(where: Where): Promise<void> {
    this.running.set(where);
    this.error.set('');
    try {
      if (where === 'worker') await this.client.connect();
      // Let the "Running…" state render before the main thread may block.
      await nextFrame();
      this.meter().startRecording();
      const start = performance.now();
      const primes = where === 'main' ? countPrimes(LIMIT) : await this.client.call(w => w.countPrimes(LIMIT));
      const ms = Math.round(performance.now() - start);
      // The frozen frame is only measured once the browser gets to paint again.
      await nextFrame();
      this.runs.update(runs => ({ ...runs, [where]: { primes, ms, ...this.meter().stopRecording() } }));
    } catch (error) {
      this.meter().stopRecording();
      this.error.set((error as Error)?.message ?? JSON.stringify(error));
    } finally {
      this.running.set(undefined);
    }
  }
}
