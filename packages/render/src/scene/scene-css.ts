// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { lightFrames } from './motion';
import type { PacketMotion } from './motion';
import type { PartState, Timeline } from './states';
import type { Track } from './track';

/** One part of the scene as the stylesheet addresses it: by index, never by the author's id. */
export interface PartRef {
  readonly id: string;
  readonly index: number;
  /** The entrance keyframes: `pop`, `fade`, `rise`, `draw` or none. */
  readonly enter: string;
}

/** What the stylesheet of one scene is made from. Every value is a number or a closed name. */
export interface SceneStyleInput {
  /** The class of this scene: `pnx-sc-` and a hash of its data. */
  readonly scope: string;
  readonly auto: boolean;
  readonly timeline: Timeline;
  readonly parts: readonly PartRef[];
  readonly sliderIndex: number | undefined;
  readonly packets: readonly {
    readonly index: number;
    readonly motion: PacketMotion;
    readonly tracks: readonly Track[];
    readonly id: string;
  }[];
  /** Node index by node id, for the glow keyframes. */
  readonly nodeIndex: ReadonlyMap<string, number>;
}

/** Steps run with motion only: reduced motion shows the export state and the summary. */
const MOVING = (body: string): string =>
  body === '' ? '' : `@media (prefers-reduced-motion:no-preference){${body}}`;
const LIVE = 'html:not(.pnx-static):not(.pnx-print)';

/**
 * The selector of a state. A click-driven scene follows the slide step, which `?step=` sets in
 * captures too, so an export of a chosen step shows that step. State 0 is left to the live page,
 * so a capture without a step shows the export state. A timed scene follows its own tick.
 */
function stateSel(input: SceneStyleInput, k: number): string {
  if (input.auto) return `.${input.scope}[data-tick="${k}"]`;
  const page = k === 0 ? LIVE : 'html:not(.pnx-print)';
  return `${page} .pnx-slide[data-pnx-step="${k}"] .${input.scope}`;
}

/** The states the live page can show: 0 to count when clicked, 1 to count when timed. */
const liveStates = (input: SceneStyleInput): number[] => {
  const { count } = input.timeline;
  const from = input.auto && count > 0 ? 1 : 0;
  return Array.from({ length: count - from + 1 }, (_v, i) => from + i);
};

const SHOWN = 'opacity:1;visibility:visible';
const HIDDEN = 'opacity:0;visibility:hidden';

function partDecl(state: PartState): string {
  return `${state.shown ? SHOWN : HIDDEN};--pnx-sc-on:${state.lit ? 1 : 0}`;
}

/** The export state, which print, PNG, PDF, reduced motion and the first paint show. */
function baseRules(input: SceneStyleInput): string[] {
  const t = input.timeline;
  const rules: string[] = [];
  for (const part of input.parts) {
    const s = input.timeline.parts.get(part.id)?.[t.exportAt];
    if (s !== undefined && (!s.shown || s.lit))
      rules.push(`.${input.scope} [data-e="${part.index}"]{${partDecl(s)}}`);
  }
  const cap = t.caption[t.exportAt] ?? -1;
  if (cap >= 0) rules.push(`.${input.scope} .pnx-sc-cap[data-c="${cap}"]{display:block}`);
  if (input.sliderIndex !== undefined)
    rules.push(
      `.${input.scope} [data-e="${input.sliderIndex}"]{--pnx-sc-v:${t.slider[t.exportAt] ?? 50}}`,
    );
  return rules;
}

/** The parts that differ from the export state at state `k`, and the entrance of a part it reveals. */
function partRules(input: SceneStyleInput, k: number, first: number): string[] {
  const t = input.timeline;
  const sel = stateSel(input, k);
  return input.parts.flatMap((part) => {
    const list = t.parts.get(part.id) ?? [];
    const now = list[k];
    const fin = list[t.exportAt];
    if (now === undefined || fin === undefined) return [];
    const out: string[] = [];
    if (now.shown !== fin.shown || now.lit !== fin.lit)
      out.push(`${sel} [data-e="${part.index}"]{${partDecl(now)}}`);
    const before = k > first ? list[k - 1] : undefined;
    if (before?.shown === false && now.shown && part.enter !== 'none')
      out.push(
        `${sel} [data-e="${part.index}"]{animation:pnx-sc-in-${part.enter} .6s var(--c-ease) both}`,
      );
    return out;
  });
}

/** The caption and the slider at state `k`, where they differ from the export state. */
function extraRules(input: SceneStyleInput, k: number): string[] {
  const t = input.timeline;
  const sel = stateSel(input, k);
  const out: string[] = [];
  const cap = t.caption[k] ?? -1;
  if (cap !== (t.caption[t.exportAt] ?? -1))
    out.push(
      `${sel} .pnx-sc-cap{display:none}`,
      ...(cap >= 0 ? [`${sel} .pnx-sc-cap[data-c="${cap}"]{display:block}`] : []),
    );
  const v = t.slider[k];
  if (input.sliderIndex !== undefined && v !== t.slider[t.exportAt])
    out.push(`${sel} [data-e="${input.sliderIndex}"]{--pnx-sc-v:${v ?? 50}}`);
  return out;
}

/** What changes between the export state and each live state, plus entrances on reveal. */
function stepRules(input: SceneStyleInput): string[] {
  const states = liveStates(input);
  const first = states[0] ?? 0;
  return states.flatMap((k) => [...partRules(input, k, first), ...extraRules(input, k)]);
}

/** Entrances of the parts that are there from the first live state, one after the other. */
function entryRules(input: SceneStyleInput): string[] {
  const first = liveStates(input)[0] ?? 0;
  return input.parts.flatMap((part, order) => {
    // A part no step can change (an edge without an id) is there from the start.
    const s = input.timeline.parts.get(part.id)?.[first] ?? { shown: true, lit: false };
    if (!s.shown || part.enter === 'none') return [];
    const delay = Math.min(1800, order * 70);
    return [
      `${LIVE} .pnx-slide.is-active .${input.scope} [data-e="${part.index}"]{animation:pnx-sc-in-${part.enter} .6s var(--c-ease) ${delay}ms both}`,
    ];
  });
}

/** Keyframes of every packet and glow, and the states in which each packet runs. */
function packetRules(input: SceneStyleInput): string[] {
  const rules: string[] = [];
  for (const p of input.packets) {
    const { motion } = p;
    const timing = `${motion.cycleMs}ms linear ${motion.iterations}`;
    motion.frames.forEach((frames, t) => {
      const name = `${input.scope}-p${p.index}t${t}`;
      const d = p.tracks[t]?.d ?? '';
      rules.push(
        `.${input.scope} .pnx-sc-run[data-p="${p.index}"][data-t="${t}"]{offset-path:path('${d}');animation:${name} ${timing} both}`,
      );
      rules.push(`@keyframes ${name}{${frames.join('')}}`);
    });
    for (const [node, windows] of motion.lights) {
      const n = input.nodeIndex.get(node);
      if (n === undefined) continue;
      const name = `${input.scope}-g${p.index}n${n}`;
      rules.push(
        `.${input.scope} .pnx-sc-glow[data-p="${p.index}"][data-n="${n}"]{animation:${name} ${timing} both}`,
      );
      rules.push(`@keyframes ${name}{${lightFrames(windows)}}`);
    }
    const from = input.timeline.playFrom.get(p.id) ?? 0;
    const runs = liveStates(input).filter((k) => k >= from);
    const live = runs.map((k) =>
      input.auto
        ? `${LIVE} .pnx-slide.is-active .${input.scope}[data-tick="${k}"] [data-p="${p.index}"]`
        : `${LIVE} .pnx-slide.is-active[data-pnx-step="${k}"] .${input.scope} [data-p="${p.index}"]`,
    );
    if (live.length > 0) rules.push(`${live.join(',')}{display:inline}`);
  }
  return rules;
}

/**
 * The stylesheet of one scene. Selectors use the scope class and numeric indexes only, values are
 * numbers and closed names, and the path data is built from numbers, so no text of the deck ever
 * reaches the stylesheet.
 */
export function sceneCss(input: SceneStyleInput): string {
  return [
    ...baseRules(input),
    MOVING([...stepRules(input), ...entryRules(input), ...packetRules(input)].join('')),
  ].join('');
}
