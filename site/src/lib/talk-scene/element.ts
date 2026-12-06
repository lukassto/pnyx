import { SCRIPT } from '../../data/talk-script.ts';
import { notify } from '../toast.ts';
import { StageFrames } from './frames.ts';
import { collectTurns, q } from './dom.ts';
import type { TurnNodes } from './dom.ts';
import { paintComposer, paintStrip, paintTranscript } from './paint.ts';
import { stateAt } from './state.ts';
import type { SceneState } from './state.ts';
import { compile } from './timeline.ts';

const TIMELINE = compile(SCRIPT);
const READY_TIMEOUT_MS = 4000;
const SCROLL_PAD = 6;


/**
 * Replays the script of `data/talk-script.ts`. The picture is a pure function of time
 * (`stateAt`), so the same code runs live, paused, in a reduced-motion browser (the finished
 * state) and in seek mode for frame capture (`?t=<ms>`).
 */
export class TalkSceneElement extends HTMLElement {
  private turns: TurnNodes[] = [];
  private frames!: StageFrames;
  private offsets: number[] = [];
  private cache = new Map<string, string>();
  private time = 0;
  private lastNow = 0;
  private running = false;
  private visible = false;
  private started = false;
  private seekMode = false;
  private reduced = false;
  private raf = 0;
  private pauseBtn!: HTMLButtonElement;
  private replayBtn!: HTMLButtonElement;
  private pausedByUser = false;
  private wraps = 0;
  private still = false;
  private fadeInFirst = false;

  connectedCallback(): void {
    this.turns = collectTurns(this);
    this.frames = new StageFrames(this);
    this.pauseBtn = q(this, '[data-act="pause"]') as HTMLButtonElement;
    this.replayBtn = q(this, '[data-act="replay"]') as HTMLButtonElement;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const params = new URLSearchParams(window.location.search);
    const seek = params.get('t');
    this.still = params.has('still');
    this.fadeInFirst = params.has('loop');
    this.seekMode = seek !== null;
    this.removeAttribute('data-no-js');
    this.dataset.js = 'true';

    this.pauseBtn.addEventListener('click', () => { this.togglePause(); });
    this.replayBtn.addEventListener('click', () => { this.replay(); });
    new ResizeObserver(() => { this.measure(); this.render(); }).observe(q(this, '[data-viewport]'));

    if (this.seekMode) {
      this.loadFrames(true);
      this.time = seek === 'end' ? TIMELINE.total : Number(seek) || 0;
      this.expose();
      void this.frames.whenReady().then(() => { this.render(); this.dataset.ready = 'true'; });
      return;
    }
    if (this.reduced) {
      this.time = TIMELINE.total;
      this.render();
      this.lazyLoad(() => { this.loadFrames(false); });
      return;
    }
    this.time = 0;
    this.render();
    this.lazyLoad(() => { this.start(); });
  }

  disconnectedCallback(): void {
    cancelAnimationFrame(this.raf);
  }

  /** Waits until the element is on screen once, then runs `action`. */
  private lazyLoad(action: () => void): void {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        this.visible = entry.isIntersecting;
        if (this.visible && !this.started) {
          this.started = true;
          action();
        }
        this.syncRunning();
      }
    }, { threshold: 0.25 });
    observer.observe(this);
  }

  private start(): void {
    this.loadFrames(false);
    void Promise.race([this.frames.whenReady(), new Promise<void>((resolve) => window.setTimeout(resolve, READY_TIMEOUT_MS))]).then(() => {
      this.pausedByUser = false;
      this.lastNow = performance.now();
      this.setRunning(true);
    });
  }

  private loadFrames(seek: boolean): void {
    this.frames.load(seek, () => {
      if (!this.running) this.render();
    });
  }

  private expose(): void {
    (window as unknown as { pnyxScene: unknown }).pnyxScene = {
      total: TIMELINE.total,
      loop: TIMELINE.loop,
      still: (on: boolean): void => { this.still = on; this.render(); },
      seek: async (ms: number): Promise<void> => {
        this.time = ms;
        this.frames.settle = 0;
        this.render();
        await new Promise<void>((resolve) => { requestAnimationFrame(() => { requestAnimationFrame(() => { resolve(); }); }); });
        if (this.frames.settle > 0) await new Promise<void>((resolve) => { window.setTimeout(resolve, this.frames.settle); });
      },
    };
  }

  // Clock
  private syncRunning(): void {
    if (!this.started || this.seekMode) return;
    const shouldRun = this.visible && !this.pausedByUser && this.time < TIMELINE.loop;
    if (shouldRun && !this.running && this.canPlay()) this.setRunning(true);
    else if (!this.visible && this.running) this.setRunning(false);
  }

  private canPlay(): boolean {
    return !this.reduced || this.playingOnce;
  }

  private playingOnce = false;

  private setRunning(on: boolean): void {
    this.running = on;
    this.pauseBtn.disabled = !on && !this.pausedByUser;
    this.pauseBtn.textContent = this.pausedByUser ? 'Play' : 'Pause';
    this.pauseBtn.setAttribute('aria-pressed', String(this.pausedByUser));
    cancelAnimationFrame(this.raf);
    if (on) {
      this.lastNow = performance.now();
      this.raf = requestAnimationFrame((now) => { this.tick(now); });
    }
  }

  private tick(now: number): void {
    const dt = Math.min(100, now - this.lastNow);
    this.lastNow = now;
    this.time += dt;
    if (this.time >= TIMELINE.loop) {
      if (this.reduced) {
        this.time = TIMELINE.total;
        this.playingOnce = false;
        this.setRunning(false);
        this.render();
        return;
      }
      this.time = 0;
      this.frames.resetBuilds();
      this.wraps += 1;
    }
    this.render();
    if (this.running) this.raf = requestAnimationFrame((n) => { this.tick(n); });
  }

  private togglePause(): void {
    this.pausedByUser = !this.pausedByUser;
    if (this.pausedByUser) {
      this.setRunning(false);
      notify('Replay paused');
    } else {
      this.setRunning(true);
      notify('Replay resumed');
    }
  }

  private replay(): void {
    this.time = 0;
    this.frames.resetBuilds();
    this.pausedByUser = false;
    this.playingOnce = this.reduced;
    if (!this.started) { this.started = true; this.loadFrames(false); }
    this.render();
    this.setRunning(true);
    notify('Replay restarted');
  }

  // Drawing
  private measure(): void {
    const viewport = q(this, '[data-viewport]');
    const track = q(this, '[data-track]');
    const height = viewport.clientHeight;
    this.offsets = this.turns.map((turn) => Math.max(0, turn.root.offsetTop + turn.root.offsetHeight + SCROLL_PAD - height));
    track.style.transform = '';
  }

  private render(at: number = this.time, still = this.still || (this.reduced && !this.running)): void {
    if (this.offsets.length === 0) this.measure();
    const state = stateAt(TIMELINE, at, { still, fadeIn: this.wraps > 0 || this.fadeInFirst });
    paintTranscript({ host: this, turns: this.turns, offsets: this.offsets, timeline: TIMELINE, cache: this.cache }, state);
    paintComposer(this, TIMELINE, state);
    this.paintStage(state);
    paintStrip(this, state);
    this.style.setProperty('--tk-fade', String(state.fade));
    q(this, '.tk-grid').style.opacity = state.fade < 1 ? String(state.fade) : '';
  }

  private paintStage(state: SceneState): void {
    // A browser that asks for reduced motion shows no builds: the same deck without them is used.
    const layers = this.reduced ? { ...state.stage.layers, b1: { ...state.stage.layers.b2, step: 0 }, b2: { ...state.stage.layers.b2, opacity: 0 } } : state.stage.layers;
    for (const [key, frame] of this.frames.stages) {
      const layer = layers[key];
      frame.style.opacity = layer.opacity.toFixed(3);
      frame.style.zIndex = String(layer.z);
      frame.style.visibility = layer.opacity > 0 ? 'visible' : 'hidden';
      if (layer.slide) this.frames.goTo(key, layer.slide, layer.step);
    }
    q(this, '[data-empty]').style.opacity = state.stage.empty.toFixed(3);
    q(this, '[data-theme-a]').style.opacity = (1 - state.stage.themeMix).toFixed(3);
    q(this, '[data-theme-b]').style.opacity = state.stage.themeMix.toFixed(3);
    q(this, '[data-count]').textContent = state.stage.slideCount > 0 ? `${state.stage.slideNo} / ${state.stage.slideCount}` : '';
  }
}
