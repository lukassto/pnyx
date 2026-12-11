// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Deck, Issue, Look, Theme, TrustLevel } from '@pnyx/core';
import { resolveInlineIcons } from '../html/inline-icons';
import { html } from '../html/safe';
import type { Html } from '../html/safe';
import { layersFor, layersHtml, strongLayerIssues } from '../extend/layers';
import { applyMotion } from '../extend/motion';
import { renderLook } from '../extend/look';
import type { LayoutContext, ImageRef } from '../layouts/context';
import type { Layout, LayoutRegistry } from '../layouts/registry';
import { numberingOf } from './numbering';
import { renderSlideHtml } from './slide';
import {
  layoutKey,
  layoutProblem,
  missingVideoProblem,
  trustProblem,
  unknownIconProblems,
} from './slide-problems';

/** The slide sections with what rendering them collected. */
export interface RenderedSlides {
  readonly sections: readonly Html[];
  readonly steps: readonly number[];
  readonly backgrounds: ReadonlySet<string>;
  /** Stylesheet rules that single slides added, such as the timing of a scene. */
  readonly css: readonly string[];
  readonly errors: readonly Issue[];
  readonly warnings: readonly Issue[];
}

/** What `renderSlides` needs besides the deck: ports, layouts, looks and brand assets. */
export interface SlidesInput {
  readonly deck: Deck;
  readonly theme: Theme;
  readonly ctx: LayoutContext;
  readonly registry: LayoutRegistry;
  readonly looks: readonly Look[];
  readonly level: TrustLevel;
  readonly logo: ImageRef | undefined;
  readonly video: (src: string) => string | undefined;
  readonly mark?: Html;
}

/** What the slides collect while they render: problems, build steps and used background files. */
interface Collected {
  readonly errors: Issue[];
  readonly warnings: Issue[];
  readonly steps: number[];
  readonly backgrounds: Set<string>;
  readonly css: string[];
}

/** The markup of one layout with its inline icons resolved, and the issues it reported. */
function drawLayout(
  layout: Layout,
  slide: Deck['slides'][number],
  ctx: LayoutContext,
  number: number,
  out: Collected,
): string {
  const checked = layout.renderChecked?.(slide, ctx);
  const drawn = resolveInlineIcons(String(checked?.html ?? layout.render(slide, ctx)), ctx.icons);
  if (checked?.css !== undefined && checked.css !== '' && !out.css.includes(checked.css))
    out.css.push(checked.css);
  for (const issue of checked?.issues ?? [])
    (issue.severity === 'error' ? out.errors : out.warnings).push({ ...issue, slide: number });
  out.errors.push(...unknownIconProblems(drawn.unknown, ctx.icons, number));
  return drawn.markup;
}

/** Renders every slide with its layout, look and motion. Problems are collected, not thrown. */
export function renderSlides(input: SlidesInput): RenderedSlides {
  const { deck, ctx, registry, looks } = input;
  const out: Collected = { errors: [], warnings: [], steps: [], backgrounds: new Set(), css: [] };
  const numbering = numberingOf(deck, input.theme, input.mark !== undefined);
  const sections = deck.slides.map((slide, index) => {
    const number = index + 1;
    out.steps.push(0);
    const layout = registry.resolve(layoutKey(slide));
    const problem =
      trustProblem(slide, number, input.level) ?? layoutProblem(slide, number, layout, registry);
    if (problem !== undefined || layout === undefined) {
      if (problem !== undefined) out.errors.push(problem);
      return html``;
    }
    const look = looks[index] ?? {};
    const motion = applyMotion(
      drawLayout(layout, slide, ctx, number, out),
      look.anim,
      look.build,
      input.theme.motion,
    );
    if (Array.isArray(slide.layers))
      out.warnings.push(...strongLayerIssues(layersFor(slide, undefined), { slide: number }));
    out.steps[index] = motion.steps;
    const slideLook = renderLook(look, (src) => ctx.image(src), input.video);
    slideLook.used.forEach((name) => out.backgrounds.add(name));
    const missing = missingVideoProblem(look, slideLook.used, number);
    if (missing !== undefined) out.warnings.push(missing);
    return renderSlideHtml(slide, index, {
      deck,
      theme: input.theme,
      ctx,
      layout,
      logo: input.logo,
      body: motion.html as Html,
      look: slideLook,
      layers: layersHtml(layersFor(slide, input.theme.layers), (src) => ctx.image(src)),
      numbering,
      total: deck.slides.length,
      ...(input.mark === undefined ? {} : { mark: input.mark }),
    });
  });
  return {
    sections,
    steps: out.steps,
    backgrounds: out.backgrounds,
    css: out.css,
    errors: out.errors,
    warnings: out.warnings,
  };
}
