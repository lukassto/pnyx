// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide } from '@pnyx/core';
import { html } from '../html/safe';
import type { Html } from '../html/safe';
import { buildScene } from '../scene/build';
import { sceneFindings } from '../scene/check';
import { sceneMarkup } from '../scene/markup';
import type { LayoutContext } from './context';
import { head } from './parts';
import type { Layout } from './registry';

type SceneSlide = Extract<Slide, { type: 'scene' }>;

function draw(
  slide: Slide,
  ctx: LayoutContext,
): { html: Html; issues: ReturnType<typeof sceneFindings>; css: string } {
  if (slide.type !== 'scene')
    throw new Error(`Layout "scene" cannot render a "${slide.type}" slide.`);
  const scene: SceneSlide = slide;
  const model = buildScene(scene);
  const drawn = sceneMarkup(scene, model, ctx);
  return {
    html: html`${head(scene.title)}<div class="pnx-body">${drawn.html}</div>`,
    issues: sceneFindings(scene, model),
    css: drawn.css,
  };
}

/**
 * The `scene` slide: a canvas of nodes, edges and packets with its own timeline. It reports its
 * geometry lint with the markup, so the build shows the warnings next to the slide number, and
 * hands its timing rules to the deck stylesheet, so the page keeps one style element.
 */
export const sceneLayout: Layout = {
  type: 'scene',
  fields: [
    'title',
    'caption',
    'canvas',
    'layout',
    'lanes',
    'nodes',
    'edges',
    'groups',
    'packets',
    'steps',
    'drive',
    'interval',
    'repeat',
    'summary',
    'export',
  ],
  // The stylesheet is large and only a deck with a scene needs it, see `designCss`.
  css: '',
  render: (slide, ctx) => draw(slide, ctx).html,
  renderChecked: draw,
};
