import { afterNextRender, Component, computed, input, signal } from '@angular/core';
import { Lang } from '../i18n';
import { injectAppWorker } from '../worker-client';

const LIMIT = 2_000_000;

interface Job {
  lane: number;
  start: number;
  end: number;
}
type Kind = 'sequential' | 'parallel';
interface Run {
  kind: Kind;
  ms: number;
  jobs: Job[];
}

const T = {
  en: {
    title: 'Parallel workers',
    lead: (cores: string) =>
      `One worker is one extra thread. Create several clients and your app can use several CPU cores at the same time. This device reports <strong>${cores}</strong> logical cores.`,
    sequential: '1 worker, 4 jobs in a row',
    parallel: '4 workers in parallel',
    whatTitle: 'What is happening?',
    what: (limit: string) => [
      `Each job counts the primes below ${limit}. With one worker the jobs queue up, because a worker, like the main thread, only does one thing at a time. With four workers the operating system can spread them across four cores and the total time drops, as long as the device has enough cores. Bars on the same horizontal scale make the difference easy to see.`,
      'Every worker costs memory and start-up time, so do not create one per click. A small, fixed pool (for example <code>navigator.hardwareConcurrency - 1</code>) is usually the sweet spot.',
    ],
  },
  de: {
    title: 'Parallele Worker',
    lead: (cores: string) =>
      `Ein Worker ist ein zusätzlicher Thread. Mit mehreren Clients nutzt deine App mehrere CPU-Kerne gleichzeitig. Dieses Gerät meldet <strong>${cores}</strong> logische Kerne.`,
    sequential: '1 Worker, 4 Aufgaben nacheinander',
    parallel: '4 Worker parallel',
    whatTitle: 'Was passiert hier?',
    what: (limit: string) => [
      `Jede Aufgabe zählt die Primzahlen unter ${limit}. Mit einem Worker stehen die Aufgaben Schlange, denn ein Worker erledigt wie der Main Thread immer nur eine Sache auf einmal. Mit vier Workern kann das Betriebssystem sie auf vier Kerne verteilen und die Gesamtzeit sinkt, sofern das Gerät genug Kerne hat. Die Balken haben denselben Maßstab, so sieht man den Unterschied sofort.`,
      'Jeder Worker kostet Speicher und Startzeit, also erzeuge nicht bei jedem Klick einen neuen. Ein kleiner, fester Pool (zum Beispiel <code>navigator.hardwareConcurrency - 1</code>) ist meist der beste Kompromiss.',
    ],
  },
};

@Component({
  template: `
    <h2>{{ t().title }}</h2>
    <p class="lead" [innerHTML]="t().lead(cores())"></p>

    <button (click)="runSequential()" [disabled]="busy()">{{ t().sequential }}</button>
    <button (click)="runParallel()" [disabled]="busy()">{{ t().parallel }}</button>

    @for (run of runs(); track run.kind) {
      <section class="card gantt">
        <h3>
          {{ t()[run.kind] }} <span class="badge">{{ run.ms }} ms</span>
        </h3>
        @for (lane of lanes(run); track lane) {
          <div class="lane">
            <span class="lane-label">Worker {{ lane + 1 }}</span>
            <div class="lane-track">
              @for (job of run.jobs; track $index) {
                @if (job.lane === lane) {
                  <b
                    class="task worker"
                    [style.left.%]="(job.start / scale()) * 100"
                    [style.width.%]="((job.end - job.start) / scale()) * 100"
                    >{{ job.end - job.start }} ms</b
                  >
                }
              }
            </div>
          </div>
        }
      </section>
    }

    <section class="callout">
      <h3>{{ t().whatTitle }}</h3>
      @for (p of t().what(limit.toLocaleString(lang())); track $index) {
        <p [innerHTML]="p"></p>
      }
    </section>
  `,
})
export default class Parallel {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly limit = LIMIT;
  // Read in the browser only, the prerendered page must not show the build machine's cores.
  protected readonly cores = signal('?');
  protected readonly runs = signal<Run[]>([]);
  protected readonly busy = signal(false);
  protected readonly scale = computed(() => Math.max(1, ...this.runs().map(r => r.ms)));
  private readonly clients = [injectAppWorker(), injectAppWorker(), injectAppWorker(), injectAppWorker()];

  constructor() {
    afterNextRender(() => this.cores.set(String(navigator.hardwareConcurrency ?? '?')));
  }

  protected lanes(run: Run): number[] {
    return [...new Set(run.jobs.map(j => j.lane))].sort();
  }

  protected runSequential(): Promise<void> {
    return this.measure('sequential', async job => {
      const [client] = this.clients;
      await client.connect();
      for (let i = 0; i < 4; i++) await job(0, () => client.call(w => w.countPrimes(LIMIT)));
    });
  }

  protected runParallel(): Promise<void> {
    return this.measure('parallel', async job => {
      await Promise.all(this.clients.map(c => c.connect()));
      await Promise.all(this.clients.map((c, i) => job(i, () => c.call(w => w.countPrimes(LIMIT)))));
    });
  }

  private async measure(
    kind: Kind,
    work: (job: (lane: number, fn: () => Promise<unknown>) => Promise<void>) => Promise<void>
  ): Promise<void> {
    this.busy.set(true);
    const jobs: Job[] = [];
    const start = performance.now();
    try {
      await work(async (lane, fn) => {
        const jobStart = Math.round(performance.now() - start);
        await fn();
        jobs.push({ lane, start: jobStart, end: Math.round(performance.now() - start) });
      });
      const run = { kind, ms: Math.round(performance.now() - start), jobs };
      this.runs.update(runs => [...runs.filter(r => r.kind !== kind), run]);
    } finally {
      this.busy.set(false);
    }
  }
}
