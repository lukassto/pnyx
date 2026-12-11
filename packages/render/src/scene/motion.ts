// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SCENE_LIMITS } from '@pnyx/core';
import type { SceneFields } from '@pnyx/core';
import type { Track } from './track';

type Packet = NonNullable<SceneFields['packets']>[number];

/** One element that travels: a packet copy or a trail dot behind it. */
interface Runner {
  /** Which track of the packet it runs: 0 the path, 1 the `alt` path. */
  readonly track: number;
  readonly delayMs: number;
  /** Size and strength of the dot, 1 for the packet itself, less for its trail. */
  readonly scale: number;
}

/** The compiled motion of one packet: keyframes, the elements that run them and the lit nodes. */
export interface PacketMotion {
  readonly cycleMs: number;
  readonly iterations: 'infinite' | '1';
  /** Keyframe stops of `offset-distance` and `opacity` per track, as `percent: declarations`. */
  readonly frames: readonly string[][];
  readonly runners: readonly Runner[];
  /** Per node id: windows of the cycle (0 to 1) in which a packet is inside it. */
  readonly lights: ReadonlyMap<string, readonly (readonly [number, number])[]>;
}

/** Time between two dots of a trail. */
const TRAIL_MS = 70;
const r2 = (n: number): number => Math.round(n * 100) / 100;
const pct = (n: number): string => `${r2(Math.min(100, Math.max(0, n * 100)))}%`;

/** Time points of a track: distance and milliseconds, with a plateau of `dwell` at each centre. */
function timeline(track: Track, speed: number, dwell: number): { d: number; t: number }[] {
  const out: { d: number; t: number }[] = [{ d: 0, t: 0 }];
  let t = 0;
  let d = 0;
  const centres = [...new Set(track.visits.map((v) => v.at))].sort((a, b) => a - b);
  for (const c of centres) {
    t += ((c - d) / speed) * 1000;
    d = c;
    out.push({ d, t });
    if (dwell > 0 && c > 0) {
      t += dwell;
      out.push({ d, t });
    }
  }
  if (d < track.length) out.push({ d: track.length, t: t + ((track.length - d) / speed) * 1000 });
  return out;
}

/** The time at which a packet passes a distance; the later end of a plateau when it waits there. */
function timeAt(points: readonly { d: number; t: number }[], d: number, late: boolean): number {
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1] as { d: number; t: number };
    const b = points[i] as { d: number; t: number };
    if (b.d === a.d) {
      if (b.d === d && late) return b.t;
      continue;
    }
    if (d <= b.d) return a.t + ((d - a.d) / (b.d - a.d)) * (b.t - a.t);
  }
  return points.at(-1)?.t ?? 0;
}

/** Keyframes of one track that runs in the share `[start, end]` of the cycle and hides outside it. */
function framesOf(
  points: readonly { d: number; t: number }[],
  length: number,
  start: number,
  end: number,
  fadeEnd: boolean,
): string[] {
  const total = points.at(-1)?.t ?? 1;
  const at = (t: number): number => start + (t / (total || 1)) * (end - start);
  const out: string[] = [];
  if (start > 0)
    out.push(
      `0%{offset-distance:0%;opacity:0}`,
      `${pct(start - 0.0001)}{offset-distance:0%;opacity:0}`,
    );
  points.forEach((p, i) => {
    const hide = fadeEnd && i === points.length - 1;
    out.push(
      `${pct(at(p.t))}{offset-distance:${pct(p.d / (length || 1))};opacity:${hide ? 0 : 1}}`,
    );
  });
  if (end < 1)
    out.push(
      `${pct(end + 0.0001)}{offset-distance:100%;opacity:0}`,
      `100%{offset-distance:100%;opacity:0}`,
    );
  return out;
}

/** Windows of one node in one track, shifted into the share of the cycle the track runs in. */
function windowsOf(
  track: Track,
  points: readonly { d: number; t: number }[],
  start: number,
  end: number,
): Map<string, [number, number][]> {
  const total = points.at(-1)?.t ?? 1;
  const at = (t: number): number => start + (t / (total || 1)) * (end - start);
  const out = new Map<string, [number, number][]>();
  for (const v of track.visits) {
    const list = out.get(v.node) ?? [];
    list.push([at(timeAt(points, v.from, false)), at(timeAt(points, v.to, true))]);
    out.set(v.node, list);
  }
  return out;
}

/** Shifts windows by `by` of the cycle and splits a window that wraps past the end. */
function shift(windows: readonly (readonly [number, number])[], by: number): [number, number][] {
  return windows.flatMap(([a, b]) => {
    const s = (a + by) % 1;
    const e = s + (b - a);
    return e <= 1
      ? [[s, e] as [number, number]]
      : [[s, 1] as [number, number], [0, e - 1] as [number, number]];
  });
}

/**
 * Compiles a packet to CSS motion: one cycle of keyframes per track, with plateaus where it
 * waits, copies spread over the cycle for `count`, trail dots a little behind, and the windows in
 * which each node is lit. `alternate` plays the path and `alt` on every other lap of one cycle.
 */
export function compilePacket(packet: Packet, tracks: readonly Track[]): PacketMotion | undefined {
  const main = tracks[0];
  if (main === undefined) return undefined;
  const speed = packet.speed ?? SCENE_LIMITS.speed.initial;
  const dwell = packet.dwell ?? 0;
  const alt = packet.mode === 'alternate' ? tracks[1] : undefined;
  const lines = [main, ...(alt === undefined ? [] : [alt])].map((t) => timeline(t, speed, dwell));
  const times = lines.map((l) => l.at(-1)?.t ?? 0);
  const cycleMs = Math.max(1, Math.round(times.reduce((a, b) => a + b, 0)));
  const share =
    alt === undefined
      ? [[0, 1]]
      : [
          [0, (times[0] ?? 0) / cycleMs],
          [(times[0] ?? 0) / cycleMs, 1],
        ];
  const once = packet.mode === 'once';
  const usedTracks = alt === undefined ? [main] : [main, alt];
  const frames = usedTracks.map((t, i) =>
    framesOf(lines[i] ?? [], t.length, share[i]?.[0] ?? 0, share[i]?.[1] ?? 1, once),
  );
  const count = packet.count ?? 1;
  const trail = packet.trail ?? 0;
  const runners: Runner[] = [];
  const lights = new Map<string, [number, number][]>();
  usedTracks.forEach((t, ti) => {
    const base = windowsOf(t, lines[ti] ?? [], share[ti]?.[0] ?? 0, share[ti]?.[1] ?? 1);
    for (let c = 0; c < count; c += 1) {
      const lead = (c * cycleMs) / count;
      const delayMs = once ? Math.round(lead) : -Math.round(lead);
      runners.push({ track: ti, delayMs, scale: 1 });
      for (let k = 1; k <= trail; k += 1)
        runners.push({
          track: ti,
          delayMs: delayMs + k * TRAIL_MS,
          scale: r2(1 - k / (trail + 1)),
        });
      if (packet.lights === false) continue;
      for (const [node, w] of base)
        lights.set(node, [...(lights.get(node) ?? []), ...shift(w, once ? 0 : c / count)]);
    }
  });
  return { cycleMs, iterations: once ? '1' : 'infinite', frames, runners, lights };
}

/** Keyframe stops that light a node in its windows, with short ramps so the glow breathes in. */
export function lightFrames(windows: readonly (readonly [number, number])[]): string {
  const ramp = 0.012;
  const stops: string[] = ['0%{opacity:0}'];
  for (const [a, b] of [...windows].sort((x, y) => x[0] - y[0])) {
    stops.push(
      `${pct(Math.max(0, a - ramp))}{opacity:0}`,
      `${pct(a)}{opacity:1}`,
      `${pct(b)}{opacity:1}`,
      `${pct(Math.min(1, b + ramp))}{opacity:0}`,
    );
  }
  stops.push('100%{opacity:0}');
  return stops.join('');
}
