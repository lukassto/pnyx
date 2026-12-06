import { SLIDE_ORDER } from '../../data/scene-deck.ts';
import type { SlideId, StageKey } from '../../data/scene-deck.ts';
import type { Timeline } from './timeline.ts';

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Progress of `t` between `from` and `from + ms`, eased out (a calm deceleration). */
const ease = (t: number, from: number, ms: number): number => 1 - (1 - clamp01((t - from) / ms)) ** 3;
const linear = (t: number, from: number, ms: number): number => clamp01((t - from) / ms);

/** Caret blinks on a 1060 ms cycle, on for the first half, and stays on while text is arriving. */
const BLINK_MS = 1060;
const CARET_LINGER_MS = 500;

interface ToolState {
  /** 0 to 1: the line fades in. */
  shown: number;
  /** 0 while running, 1 once the check is drawn. */
  done: number;
  running: boolean;
}

interface TurnState {
  /** Opacity of the prompt block. */
  user: number;
  /** Opacity of the whole turn (older turns rest at a lower value). */
  dim: number;
  work: number;
  /** Seconds of work shown in the header, or null before the first tool. */
  workSeconds: number | null;
  workDone: boolean;
  tools: ToolState[];
  /** How many characters of the reply are visible. */
  replyChars: number;
}

interface CardState {
  slide: SlideId;
  shown: number;
  /** Slot of the card in the strip, fractional while it moves. */
  slot: number;
  /** Opacity of the restyled picture over the first one. */
  restyled: number;
  active: boolean;
}

interface StageLayer {
  opacity: number;
  z: number;
  slide: SlideId | null;
  step: number;
}

export interface SceneState {
  t: number;
  fade: number;
  composer: { chars: number; turn: number; pressed: number };
  turns: TurnState[];
  /** Where the caret is: the composer or the reply of a turn, and whether it is lit. */
  caret: { host: 'composer' | number; on: boolean };
  /** The turn the transcript scrolls to, with progress 0 to 1 of the move from the one before. */
  focus: { turn: number; progress: number };
  stage: { empty: number; layers: Record<StageKey, StageLayer>; theme: 'clean-light' | 'warm-editorial'; slide: SlideId | null; slideNo: number; slideCount: number; themeMix: number };
  cards: CardState[];
}

export interface StateOptions {
  /** Static picture: no blinking caret. */
  still?: boolean;
  /** Fade in over the first moments (the second and later runs of the loop). */
  fadeIn?: boolean;
}

const STAGE_KEYS: readonly StageKey[] = ['a0', 'b0', 'b1', 'b2'];

type Tl = Timeline;
type StageState = SceneState['stage'];

/** What the composer shows: typed characters of the next prompt and how far Send is pressed. */
function composerAt(tl: Tl, t: number): SceneState['composer'] {
  // The first turn that has not been sent yet is the one the composer belongs to.
  const waiting = tl.turns.findIndex((turn) => t < turn.sendAt);
  const turn = tl.turns[waiting === -1 ? tl.turns.length - 1 : waiting];
  const turnIndex = waiting === -1 ? tl.turns.length - 1 : waiting;
  if (!turn) return { chars: 0, turn: turnIndex, pressed: 0 };
  if (waiting === -1) return { chars: 0, turn: turnIndex, pressed: 1 - linear(t, turn.sendAt, 260) };
  const typed = Math.floor(((t - turn.typeStart) / (turn.typeEnd - turn.typeStart)) * turn.prompt.length);
  return {
    chars: Math.max(0, Math.min(turn.prompt.length, typed)),
    turn: turnIndex,
    pressed: clamp01((t - (turn.sendAt - 220)) / 220),
  };
}

function turnsAt(tl: Tl, t: number): TurnState[] {
  return tl.turns.map((turn, i) => {
    const next = tl.turns[i + 1];
    const tools: ToolState[] = turn.tools.map((tool) => ({
      shown: ease(t, tool.start, 260),
      done: t >= tool.end ? ease(t, tool.end, 320) : 0,
      running: t >= tool.start && t < tool.end,
    }));
    const perChar = (turn.reply.end - turn.reply.start) / turn.reply.text.length;
    return {
      user: ease(t, turn.sendAt, 320),
      dim: next ? 1 - 0.5 * ease(t, next.sendAt, 500) : 1,
      work: ease(t, turn.workStart - 60, 260),
      workSeconds: t < turn.workStart ? null : Math.min(turn.workEnd, t) - turn.workStart,
      workDone: t >= turn.workEnd,
      tools,
      replyChars: Math.max(0, Math.min(turn.reply.text.length, Math.floor((t - turn.reply.start) / perChar))),
    };
  });
}

function caretAt(tl: Tl, t: number, still: boolean | undefined): SceneState['caret'] {
  // The caret rides on the reply while it streams, otherwise it sits in the composer.
  let host: 'composer' | number = 'composer';
  let steady = false;
  for (const turn of tl.turns) {
    if (t >= turn.reply.start && t < turn.reply.end + CARET_LINGER_MS) {
      host = turn.index;
      steady = t < turn.reply.end;
    }
  }
  if (host === 'composer') steady = tl.turns.some((turn) => t >= turn.typeStart && t < turn.typeEnd + 300);
  const blinkOn = steady || t % BLINK_MS < BLINK_MS / 2;
  return { host, on: !still && blinkOn };
}

function focusAt(tl: Tl, t: number): SceneState['focus'] {
  const sent = tl.turns.filter((turn) => t >= turn.sendAt);
  const lastSent = sent[sent.length - 1];
  const prevSent = sent[sent.length - 2];
  return { turn: lastSent ? lastSent.index : 0, progress: lastSent && prevSent ? ease(t, lastSent.sendAt, 700) : 1 };
}

/** The previous deck, kept on its old slide while the new one fades in over it. */
function outgoingLayer(tl: Tl, t: number, events: Tl['stage'], dip: boolean): StageLayer {
  const { stageFadeMs } = tl.script;
  const current = events[events.length - 1];
  const before = events[events.length - 2];
  if (!current || !before) return { opacity: 0, z: 0, slide: null, step: 0 };
  const sibling = [...events].reverse().find((e) => e.stage === before.stage);
  const opacity = dip ? 1 - ease(t, current.at, stageFadeMs * 0.5) : 1;
  return { opacity, z: 1, slide: sibling?.slide ?? before.slide, step: sibling?.step ?? 0 };
}

/** Puts the current deck on top and, while it fades in, the previous deck underneath. */
function placeLayers(layers: Record<StageKey, StageLayer>, tl: Tl, t: number, events: Tl['stage']): void {
  const { stageFadeMs } = tl.script;
  const current = events[events.length - 1];
  const before = events[events.length - 2];
  if (!current) return;
  const fade = ease(t, current.at, stageFadeMs);
  const sameDeck = before?.stage === current.stage;
  // The same slide in another look dissolves. Another slide dips: the old one leaves first.
  const dip = before !== undefined && before.slide !== current.slide && !sameDeck;
  const incoming = dip ? ease(t, current.at + stageFadeMs * 0.35, stageFadeMs * 0.65) : fade;
  const opacity = !before ? fade : sameDeck ? 1 : incoming;
  layers[current.stage] = { opacity, z: 2, slide: current.slide, step: current.step ?? 0 };
  if (before && !sameDeck && fade < 1) layers[before.stage] = outgoingLayer(tl, t, events, dip);
}

/** The stage layers: the latest event decides the deck, the one before sits underneath while it fades in. */
function stageAt(tl: Tl, t: number): StageState {
  const { script } = tl;
  const events = tl.stage.filter((e) => t >= e.at);
  const current = events[events.length - 1];
  const layers = Object.fromEntries(STAGE_KEYS.map((key) => [key, { opacity: 0, z: 0, slide: null, step: 0 } satisfies StageLayer])) as Record<StageKey, StageLayer>;
  const themeMix = tl.restyleAt === null ? 0 : ease(t, tl.restyleAt, script.restyleMs);
  if (!current) return { empty: 1, layers, theme: 'clean-light', slide: null, slideNo: 0, slideCount: 0, themeMix };
  const fade = ease(t, current.at, script.stageFadeMs);
  placeLayers(layers, tl, t, events);
  // The a0 and b0 decks have five slides, the later ones add the roadmap.
  const slideCount = current.stage === 'a0' || current.stage === 'b0' ? 5 : 6;
  const order = slideCount === 5 ? SLIDE_ORDER.filter((s) => s !== 'roadmap') : SLIDE_ORDER;
  return {
    empty: 1 - fade,
    layers,
    theme: current.stage === 'a0' ? 'clean-light' : 'warm-editorial',
    slide: current.slide,
    slideNo: order.indexOf(current.slide) + 1,
    slideCount,
    themeMix,
  };
}

function cardsAt(tl: Tl, t: number, current: SlideId | null): CardState[] {
  const { script } = tl;
  const insertP = tl.insertAt === null ? 0 : ease(t, tl.insertAt, script.insertMs);
  const restyleP = tl.restyleAt === null ? 0 : ease(t, tl.restyleAt, script.restyleMs);
  const present = tl.strip.filter((c) => t >= c.at);
  const without: readonly SlideId[] = SLIDE_ORDER.filter((s) => s !== 'roadmap');
  return SLIDE_ORDER.map((slide) => {
    const appear = tl.strip.find((c) => c.slide === slide);
    const slot = slide === 'roadmap' ? 4 : slide === 'thank-you' ? 4 + insertP : without.indexOf(slide);
    return {
      slide,
      shown: appear && present.includes(appear) ? ease(t, appear.at, script.cardMs) : 0,
      slot,
      restyled: slide === 'roadmap' ? 1 : restyleP,
      active: current === slide,
    };
  });
}

export function stateAt(tl: Tl, t: number, options: StateOptions = {}): SceneState {
  const { script } = tl;
  const loopT = Math.min(t, tl.loop);
  const stage = stageAt(tl, t);
  const fadeOut = loopT >= tl.loop - script.fadeMs ? 1 - linear(loopT, tl.loop - script.fadeMs, script.fadeMs) : 1;
  const fade = options.fadeIn ? Math.min(fadeOut, linear(t, 0, script.fadeMs)) : fadeOut;
  return {
    t,
    fade,
    composer: composerAt(tl, t),
    turns: turnsAt(tl, t),
    caret: caretAt(tl, t, options.still),
    focus: focusAt(tl, t),
    stage,
    cards: cardsAt(tl, t, stage.slide),
  };
}
