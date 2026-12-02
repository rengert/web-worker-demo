import { Component, signal, viewChild } from '@angular/core';
import { FrameMeter, FrameStats, nextFrame } from '../frame-meter';
import { countPrimes } from '../primes';
import { injectAppWorker } from '../worker-client';

const LIMIT = 3_000_000;

type Where = 'main' | 'worker';
interface Run extends FrameStats {
  primes: number;
  ms: number;
}

@Component({
  imports: [FrameMeter],
  template: `
    <h2>Heavy work: main thread vs. web worker</h2>
    <p class="lead">
      Both buttons do exactly the same thing: count the primes below {{ limit.toLocaleString() }}. The only difference
      is <em>where</em> the code runs. Watch the ball, the frame chart and the text field while the job is running.
    </p>

    <app-frame-meter />
    <input class="typing" placeholder="Try typing here while a job is running…" />

    <div class="versus">
      @for (side of sides; track side.where) {
        <section class="card" [class.worker]="side.where === 'worker'" [class.running]="running() === side.where">
          <h3>{{ side.title }}</h3>
          <p>{{ side.text }}</p>
          <button (click)="run(side.where)" [disabled]="running()">
            {{ running() === side.where ? 'Running…' : 'Run ' + side.button }}
          </button>
          @if (runs()[side.where]; as r) {
            <dl class="stats">
              <div>
                <dt>Duration</dt>
                <dd>{{ r.ms }} ms</dd>
              </div>
              <div>
                <dt>Longest frame</dt>
                <dd [class.bad]="r.longestFrame >= 50">{{ r.longestFrame }} ms</dd>
              </div>
              <div>
                <dt>Frozen frames</dt>
                <dd [class.bad]="r.jankyFrames > 0">{{ r.jankyFrames }}</dd>
              </div>
            </dl>
            <p class="verdict">
              {{
                r.longestFrame >= 50
                  ? 'The UI was frozen for ' + r.longestFrame + ' ms. No clicks, no typing, no animation.'
                  : 'The UI stayed responsive the whole time.'
              }}
            </p>
          }
        </section>
      }
    </div>
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    <section class="callout">
      <h3>What is happening?</h3>
      <p>
        The browser runs your JavaScript, Angular's change detection, layout, painting and input handling on one single
        thread: the <strong>main thread</strong>. To show 60 frames per second it has about
        <strong>16.7 ms per frame</strong>. A function that runs for half a second simply does not give the browser a
        chance to draw anything in between, so the page freezes.
      </p>
      <p>
        A <strong>web worker</strong> is a second JavaScript thread without access to the DOM. The heavy loop runs
        there, the main thread only sends a message ("count primes up to N") and later receives the answer. In between
        it is free to animate, react to input and render. The total time stays about the same, but the user never
        notices it.
      </p>
      <pre><code>// main thread
const primes = await client.call(w => w.countPrimes({{ limit }}));

// worker (app-worker.ts)
&#64;Callable() countPrimes(limit: number) {{ '{' }} return countPrimes(limit); {{ '}' }}</code></pre>
    </section>
  `,
})
export default class HeavyWork {
  protected readonly limit = LIMIT;
  protected readonly sides = [
    {
      where: 'main' as const,
      title: 'Main thread',
      button: 'on main thread',
      text: 'The loop runs right inside the component. Nothing else can happen until it returns.',
    },
    {
      where: 'worker' as const,
      title: 'Web worker',
      button: 'in web worker',
      text: 'The loop runs in a background thread. The component only awaits a promise.',
    },
  ];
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
      this.error.set(`The run failed: ${(error as Error)?.message ?? JSON.stringify(error)}`);
    } finally {
      this.running.set(undefined);
    }
  }
}
