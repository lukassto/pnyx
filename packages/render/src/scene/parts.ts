// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SceneFields } from '@pnyx/core';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from '../layouts/context';
import { effectLabel } from './effects';
import { LANE_LABEL } from './place';
import type { Box, Placement } from './place';
import type { Route } from './route';

type SceneNode = SceneFields['nodes'][number];
type Edge = NonNullable<SceneFields['edges']>[number];

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** A box in percent of the canvas, as inline custom properties. Numbers only. */
function boxStyle(b: { x: number; y: number; w: number; h: number }, p: Placement): string {
  return `--x:${r2(((b.x - b.w / 2) / p.w) * 100)}%;--y:${r2(((b.y - b.h / 2) / p.h) * 100)}%;--w:${r2((b.w / p.w) * 100)}%;--h:${r2((b.h / p.h) * 100)}%`;
}

const attr = (name: string, value: string | undefined): Html =>
  value === undefined ? NONE : html` ${text(name)}="${text(value)}"`;

function imageTag(src: string | undefined, alt: string | undefined, ctx: LayoutContext): Html {
  if (src === undefined) return NONE;
  const ref = ctx.image(src);
  if (ref === undefined) return NONE;
  return html`<img class="pnx-sc-img" src="${text(ref.url)}" alt="${text(alt ?? '')}" />`;
}

function labelOf(node: SceneNode): Html {
  if (node.label === undefined) return NONE;
  if (node.effect !== undefined) return effectLabel(node.effect.kind, node.label, node.effect.ms);
  return html`<span class="pnx-sc-label">${inline(node.label)}</span>`;
}

/** The two panes of a slider node and the divider between them. */
function sliderBody(node: SceneNode, ctx: LayoutContext): Html {
  const pane = (side: string, p: SceneNode['before']): Html =>
    html`<div class="pnx-sc-pane" data-side="${text(side)}">${imageTag(p?.image, p?.label, ctx)}${
      p === undefined ? NONE : html`<span class="pnx-sc-pane-label">${inline(p.label)}</span>`
    }</div>`;
  return html`${pane('before', node.before)}${pane('after', node.after)}<i class="pnx-sc-knob" aria-hidden="true"></i>`;
}

/**
 * A text node (`shape: label`) sizes its label by its own height, so a big number is big. Other
 * shapes keep the common label size, which reads the same across a scene.
 */
function labelSize(node: SceneNode, box: Box): string {
  if (box.shape !== 'label') return '';
  const lines = node.sub === undefined ? 1 : 1.6;
  return `;--fs:${Math.round(Math.min(140, Math.max(24, (box.h * 0.62) / lines)))}`;
}

/** One node: its box, its glows (one per packet that passes it), its badge, picture and text. */
export function nodeHtml(
  node: SceneNode,
  index: number,
  box: Box,
  p: Placement,
  glows: readonly number[],
  ctx: LayoutContext,
): Html {
  const slider = box.shape === 'slider';
  const glow = join(
    glows.map(
      (g) =>
        html`<i class="pnx-sc-glow pnx-sc-run-part" data-p="${g}" data-n="${index}" aria-hidden="true"></i>`,
    ),
  );
  const body = slider
    ? sliderBody(node, ctx)
    : html`${node.number === undefined ? NONE : html`<span class="pnx-sc-num">${inline(node.number)}</span>`}${
        box.shape === 'image' ? imageTag(node.image, node.alt ?? node.label, ctx) : NONE
      }${labelOf(node)}${node.sub === undefined ? NONE : html`<span class="pnx-sc-sub">${inline(node.sub)}</span>`}`;
  return html`<div class="pnx-sc-node" data-e="${index}" data-shape="${text(box.shape)}"${attr('data-tone', node.tone)}${attr(
    'data-style',
    node.style,
  )}${attr('data-idle', node.idle === 'none' ? undefined : node.idle)}${attr('data-pnx-morph', node.morph)}${slider ? html` data-no-advance data-prevent-swipe` : NONE} style="${text(
    `${boxStyle(box, p)}${labelSize(node, box)}`,
  )}">${glow}${body}</div>`;
}

/** Group frames: a box around the members with room for the label above them. */
export function groupHtml(
  group: NonNullable<SceneFields['groups']>[number],
  index: number,
  p: Placement,
): Html {
  const members = group.nodes.map((id) => p.boxes.get(id)).filter((b): b is Box => b !== undefined);
  if (members.length === 0) return NONE;
  const pad = 28;
  const x0 = Math.min(...members.map((b) => b.x - b.w / 2)) - pad;
  const x1 = Math.max(...members.map((b) => b.x + b.w / 2)) + pad;
  const y0 =
    Math.min(...members.map((b) => b.y - b.h / 2)) - pad - (group.label === undefined ? 0 : 30);
  const y1 = Math.max(...members.map((b) => b.y + b.h / 2)) + pad;
  const box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  return html`<div class="pnx-sc-group" data-e="${index}"${attr('data-tone', group.tone)} style="${text(boxStyle(box, p))}">${
    group.label === undefined
      ? NONE
      : html`<span class="pnx-sc-group-label">${inline(group.label)}</span>`
  }</div>`;
}

/** The bands of `layout: lanes`, with their label on the left. */
export function lanesHtml(scene: SceneFields, p: Placement): Html {
  if (scene.layout !== 'lanes') return NONE;
  return join(
    (scene.lanes ?? []).map((lane) => {
      const band = p.bands.get(lane.id);
      if (band === undefined) return NONE;
      const style = boxStyle({ x: p.w / 2, y: band.y + band.h / 2, w: p.w, h: band.h }, p);
      return html`<div class="pnx-sc-lane"${attr('data-tone', lane.tone)} style="${text(`${style};--lw:${r2((LANE_LABEL / p.w) * 100)}%`)}"><span class="pnx-sc-lane-label">${inline(lane.label)}</span></div>`;
    }),
  );
}

/** The label of an edge, at the middle of its route, as text that lint can measure. */
export function edgeLabelHtml(edge: Edge, index: number, route: Route, p: Placement): Html {
  if (edge.label === undefined) return NONE;
  const style = `--x:${r2((route.mid.x / p.w) * 100)}%;--y:${r2((route.mid.y / p.h) * 100)}%`;
  return html`<span class="pnx-sc-elabel" data-e="${index}"${attr('data-tone', edge.tone)} style="${text(style)}">${inline(edge.label)}</span>`;
}
