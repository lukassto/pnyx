import { SLIDE_ORDER } from '../../data/scene-deck.ts';
import type { StageKey } from '../../data/scene-deck.ts';

const FRAME_QUERY = 'mode=deck&hide=ui';
/** The stage deck whose slide builds up step by step. */
const BUILD_STAGE: StageKey = 'b2';
/** Entrance animation and build transitions need this long to settle before a frame is captured. */
const SETTLE_MS = 1500;

/** A frame of the scene is a real rendered page. Its slide is chosen through the address hash. */
const slideList = (key: StageKey): readonly string[] =>
  key === 'b1' || key === 'b2' ? SLIDE_ORDER : SLIDE_ORDER.filter((s) => s !== 'roadmap');

/** The iframes of the scene: the stage decks and the thumbnails, and how they are driven. */
export class StageFrames {
  readonly stages = new Map<StageKey, HTMLIFrameElement>();
  readonly thumbs: HTMLIFrameElement[];
  /** How long a capture has to wait after the last change of a build stage. */
  settle = 0;
  private readonly hashes = new Map<StageKey, string>();
  private readonly steps = new Map<StageKey, number>();

  constructor(host: ParentNode) {
    for (const frame of host.querySelectorAll<HTMLIFrameElement>('[data-stage]'))
      this.stages.set(frame.dataset.stage as StageKey, frame);
    this.thumbs = [...host.querySelectorAll<HTMLIFrameElement>('[data-thumb]')];
  }

  private all(): HTMLIFrameElement[] {
    return [...this.stages.values(), ...this.thumbs];
  }

  /** Points every frame at its page. `onLoad` runs when one has loaded. */
  load(seek: boolean, onLoad: () => void): void {
    for (const frame of this.all()) {
      if (frame.dataset.loaded) continue;
      const src = frame.dataset.src;
      if (!src) continue;
      const isThumb = frame.hasAttribute('data-thumb');
      // Static pages show every build step at once, so the deck with builds is never static.
      const still = isThumb || (seek && frame.dataset.stage !== BUILD_STAGE);
      frame.addEventListener(
        'load',
        () => {
          frame.dataset.loaded = 'true';
          onLoad();
        },
        { once: true },
      );
      frame.src = `${src}?${FRAME_QUERY}${still ? '&static' : ''}#1`;
    }
  }

  whenReady(): Promise<void> {
    const frames = this.all();
    return new Promise((resolve) => {
      const check = (): void => {
        if (frames.every((f) => f.dataset.loaded === 'true')) resolve();
        else window.setTimeout(check, 40);
      };
      check();
    });
  }

  /** A deck with builds cannot step back through the address, so it is loaded again for the next loop. */
  resetBuilds(): void {
    const frame = this.stages.get(BUILD_STAGE);
    if (!frame?.dataset.src) return;
    this.hashes.delete(BUILD_STAGE);
    this.steps.delete(BUILD_STAGE);
    frame.src = `${frame.dataset.src}?${FRAME_QUERY}#1`;
  }

  goTo(key: StageKey, slide: string, step: number): void {
    const hash = `#${slideList(key).indexOf(slide) + 1}`;
    const frame = this.stages.get(key);
    const win = frame?.contentWindow;
    if (!frame || !win || frame.dataset.loaded !== 'true') return;
    if (this.hashes.get(key) !== hash) {
      this.hashes.set(key, hash);
      this.steps.set(key, 0);
      if (key === BUILD_STAGE) this.settle = SETTLE_MS;
      try {
        win.location.hash = hash;
      } catch {
        /* a frame that is not same-origin keeps its slide */
      }
      window.setTimeout(() => {
        this.pressTo(key, step);
      }, 80);
      return;
    }
    this.pressTo(key, step);
  }

  /** Build steps are advanced the way a person does it: the arrow key, sent to the real page. */
  private pressTo(key: StageKey, step: number): void {
    const win = this.stages.get(key)?.contentWindow;
    if (!win) return;
    for (let at = this.steps.get(key) ?? 0; at < step; at += 1) {
      try {
        win.document.dispatchEvent(
          new (win as unknown as typeof window).KeyboardEvent('keydown', {
            key: 'ArrowRight',
            bubbles: true,
          }),
        );
      } catch {
        return;
      }
      this.steps.set(key, at + 1);
      if (key === BUILD_STAGE) this.settle = SETTLE_MS;
    }
  }
}
