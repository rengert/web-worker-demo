import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `
    <h2>Why web workers?</h2>
    <p class="lead">
      Every browser tab has one main thread. It runs your JavaScript <em>and</em> draws the page. When your code is
      busy, the page cannot react. Web workers give you more threads, and this library makes using them feel like
      calling a normal Angular service.
    </p>

    <section class="callout">
      <h3>One thread, many jobs</h3>
      <p>
        At 60 fps the browser has <strong>16.7 ms</strong> per frame for your code, change detection, layout and paint.
        A task that takes longer than <strong>50 ms</strong> is a "long task": clicks, typing and animations wait until
        it is done.
      </p>
      <div class="timeline" aria-label="Timeline comparison">
        <div class="lane">
          <span class="lane-label">Without worker<br /><small>main thread</small></span>
          <div class="lane-track">
            <i class="f"></i><i class="f"></i><b class="task wide">heavy work (UI frozen)</b><i class="f"></i
            ><i class="f"></i>
          </div>
        </div>
        <div class="lane">
          <span class="lane-label">With worker<br /><small>main thread</small></span>
          <div class="lane-track">
            @for (f of frames; track $index) {
              <i class="f"></i>
            }
          </div>
        </div>
        <div class="lane">
          <span class="lane-label"><br /><small>worker thread</small></span>
          <div class="lane-track"><i class="gap"></i><b class="task worker wide">heavy work</b></div>
        </div>
      </div>
      <p class="hint">Green blocks are painted frames. Each gap in a lane is time the user is waiting.</p>
    </section>

    <div class="grid-2">
      <section class="card">
        <h3>Good fits</h3>
        <ul>
          <li>Parsing or transforming large JSON, CSV or Excel files</li>
          <li>Image, audio or PDF processing</li>
          <li>Search, filtering and sorting of big lists on the client</li>
          <li>Crypto, compression, diffing, simulations</li>
        </ul>
      </section>
      <section class="card">
        <h3>Not worth it</h3>
        <ul>
          <li>Anything that needs the DOM (workers have none)</li>
          <li>Short tasks: sending a message costs a little, too</li>
          <li>Waiting for HTTP: that is already asynchronous</li>
          <li>Passing huge objects back and forth on every call</li>
        </ul>
      </section>
    </div>

    <section class="callout">
      <h3>How it works with &#64;wbds/angular-web-worker</h3>
      <ol class="steps">
        <li>
          <strong>Write a class</strong> and mark it with <code>&#64;AngularWebWorker()</code>. Methods with
          <code>&#64;Callable()</code> can be called from the app, properties with <code>&#64;Accessable()</code> read
          and written, <code>&#64;Subscribable()</code> subjects observed.
        </li>
        <li><strong>Bootstrap it</strong> in a worker file with <code>bootstrapWorker(AppWorker)</code>.</li>
        <li>
          <strong>Call it</strong> from a component through a typed <code>WorkerClient</code>. Messages, ids and
          promises are handled for you.
        </li>
      </ol>
      <pre><code>const client = workerManager.createClient(AppWorker);
await client.connect();
const primes = await client.call(w => w.countPrimes(3_000_000));</code></pre>
    </section>

    <a class="cta" routerLink="/heavy-work">See the difference live &rarr;</a>
  `,
})
export default class Why {
  protected readonly frames = Array.from({ length: 14 });
}
