// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { SceneFields } from '@pnyx/core';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { LayoutContext } from '../layouts/context';
import type { SceneModel } from './build';
import { edgeLabelHtml, groupHtml, lanesHtml, nodeHtml } from './parts';
import { arrowHead, pathData } from './route';
import { sceneCss } from './scene-css';

type Edge = NonNullable<SceneFields['edges']>[number];

/** A number for an attribute: the schema checked it, a page that is data might not have. */
const finite = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

/** Radius of a packet in canvas units. */
const DOT = 12;

const attr = (name: string, value: string | undefined): Html =>
  value === undefined ? NONE : html` ${text(name)}="${text(value)}"`;

function edgeSvg(edge: Edge, i: number, model: SceneModel, base: number): Html {
  const route = model.routes[i];
  if (route === undefined) return NONE;
  const first = route.segs[0];
  const last = route.segs.at(-1);
  const arrow = edge.arrow ?? 'end';
  const heads = [
    ...(last !== undefined && (arrow === 'end' || arrow === 'both') ? [arrowHead(last)] : []),
    ...(first !== undefined && (arrow === 'start' || arrow === 'both')
      ? [arrowHead({ k: 'L', a: first.k === 'L' ? first.b : first.c1, b: first.a })]
      : []),
  ];
  const draw = edge.draw === true && edge.flow !== true;
  return html`<g class="pnx-sc-edge" data-e="${base + i}"${attr('data-tone', edge.tone)}${edge.flow === true ? html` data-flow` : NONE}${
    edge.dashed === true ? html` data-dashed` : NONE
  }><path class="pnx-sc-line" d="${text(pathData(route.segs))}"${draw ? html` pathLength="1"` : NONE} />${join(
    heads.map((d) => html`<path class="pnx-sc-head" d="${text(d)}" />`),
  )}</g>`;
}

function packetsSvg(scene: SceneFields, model: SceneModel): Html {
  return join(
    model.packets.map((p) => {
      const tone = scene.packets?.[p.index]?.tone;
      return join(
        p.motion.runners.map(
          (r) =>
            html`<circle class="pnx-sc-run" data-p="${p.index}" data-t="${r.track}"${attr('data-tone', tone)} r="${Math.round(DOT * (0.45 + 0.55 * r.scale) * 10) / 10}" fill-opacity="${r.scale}" style="${text(`animation-delay:${r.delayMs}ms`)}" />`,
        ),
      );
    }),
  );
}

/** Hidden markers that give a click-driven scene its build steps, so sync and print know them. */
function ticks(model: SceneModel): Html {
  if (model.auto) return NONE;
  return join(
    Array.from(
      { length: model.timeline.count },
      (_v, i) => html`<i class="pnx-tick" data-build="${i + 1}" hidden></i>`,
    ),
  );
}

function captions(scene: SceneFields, model: SceneModel): Html {
  const caps = model.timeline.captions;
  if (caps.length === 0 && scene.summary === undefined) return NONE;
  return html`<div class="pnx-sc-caps"${scene.summary === undefined ? NONE : html` data-sum`}>${join(
    caps.map((c, i) => html`<p class="pnx-sc-cap" data-c="${i}">${inline(c)}</p>`),
  )}${scene.summary === undefined ? NONE : html`<p class="pnx-sc-sum">${inline(scene.summary)}</p>`}</div>`;
}

function driveAttrs(scene: SceneFields, model: SceneModel): Html {
  if (!model.auto) return NONE;
  return html` data-drive="auto" data-count="${model.timeline.count}" data-interval="${finite(scene.interval, 2400)}" data-repeat="${text(scene.repeat ?? 'once')}"`;
}

/** The markup of a scene (lanes, groups, the drawing, nodes, labels, captions) and its own rules. */
export function sceneMarkup(
  scene: SceneFields,
  model: SceneModel,
  ctx: LayoutContext,
): { html: Html; css: string } {
  const p = model.placement;
  const nodes = scene.nodes.length;
  const edges = scene.edges ?? [];
  const style = sceneCss({
    scope: model.scope,
    auto: model.auto,
    timeline: model.timeline,
    parts: model.parts,
    sliderIndex:
      scene.nodes.findIndex((n) => n.shape === 'slider') >= 0
        ? scene.nodes.findIndex((n) => n.shape === 'slider')
        : undefined,
    packets: model.packets,
    nodeIndex: model.nodeIndex,
  });
  const ratio = Math.round((p.w / p.h) * 10000) / 10000;
  const sizing = `--pnx-sc-ratio:${ratio};--pnx-sc-u:${Math.round((100 / p.w) * 100000) / 100000}cqw;aspect-ratio:${p.w}/${p.h}`;
  const markup = html`<div class="pnx-sc ${text(model.scope)}"${driveAttrs(scene, model)}>
    <div class="pnx-sc-box" style="${text(sizing)}">
      ${lanesHtml(scene, p)}
      ${join((scene.groups ?? []).map((g, i) => groupHtml(g, nodes + edges.length + i, p)))}
      <svg class="pnx-sc-svg" viewBox="0 0 ${p.w} ${p.h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        ${join(edges.map((e, i) => edgeSvg(e, i, model, nodes)))}${packetsSvg(scene, model)}
      </svg>
      ${join(
        edges.map((e, i) => {
          const r = model.routes[i];
          return r === undefined ? NONE : edgeLabelHtml(e, nodes + i, r, p);
        }),
      )}
      ${join(
        scene.nodes.map((n, i) => {
          const b = p.boxes.get(n.id);
          return b === undefined ? NONE : nodeHtml(n, i, b, p, model.glows.get(i) ?? [], ctx);
        }),
      )}
    </div>
    ${captions(scene, model)}${ticks(model)}
  </div>`;
  return { html: markup, css: style };
}
