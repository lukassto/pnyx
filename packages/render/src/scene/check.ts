// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SCENE_LIMITS, warningIssue } from '@pnyx/core';
import type { Issue, SceneFields } from '@pnyx/core';
import { buildScene } from './build';
import type { SceneModel } from './build';
import { plainOf } from './effects';
import type { Box, Pt } from './place';
import { samples } from './route';

/** Average width of a character of the label font, as a share of its size. */
const CHAR = 0.56;
const LABEL = 30;
const PAD = 28;
/** Overlap below this many units on both axes is a touch, not an overlap. */
const TOUCH = 4;

const left = (b: Box): number => b.x - b.w / 2;
const top = (b: Box): number => b.y - b.h / 2;

function outside(scene: SceneFields, model: SceneModel): Issue[] {
  const { w, h, boxes } = model.placement;
  return scene.nodes.flatMap((n, i) => {
    const b = boxes.get(n.id);
    if (b === undefined) return [];
    const out = left(b) < 0 || top(b) < 0 || left(b) + b.w > w || top(b) + b.h > h;
    return out
      ? [
          warningIssue(
            'E_LINT_SCENE_OUTSIDE_CANVAS',
            { kind: 'node', id: n.id, w, h },
            { path: `nodes[${i}].at` },
          ),
        ]
      : [];
  });
}

function overlaps(scene: SceneFields, model: SceneModel): Issue[] {
  const out: Issue[] = [];
  const list = scene.nodes.map((n) => ({ n, b: model.placement.boxes.get(n.id) }));
  list.forEach(({ n, b }, i) => {
    if (b === undefined) return;
    for (const other of list.slice(i + 1)) {
      const c = other.b;
      if (c === undefined) continue;
      const ox = Math.min(left(b) + b.w, left(c) + c.w) - Math.max(left(b), left(c));
      const oy = Math.min(top(b) + b.h, top(c) + c.h) - Math.max(top(b), top(c));
      if (ox > TOUCH && oy > TOUCH)
        out.push(
          warningIssue(
            'E_LINT_SCENE_NODE_OVERLAP',
            { a: n.id, b: other.n.id },
            { path: `nodes[${i}]` },
          ),
        );
    }
  });
  return out;
}

const inside = (p: Pt, b: Box): boolean =>
  p.x > left(b) + TOUCH &&
  p.x < left(b) + b.w - TOUCH &&
  p.y > top(b) + TOUCH &&
  p.y < top(b) + b.h - TOUCH;

function crossings(scene: SceneFields, model: SceneModel): Issue[] {
  const out: Issue[] = [];
  (scene.edges ?? []).forEach((e, i) => {
    const route = model.routes[i];
    if (route === undefined) return;
    const pts = route.segs.flatMap((s) => {
      const raw = samples(s);
      // A line is checked at small steps along it, a curve already is.
      return s.k === 'L'
        ? Array.from({ length: 21 }, (_v, k) => ({
            x: s.a.x + ((s.b.x - s.a.x) * k) / 20,
            y: s.a.y + ((s.b.y - s.a.y) * k) / 20,
          }))
        : raw;
    });
    for (const n of scene.nodes) {
      if (n.id === e.from || n.id === e.to) continue;
      const b = model.placement.boxes.get(n.id);
      if (b !== undefined && b.shape !== 'label' && pts.some((p) => inside(p, b))) {
        out.push(
          warningIssue(
            'E_LINT_SCENE_EDGE_CROSSES',
            { from: e.from, to: e.to, id: n.id },
            { path: `edges[${i}]` },
          ),
        );
        break;
      }
    }
  });
  return out;
}

function labelFit(scene: SceneFields, model: SceneModel): Issue[] {
  return scene.nodes.flatMap((n, i) => {
    const b = model.placement.boxes.get(n.id);
    if (b === undefined || n.label === undefined || b.shape === 'label' || b.shape === 'slider')
      return [];
    const longest = Math.max(
      ...plainOf(n.label)
        .split(/\s+/)
        .map((word) => word.length),
    );
    const need = Math.round(longest * LABEL * CHAR + PAD);
    const room = b.shape === 'diamond' || b.shape === 'circle' ? b.w * 0.72 : b.w;
    return need > room
      ? [
          warningIssue(
            'E_LINT_SCENE_LABEL_FIT',
            { id: n.id, need, width: Math.round(room) },
            { path: `nodes[${i}].label` },
          ),
        ]
      : [];
  });
}

function density(scene: SceneFields): Issue[] {
  const packets = (scene.packets ?? []).reduce(
    (sum, p) => sum + (p.count ?? 1) * (1 + (p.trail ?? 0)),
    0,
  );
  const idle = scene.nodes.filter((n) => n.idle !== undefined && n.idle !== 'none').length;
  const flows = (scene.edges ?? []).filter((e) => e.flow === true).length;
  const count = packets + idle + flows;
  return count > SCENE_LIMITS.motionDensity
    ? [warningIssue('E_LINT_SCENE_MOTION_DENSITY', { count }, { path: 'packets' })]
    : [];
}

/**
 * The geometry lint of a scene, judged from the build geometry without a browser: nodes outside
 * the canvas, nodes on top of each other, edges through a third node, labels wider than their
 * node and too much motion at once. Every finding is a warning: the author may want it so.
 */
export function sceneFindings(scene: SceneFields, model: SceneModel): Issue[] {
  return [
    ...outside(scene, model),
    ...overlaps(scene, model),
    ...crossings(scene, model),
    ...labelFit(scene, model),
    ...density(scene),
  ];
}

/** The geometry lint of one scene slide, for `pnyx scene check`: no browser and no render. */
export function checkSceneSlide(scene: SceneFields): Issue[] {
  return sceneFindings(scene, buildScene(scene));
}
