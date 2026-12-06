import { q } from './dom.ts';
import type { TurnNodes } from './dom.ts';
import type { SceneState } from './state.ts';
import type { compile } from './timeline.ts';

type Timeline = ReturnType<typeof compile>;

const SPIN_DEG_PER_MS = 0.4;

export interface TranscriptView {
  readonly host: ParentNode;
  readonly turns: readonly TurnNodes[];
  readonly offsets: readonly number[];
  readonly timeline: Timeline;
  /** Last reply length written per turn, so unchanged text is not rewritten every frame. */
  readonly cache: Map<string, string>;
}

/** Scrolls the transcript to the focused turn and fades, types and spins what each turn shows. */
export function paintTranscript(view: TranscriptView, state: SceneState): void {
  const { host, turns, offsets, timeline, cache } = view;
  const prev = state.focus.turn > 0 ? (offsets[state.focus.turn - 1] ?? 0) : 0;
  const next = offsets[state.focus.turn] ?? 0;
  const offset = prev + (next - prev) * state.focus.progress;
  q(host, '[data-track]').style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;
  let live = false;
  turns.forEach((nodes, i) => {
    const ts = state.turns[i];
    if (!ts) return;
    nodes.root.style.opacity = ts.dim.toFixed(3);
    nodes.user.style.opacity = ts.user.toFixed(3);
    nodes.user.style.transform = `translateY(${((1 - ts.user) * 6).toFixed(2)}px)`;
    nodes.work.style.opacity = ts.work.toFixed(3);
    nodes.time.textContent = ((ts.workSeconds ?? 0) / 1000).toFixed(1);
    ts.tools.forEach((tool, j) => {
      const node = nodes.tools[j];
      if (!node) return;
      node.root.style.opacity = tool.shown.toFixed(3);
      node.root.style.transform = `translateY(${((1 - tool.shown) * 4).toFixed(2)}px)`;
      node.ico.style.setProperty('--done', tool.done.toFixed(3));
      node.ico.style.setProperty('--spin', `${((state.t * SPIN_DEG_PER_MS) % 360).toFixed(1)}deg`);
      if (tool.running) live = true;
    });
    const text = timeline.turns[i]?.reply.text ?? '';
    const key = `reply${i}`;
    const value = String(ts.replyChars);
    if (cache.get(key) !== value) {
      cache.set(key, value);
      nodes.seen.textContent = text.slice(0, ts.replyChars);
      nodes.rest.textContent = text.slice(ts.replyChars);
    }
    nodes.reply.style.opacity = ts.replyChars > 0 ? '1' : '0';
    nodes.caret.dataset.on = String(state.caret.host === i && state.caret.on);
    if (ts.replyChars > 0 && ts.replyChars < text.length) live = true;
  });
  host.querySelector<HTMLElement>('[data-live]')?.setAttribute('data-live', String(live));
}

/** The message box: the typed part of the prompt, the placeholder, the caret and the send key. */
export function paintComposer(host: ParentNode, timeline: Timeline, state: SceneState): void {
  const box = q(host, '[data-draft-box]');
  const turn = timeline.turns[state.composer.turn];
  const sent = turn ? state.t >= turn.sendAt : false;
  const text = turn && !sent ? turn.prompt.slice(0, state.composer.chars) : '';
  const seen = q(box, '[data-seen]');
  if (seen.textContent !== text) seen.textContent = text;
  q(box, '[data-placeholder]').style.opacity = text.length === 0 ? '1' : '0';
  q(box, '[data-caret]').dataset.on = String(state.caret.host === 'composer' && state.caret.on);
  q(host, '[data-send]').dataset.pressed = String(state.composer.pressed > 0.5 && !sent);
}

/** The strip of slide thumbnails: position, fade and the restyled copy of each card. */
export function paintStrip(host: ParentNode, state: SceneState): void {
  for (const card of state.cards) {
    const node = q(host, `[data-card="${card.slide}"]`);
    node.style.opacity = card.shown.toFixed(3);
    node.style.transform = `translateX(calc(${card.slot.toFixed(3)} * (100% + var(--tk-gap)))) translateY(${((1 - card.shown) * 6).toFixed(2)}px) scale(${(0.97 + 0.03 * card.shown).toFixed(3)})`;
    node.dataset.active = String(card.active && card.shown > 0.5);
    const a = node.querySelector<HTMLElement>('[data-thumb="a"]');
    q(node, '[data-thumb="b"]').style.opacity = card.restyled.toFixed(3);
    if (a) a.style.opacity = '1';
  }
}
