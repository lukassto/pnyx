// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { addCustom } from './primitives';
import type { IssueSink } from './primitives';
import type { SceneFields } from './scene';

type Path = (string | number)[];
type Scene = SceneFields & { build?: string | undefined };

/** The ids of a scene by kind, after the duplicates were reported. */
interface Known {
  readonly nodes: ReadonlySet<string>;
  readonly lanes: ReadonlySet<string>;
  /** Everything a step may show, hide or highlight: nodes, edges and groups. */
  readonly parts: ReadonlySet<string>;
  readonly packets: ReadonlySet<string>;
}

const listed = (set: ReadonlySet<string>): string => [...set].slice(0, 12).join(', ');

/** Every id once: nodes, lanes, groups, packets and named edges share one name space. */
function collectIds(s: Scene, ctx: IssueSink): Known {
  const seen = new Set<string>();
  const add = (value: string, path: Path): void => {
    if (seen.has(value)) addCustom(ctx, 'E_SCHEMA_SCENE_DUPLICATE_ID', { id: value }, path);
    seen.add(value);
  };
  const lists: readonly [string, readonly { id: string }[]][] = [
    ['nodes', s.nodes],
    ['lanes', s.lanes ?? []],
    ['groups', s.groups ?? []],
    ['packets', s.packets ?? []],
  ];
  for (const [field, list] of lists)
    list.forEach((item, i) => {
      add(item.id, [field, i, 'id']);
    });
  (s.edges ?? []).forEach((e, i) => {
    if (e.id !== undefined) add(e.id, ['edges', i, 'id']);
  });
  const nodes = new Set(s.nodes.map((n) => n.id));
  const named = (s.edges ?? []).flatMap((e) => (e.id === undefined ? [] : [e.id]));
  return {
    nodes,
    lanes: new Set((s.lanes ?? []).map((l) => l.id)),
    parts: new Set([...nodes, ...named, ...(s.groups ?? []).map((g) => g.id)]),
    packets: new Set((s.packets ?? []).map((p) => p.id)),
  };
}

function ref(
  ctx: IssueSink,
  kind: string,
  value: string,
  set: ReadonlySet<string>,
  path: Path,
): void {
  if (!set.has(value))
    addCustom(ctx, 'E_SCHEMA_SCENE_REF', { kind, id: value, known: listed(set) }, path);
}

/** An undirected key for the edge between two nodes, so a packet may run an edge backwards. */
const pairKey = (a: string, b: string): string => (a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`);

function checkPath(
  ctx: IssueSink,
  k: Known,
  pairs: ReadonlySet<string>,
  path: readonly string[],
  at: Path,
): void {
  path.forEach((n, i) => {
    ref(ctx, 'node', n, k.nodes, [...at, i]);
    const prev = path[i - 1];
    if (prev === undefined || !k.nodes.has(prev) || !k.nodes.has(n)) return;
    if (!pairs.has(pairKey(prev, n)))
      addCustom(ctx, 'E_SCHEMA_SCENE_ROUTE', { from: prev, to: n }, [...at, i]);
  });
}

function checkEdgesAndGroups(s: Scene, ctx: IssueSink, k: Known): void {
  (s.edges ?? []).forEach((e, i) => {
    ref(ctx, 'node', e.from, k.nodes, ['edges', i, 'from']);
    ref(ctx, 'node', e.to, k.nodes, ['edges', i, 'to']);
  });
  (s.groups ?? []).forEach((g, i) => {
    g.nodes.forEach((n, j) => {
      ref(ctx, 'node', n, k.nodes, ['groups', i, 'nodes', j]);
    });
  });
  s.nodes.forEach((n, i) => {
    if (n.lane !== undefined) ref(ctx, 'lane', n.lane, k.lanes, ['nodes', i, 'lane']);
  });
  if (s.layout === 'lanes' && (s.lanes ?? []).length === 0)
    addCustom(
      ctx,
      'E_SCHEMA_SCENE_LAYOUT',
      { id: s.nodes[0]?.id ?? '', detail: 'needs lanes, and the scene has none' },
      ['lanes'],
    );
}

function checkPackets(s: Scene, ctx: IssueSink, k: Known): void {
  const pairs = new Set((s.edges ?? []).map((e) => pairKey(e.from, e.to)));
  (s.packets ?? []).forEach((p, i) => {
    checkPath(ctx, k, pairs, p.path, ['packets', i, 'path']);
    if (p.alt !== undefined) checkPath(ctx, k, pairs, p.alt, ['packets', i, 'alt']);
    if (p.mode === 'alternate' && p.alt === undefined)
      addCustom(ctx, 'E_SCHEMA_SCENE_ROUTE', { from: p.path[0] ?? '', to: 'alt' }, [
        'packets',
        i,
        'alt',
      ]);
  });
}

function checkSteps(s: Scene, ctx: IssueSink, k: Known): void {
  const hasSlider = s.nodes.some((n) => n.shape === 'slider');
  (s.steps ?? []).forEach((st, i) => {
    for (const field of ['show', 'hide', 'highlight'] as const)
      (st[field] ?? []).forEach((v, j) => {
        ref(ctx, 'part', v, k.parts, ['steps', i, field, j]);
      });
    (st.play ?? []).forEach((v, j) => {
      ref(ctx, 'packet', v, k.packets, ['steps', i, 'play', j]);
    });
    if (st.slider !== undefined && !hasSlider)
      addCustom(
        ctx,
        'E_SCHEMA_SCENE_STEP',
        { step: i + 1, detail: 'sets slider, and the scene has no slider node' },
        ['steps', i, 'slider'],
      );
  });
}

/**
 * The rules of a scene that one field cannot check alone: unique ids, every reference resolves,
 * a packet runs along edges, and one driver. Geometry (overlap, outside the canvas, crossings) is
 * a matter of taste and is a lint warning, see the renderer.
 */
export function checkScene(value: Scene, ctx: IssueSink): void {
  const known = collectIds(value, ctx);
  checkEdgesAndGroups(value, ctx, known);
  checkPackets(value, ctx, known);
  checkSteps(value, ctx, known);
  if (value.drive === 'auto' && value.build === 'items')
    addCustom(
      ctx,
      'E_SCHEMA_SCENE_DRIVE',
      { detail: 'drive: auto and build: items, two drivers for one slide' },
      ['drive'],
    );
  if (value.build === 'items' && (value.steps ?? []).length > 0)
    addCustom(
      ctx,
      'E_SCHEMA_SCENE_DRIVE',
      { detail: 'build: items next to its own steps, two drivers for one slide' },
      ['build'],
    );
}
