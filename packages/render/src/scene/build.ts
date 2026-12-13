// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SceneFields } from '@pnyx/core';
import { cspHash } from '../csp/sha256';
import { compilePacket } from './motion';
import type { PacketMotion } from './motion';
import { placeScene } from './place';
import type { Placement } from './place';
import { routeEdge } from './route';
import type { Route } from './route';
import type { PartRef } from './scene-css';
import { resolveTimeline } from './states';
import type { Timeline } from './states';
import { buildTrack } from './track';
import type { Track } from './track';

type Edge = NonNullable<SceneFields['edges']>[number];

/** Everything the markup and the stylesheet of a scene need, computed once at build time. */
export interface SceneModel {
  readonly scope: string;
  readonly placement: Placement;
  readonly routes: readonly (Route | undefined)[];
  readonly timeline: Timeline;
  readonly parts: readonly PartRef[];
  readonly nodeIndex: ReadonlyMap<string, number>;
  readonly packets: readonly {
    readonly index: number;
    readonly id: string;
    readonly tracks: readonly Track[];
    readonly motion: PacketMotion;
  }[];
  /** Per node index: the packets whose light it carries. */
  readonly glows: ReadonlyMap<number, readonly number[]>;
  readonly auto: boolean;
}

/** A key for an edge without an id: it can never clash with a slug. */
const anonymous = (i: number): string => `#edge-${i}`;

/** Entrances that have keyframes. Only these names reach the stylesheet. */
const ENTERS: readonly string[] = ['pop', 'fade', 'rise', 'none'];

const enterOfNode = (n: SceneFields['nodes'][number]): string =>
  ENTERS.includes(n.enter ?? '') ? (n.enter ?? 'fade') : 'fade';
const enterOfEdge = (e: Edge): string => (e.draw === true && e.flow !== true ? 'draw' : 'fade');

function partsOf(scene: SceneFields): PartRef[] {
  const nodes = scene.nodes.map((n, i) => ({ id: n.id, index: i, enter: enterOfNode(n) }));
  const base = nodes.length;
  const edges = (scene.edges ?? []).map((e, i) => ({
    id: e.id ?? anonymous(i),
    index: base + i,
    enter: enterOfEdge(e),
  }));
  const after = base + edges.length;
  const groups = (scene.groups ?? []).map((g, i) => ({
    id: g.id,
    index: after + i,
    enter: 'fade',
  }));
  return [...nodes, ...edges, ...groups];
}

function packetsOf(
  scene: SceneFields,
  placement: Placement,
  routes: readonly (Route | undefined)[],
): SceneModel['packets'] {
  const edges = scene.edges ?? [];
  const edgeOf = (from: string, to: string) => {
    const i = edges.findIndex(
      (e) => (e.from === from && e.to === to) || (e.from === to && e.to === from),
    );
    const route = routes[i];
    const e = edges[i];
    return route === undefined || e === undefined
      ? undefined
      : { route, reversed: e.from !== from };
  };
  return (scene.packets ?? []).flatMap((packet, index) => {
    const paths = [packet.path, ...(packet.alt === undefined ? [] : [packet.alt])];
    const tracks = paths.map((path) => buildTrack(path, placement.boxes, edgeOf));
    if (tracks.some((t) => t === undefined)) return [];
    const ok = tracks as Track[];
    const motion = compilePacket(packet, ok);
    return motion === undefined ? [] : [{ index, id: packet.id, tracks: ok, motion }];
  });
}

/**
 * Builds the model of a scene: placement, routes, the resolved timeline and the compiled motion
 * of the packets. The scope class is a hash of the data, so two scenes on one page never share
 * keyframe names and the same scene always gets the same name.
 */
export function buildScene(scene: SceneFields): SceneModel {
  const placement = placeScene(scene);
  const routes = (scene.edges ?? []).map((e) => {
    const a = placement.boxes.get(e.from);
    const b = placement.boxes.get(e.to);
    return a === undefined || b === undefined ? undefined : routeEdge(e, a, b, placement.h);
  });
  const nodeIndex = new Map(scene.nodes.map((n, i) => [n.id, i]));
  const packets = packetsOf(scene, placement, routes);
  const glows = new Map<number, number[]>();
  for (const p of packets)
    for (const node of p.motion.lights.keys()) {
      const n = nodeIndex.get(node);
      if (n !== undefined) glows.set(n, [...(glows.get(n) ?? []), p.index]);
    }
  const timeline = resolveTimeline(scene);
  return {
    scope: `pnx-sc-${cspHash(JSON.stringify(scene))
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 10)
      .toLowerCase()}`,
    placement,
    routes,
    timeline,
    parts: partsOf(scene),
    nodeIndex,
    packets,
    glows,
    auto: scene.drive === 'auto' && timeline.count > 0,
  };
}
