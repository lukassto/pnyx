// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Box, Pt } from './place';
import { pathData, reverse, segLength } from './route';
import type { Route, Seg } from './route';

/** A node a track passes: where the packet enters and leaves it, as a distance along the track. */
interface Visit {
  readonly node: string;
  readonly from: number;
  readonly to: number;
  /** The distance of the node centre, where the packet waits for `dwell`. */
  readonly at: number;
}

/** The way of one packet through its nodes: one path, its length and the nodes it visits. */
export interface Track {
  readonly d: string;
  readonly length: number;
  readonly visits: readonly Visit[];
}

/** Finds the routed edge between two nodes, in either direction. */
export type EdgeLookup = (
  from: string,
  to: string,
) => { route: Route; reversed: boolean } | undefined;

const line = (a: Pt, b: Pt): Seg => ({ k: 'L', a, b });

/**
 * Joins the edges of a node path into one track. The packet starts at the centre of the first
 * node, runs each edge (backwards when the edge points the other way) and crosses every node
 * through its centre, so it is visibly inside the node it lights. Returns undefined when two
 * neighbours have no edge, which the schema already refuses.
 */
export function buildTrack(
  path: readonly string[],
  boxes: ReadonlyMap<string, Box>,
  edgeOf: EdgeLookup,
): Track | undefined {
  const segs: Seg[] = [];
  const visits: Visit[] = [];
  let length = 0;
  let enter = 0;
  const first = boxes.get(path[0] ?? '');
  if (first === undefined) return undefined;
  let here: Pt = first;
  const push = (s: Seg): void => {
    segs.push(s);
    length += segLength(s);
  };
  for (let i = 1; i < path.length; i += 1) {
    const from = path[i - 1] ?? '';
    const to = path[i] ?? '';
    const found = edgeOf(from, to);
    const box = boxes.get(to);
    if (found === undefined || box === undefined) return undefined;
    const pieces = found.reversed ? reverse(found.route.segs) : [...found.route.segs];
    const start = pieces[0]?.a ?? here;
    const centre = length;
    push(line(here, start));
    visits.push({ node: from, from: enter, to: length, at: centre });
    pieces.forEach(push);
    enter = length;
    here = box;
    push(line(pieces.at(-1)?.b ?? start, box));
  }
  visits.push({ node: path.at(-1) ?? '', from: enter, to: length, at: length });
  return { d: pathData(segs), length, visits };
}
