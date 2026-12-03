import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Lang } from './i18n';

const HISTORY = 180;

const T = {
  en: {
    last: 'last frame',
    chart: 'Frame times of the last three seconds',
    ok: 'smooth',
    warn: 'stutter',
    bad: 'frozen',
  },
  de: {
    last: 'letzter Frame',
    chart: 'Frame-Zeiten der letzten drei Sekunden',
    ok: 'flüssig',
    warn: 'ruckelt',
    bad: 'eingefroren',
  },
};

export interface FrameStats {
  /** Longest gap between two animation frames, in ms. */
  longestFrame: number;
  /** Frames that took longer than 50 ms (what browsers count as a "long task"). */
  jankyFrames: number;
}

/**
 * Waits until the browser has painted the next frame.
 * The timeout covers hidden tabs, where requestAnimationFrame does not fire.
 */
export const nextFrame = () =>
  new Promise(resolve => {
    requestAnimationFrame(resolve);
    setTimeout(resolve, 200);
  });

/**
 * A JavaScript-driven animation plus a live frame-time chart.
 * Both run on the main thread, so they freeze whenever the main thread is busy.
 * (A CSS animation would keep running on the compositor and hide the problem.)
 */
@Component({
  selector: 'app-frame-meter',
  template: `
    <div class="stage">
      <div class="track"><div #ball class="ball"></div></div>
      <div class="fps" [class.bad]="fps() < 30">
        <strong>{{ fps() }}</strong> fps
        <small>{{ t().last }} {{ lastFrame() }} ms</small>
      </div>
    </div>
    <canvas #chart class="chart" [attr.aria-label]="t().chart"></canvas>
    <div class="legend">
      <span class="ok">&lt; 20 ms {{ t().ok }}</span
      ><span class="warn">&lt; 50 ms {{ t().warn }}</span
      ><span class="bad">&ge; 50 ms {{ t().bad }}</span>
    </div>
  `,
})
export class FrameMeter {
  readonly lang = input<Lang>('en');
  protected readonly t = computed(() => T[this.lang()]);
  protected readonly fps = signal(60);
  protected readonly lastFrame = signal(16);
  private readonly ball = viewChild.required<ElementRef<HTMLElement>>('ball');
  private readonly chart = viewChild.required<ElementRef<HTMLCanvasElement>>('chart');
  private readonly frames: number[] = [];
  private recording: FrameStats | undefined;

  constructor() {
    let frame = 0;
    const destroyRef = inject(DestroyRef);
    // Browser only: during prerendering there is no requestAnimationFrame.
    afterNextRender(() => {
      destroyRef.onDestroy(() => cancelAnimationFrame(frame));
      let last = performance.now();
      let fpsCount = 0;
      let fpsStart = last;
      const tick = (now: number) => {
        const dt = now - last;
        last = now;
        this.frames.push(dt);
        if (this.frames.length > HISTORY) this.frames.shift();
        if (this.recording) {
          this.recording.longestFrame = Math.max(this.recording.longestFrame, dt);
          if (dt >= 50) this.recording.jankyFrames++;
        }
        fpsCount++;
        if (now - fpsStart >= 250 || dt >= 250) {
          this.fps.set(Math.round((fpsCount * 1000) / (now - fpsStart)));
          this.lastFrame.set(Math.round(dt));
          fpsCount = 0;
          fpsStart = now;
        }
        // Position depends on time, so after a freeze the ball visibly jumps.
        const x = (Math.sin(now / 400) + 1) / 2;
        this.ball().nativeElement.style.left = `calc(${x * 100}% - ${x * 1.5}rem)`;
        this.draw();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
  }

  startRecording(): void {
    this.recording = { longestFrame: 0, jankyFrames: 0 };
  }

  stopRecording(): FrameStats {
    const stats = this.recording ?? { longestFrame: 0, jankyFrames: 0 };
    this.recording = undefined;
    return { longestFrame: Math.round(stats.longestFrame), jankyFrames: stats.jankyFrames };
  }

  private draw(): void {
    const canvas = this.chart().nativeElement;
    const dpr = devicePixelRatio || 1;
    const width = canvas.clientWidth * dpr;
    const height = canvas.clientHeight * dpr;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const barWidth = width / HISTORY;
    // 100 ms fills the chart; longer frames are clipped.
    const scale = height / 100;
    this.frames.forEach((dt, i) => {
      ctx.fillStyle = dt < 20 ? '#34d399' : dt < 50 ? '#fbbf24' : '#f87171';
      const h = Math.max(1, Math.min(dt, 100) * scale);
      ctx.fillRect(width - (this.frames.length - i) * barWidth, height - h, Math.max(1, barWidth - dpr), h);
    });
    // The 16.7 ms budget for 60 fps.
    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.fillRect(0, height - 16.7 * scale, width, dpr);
  }
}
