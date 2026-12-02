import { Component, computed, signal } from '@angular/core';
import { injectAppWorker } from '../worker-client';

const LIMIT = 2_000_000;

interface Job {
  lane: number;
  start: number;
  end: number;
}
interface Run {
  label: string;
  ms: number;
  jobs: Job[];
}

@Component({
  template: `
    <h2>Parallel workers</h2>
    <p class="lead">
      One worker is one extra thread. Create several clients and your app can use several CPU cores at the same time.
      This device reports <strong>{{ cores }}</strong> logical cores.
    </p>

    <button (click)="runSequential()" [disabled]="busy()">1 worker, 4 jobs in a row</button>
    <button (click)="runParallel()" [disabled]="busy()">4 workers in parallel</button>

    @for (run of runs(); track run.label) {
      <section class="card gantt">
        <h3>
          {{ run.label }} <span class="badge">{{ run.ms }} ms</span>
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
      <h3>What is happening?</h3>
      <p>
        Each job counts the primes below {{ limit.toLocaleString() }}. With one worker the jobs queue up, because a
        worker, like the main thread, only does one thing at a time. With four workers the operating system can spread
        them across four cores and the total time drops, as long as the device has enough cores. Bars on the same
        horizontal scale make the difference easy to see.
      </p>
      <p>
        Every worker costs memory and start-up time, so do not create one per click. A small, fixed pool (for example
        <code>navigator.hardwareConcurrency - 1</code>) is usually the sweet spot.
      </p>
    </section>
  `,
})
export default class Parallel {
  protected readonly limit = LIMIT;
  protected readonly cores = navigator.hardwareConcurrency ?? '?';
  protected readonly runs = signal<Run[]>([]);
  protected readonly busy = signal(false);
  protected readonly scale = computed(() => Math.max(1, ...this.runs().map(r => r.ms)));
  private readonly clients = [injectAppWorker(), injectAppWorker(), injectAppWorker(), injectAppWorker()];

  protected lanes(run: Run): number[] {
    return [...new Set(run.jobs.map(j => j.lane))].sort();
  }

  protected runSequential(): Promise<void> {
    return this.measure('1 worker, 4 jobs in a row', async job => {
      const [client] = this.clients;
      await client.connect();
      for (let i = 0; i < 4; i++) await job(0, () => client.call(w => w.countPrimes(LIMIT)));
    });
  }

  protected runParallel(): Promise<void> {
    return this.measure('4 workers in parallel', async job => {
      await Promise.all(this.clients.map(c => c.connect()));
      await Promise.all(this.clients.map((c, i) => job(i, () => c.call(w => w.countPrimes(LIMIT)))));
    });
  }

  private async measure(
    label: string,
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
      const run = { label, ms: Math.round(performance.now() - start), jobs };
      this.runs.update(runs => [...runs.filter(r => r.label !== label), run]);
    } finally {
      this.busy.set(false);
    }
  }
}
