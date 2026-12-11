import { calm } from '../calm-frames.ts';
import { notify } from '../toast.ts';

const READY_MS = 6000;
/** The presenter page is laid out for a window this size and scaled down to its pane. Phones use the split view at the real screen width. */
const WINDOW = { w: 1040, h: 660 } as const;
const COMPACT_QUERY = '(max-width: 52rem)';

/**
 * The two real pages of a rendered deck side by side: the deck and the speaker page. Both are
 * same-origin, so the runtime's own BroadcastChannel sync works between them. The editor changes
 * their look by setting `--pnx-*` custom properties on their root elements.
 */
export class LiveDemoElement extends HTMLElement {
  private applied = new Set<string>();
  private vars: Record<string, string> = {};
  private deck!: HTMLIFrameElement;
  private notes!: HTMLIFrameElement;

  connectedCallback(): void {
    this.deck = this.frame('deck');
    this.notes = this.frame('notes');
    // On a phone one frame is enough: the split view of the presenter page shows the slide and the notes.
    if (window.matchMedia(COMPACT_QUERY).matches) this.notes.src = this.notesUrl(this.dataset.current ?? '');
    for (const frame of [this.deck, this.notes]) {
      frame.addEventListener('load', () => { this.paint(frame); });
      this.paint(frame);
    }
    this.querySelector('[data-act="speaker"]')?.addEventListener('click', () => {
      window.open(this.notes.src, '_blank', 'noopener');
      notify('Speaker window opened in a new tab. It follows the deck.');
    });
    this.querySelector('[data-act="reload"]')?.addEventListener('click', () => { this.show(this.dataset.current ?? '', true); });
    this.fitPresenter();
    window.setTimeout(() => { this.checkReady(); }, READY_MS);
  }

  private frame(name: string): HTMLIFrameElement {
    const found = this.querySelector<HTMLIFrameElement>(`[data-frame="${name}"]`);
    if (!found) throw new Error(`live-demo needs an iframe marked data-frame="${name}"`);
    return found;
  }

  private fitPresenter(): void {
    const box = this.querySelector<HTMLElement>('.live-scale');
    if (!box) return;
    const fit = (): void => {
      if (window.matchMedia(COMPACT_QUERY).matches) {
        // Phones: the split view of the presenter page at the real width of the screen, no scaling.
        this.style.setProperty('--vw', '100%');
        this.style.setProperty('--vh', '42rem');
        this.style.setProperty('--s', '1');
        return;
      }
      this.style.setProperty('--vw', `${WINDOW.w}px`);
      this.style.setProperty('--vh', `${WINDOW.h}px`);
      this.style.setProperty('--s', String(box.clientWidth / WINDOW.w));
    };
    fit();
    new ResizeObserver(fit).observe(box);
  }

  /** The presenter page opens in the view that fits the screen. */
  private notesUrl(id: string): string {
    const mode = window.matchMedia(COMPACT_QUERY).matches ? 'split' : 'presenter';
    return `${this.dataset.base ?? ''}/live/${id}/notes.html?mode=${mode}`;
  }

  get current(): string {
    return this.dataset.current ?? '';
  }

  /** Loads another rendered variant and keeps the slide the deck was on. */
  show(id: string, force = false): void {
    if (id === this.dataset.current && !force) return;
    const hash = this.deck.contentWindow?.location.hash ?? '';
    const base = this.dataset.base ?? '';
    this.dataset.current = id;
    this.deck.src = `${base}/live/${id}/index.html?mode=deck${hash}`;
    this.notes.src = this.notesUrl(id);
    this.style.setProperty('--ratio', this.dataset.ratio ?? '16 / 9');
  }

  setRatio(aspect: string): void {
    // A fill deck takes the shape of its frame, so the frame keeps the default shape.
    this.dataset.ratio = aspect === 'fill' ? '16 / 9' : aspect.replace(':', ' / ');
    this.style.setProperty('--ratio', this.dataset.ratio);
  }

  setVars(vars: Record<string, string>): void {
    this.vars = vars;
    for (const frame of [this.deck, this.notes]) this.paint(frame);
  }

  private paint(frame: HTMLIFrameElement): void {
    const doc = frame.contentDocument;
    const root = doc?.documentElement;
    if (!doc || !root) return;
    calm(frame);
    for (const name of this.applied) if (!(name in this.vars)) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(this.vars)) root.style.setProperty(name, value);
    this.applied = new Set(Object.keys(this.vars));
  }

  private checkReady(): void {
    const ready = this.deck.contentDocument?.querySelector('.pnx-stage') !== null && this.deck.contentDocument !== null;
    if (!ready) this.dataset.failed = '';
  }
}
