// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SCENE_LIMITS } from '@pnyx/core';
import type { SceneFields } from '@pnyx/core';

/** What one part (node, edge or group) looks like at one state. */
export interface PartState {
  readonly shown: boolean;
  readonly lit: boolean;
}

/**
 * The timeline of a scene, resolved at build time. State `k` is the scene after its first `k`
 * steps: state 0 is the entry. Every list has `count + 1` entries.
 */
export interface Timeline {
  readonly count: number;
  /** The state that print, PDF, PNG and reduced motion show. */
  readonly exportAt: number;
  readonly parts: ReadonlyMap<string, readonly PartState[]>;
  /** Index into `captions` per state, or -1 for none. */
  readonly caption: readonly number[];
  readonly captions: readonly string[];
  /** The value of the slider per state. */
  readonly slider: readonly number[];
  /** The first state in which each packet runs. */
  readonly playFrom: ReadonlyMap<string, number>;
}

/** Every id a step can show, hide or highlight, in the order of the scene. */
function partIds(scene: SceneFields): string[] {
  return [
    ...scene.nodes.map((n) => n.id),
    ...(scene.edges ?? []).flatMap((e) => (e.id === undefined ? [] : [e.id])),
    ...(scene.groups ?? []).map((g) => g.id),
  ];
}

function partsOf(scene: SceneFields, count: number): Map<string, PartState[]> {
  const steps = scene.steps ?? [];
  const parts = new Map<string, PartState[]>();
  for (const id of partIds(scene)) {
    // A part that a step shows waits for that step; every other part is there from the start.
    let shown = !steps.some((s) => s.show?.includes(id) === true);
    const list: PartState[] = [{ shown, lit: false }];
    for (let k = 1; k <= count; k += 1) {
      const s = steps[k - 1];
      if (s?.show?.includes(id) === true) shown = true;
      if (s?.hide?.includes(id) === true) shown = false;
      list.push({ shown, lit: s?.highlight?.includes(id) === true });
    }
    parts.set(id, list);
  }
  return parts;
}

function captionsOf(scene: SceneFields, count: number): { caption: number[]; captions: string[] } {
  const captions: string[] = [];
  const indexOf = (value: string): number => {
    const found = captions.indexOf(value);
    if (found >= 0) return found;
    captions.push(value);
    return captions.length - 1;
  };
  let current = scene.caption === undefined ? -1 : indexOf(scene.caption);
  const caption = [current];
  for (let k = 1; k <= count; k += 1) {
    const text = scene.steps?.[k - 1]?.caption;
    if (text !== undefined) current = indexOf(text);
    caption.push(current);
  }
  return { caption, captions };
}

/** Resolves the steps of a scene into one state per step. Pure, so tests read it directly. */
export function resolveTimeline(scene: SceneFields): Timeline {
  const steps = scene.steps ?? [];
  const count = steps.length;
  const slider: number[] = [];
  const finite = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : undefined;
  let value =
    finite(scene.nodes.find((n) => n.shape === 'slider')?.value) ?? SCENE_LIMITS.slider.initial;
  slider.push(value);
  for (let k = 1; k <= count; k += 1) {
    value = finite(steps[k - 1]?.slider) ?? value;
    slider.push(value);
  }
  const playFrom = new Map<string, number>();
  for (const p of scene.packets ?? []) {
    const first = steps.findIndex((s) => s.play?.includes(p.id) === true);
    playFrom.set(p.id, first < 0 ? 0 : first + 1);
  }
  const chosen = scene.export ?? 'final';
  return {
    count,
    exportAt: Number.isInteger(chosen) ? Math.min(count, Math.max(0, Number(chosen))) : count,
    parts: partsOf(scene, count),
    ...captionsOf(scene, count),
    slider,
    playFrom,
  };
}
