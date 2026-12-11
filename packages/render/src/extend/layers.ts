// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, errorIssue, layerShowsOn, warningIssue } from '@pnyx/core';
import type { Issue, LayerItem, Slide } from '@pnyx/core';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import type { ImageRef } from '../layouts/context';
import type { AssetMap } from '../types';

const D = DEFAULTS.design;

/** A number the page may carry: clamped to its range and cut to three decimals. */
const num = (value: number, min: number, max: number): string =>
  String(Number(Math.min(max, Math.max(min, value)).toFixed(3)));

/** The layers that show on a slide: its own list, `none`, or the theme's, filtered by `on`. */
export function layersFor(slide: Slide, theme: readonly LayerItem[] | undefined): LayerItem[] {
  const own = slide.layers;
  if (own === 'none') return [];
  return (own ?? theme ?? []).filter((layer) => layerShowsOn(layer.on, slide.type));
}

/** The scrim of a layer: its own, or the safe default under a picture that covers the slide. */
const scrimOf = (layer: LayerItem): number =>
  layer.scrim ?? (layer.position === 'full' ? D.layerScrimFull : 0);

/** The custom properties of one layer, every value a number this module formatted. */
function layerStyle(layer: LayerItem): string {
  const parts = [
    `--pnx-ls:${num(layer.size ?? D.layerSize.initial, D.layerSize.min, D.layerSize.max)}%`,
    `--pnx-lo:${num(layer.opacity ?? D.layerOpacity.initial, D.layerOpacity.min, D.layerOpacity.max)}`,
  ];
  if (layer.blur !== undefined && layer.blur > 0)
    parts.push(`--pnx-lb:${num(layer.blur, 0, D.maxBlurPx)}px`);
  return parts.join(';');
}

/**
 * The layer markup of one slide, behind the frame. Each picture is an `<img>`, so an SVG never runs
 * a script, and every attribute value is a closed name or a number from `layerStyle`.
 */
export function layersHtml(
  layers: readonly LayerItem[],
  image: (src: string) => ImageRef | undefined,
): Html {
  const parts = layers.flatMap((layer) => {
    const ref = image(layer.image);
    if (ref === undefined) return [];
    const scrim = scrimOf(layer);
    const img = html`<img
      class="pnx-layer"
      src="${text(ref.url)}"
      alt=""
      decoding="async"
      data-pos="${text(layer.position ?? 'right')}"
      data-fade="${text(layer.fade ?? 'none')}"
      style="${text(layerStyle(layer))}"
    />`;
    const veil =
      scrim > 0
        ? html`<div class="pnx-layer-scrim" style="--pnx-lsc:${text(num(scrim, 0, D.maxScrim))}"></div>`
        : NONE;
    return [html`${img}${veil}`];
  });
  return parts.length === 0
    ? NONE
    : html`<div class="pnx-layers" aria-hidden="true">${join(parts)}</div>`;
}

const UNSAFE_SVG =
  /<script|<foreignobject|\son[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=\s*["']?\s*(?!#)[^\s"'>]|<!entity|@import|url\(\s*["']?\s*(?!#)/i;

/** Whether an SVG file is plain drawing: no script, no handler, no reference to another file. */
function isPlainSvg(bytes: Uint8Array): boolean {
  return !UNSAFE_SVG.test(new TextDecoder().decode(bytes));
}

/** Errors for layer pictures that are SVG files with active or linked content. */
export function unsafeLayerIssues(paths: readonly string[], assets: AssetMap): Issue[] {
  return [...new Set(paths)].flatMap((src) => {
    const bytes = assets[src];
    if (bytes === undefined || !/\.svg$/i.test(src) || isPlainSvg(bytes)) return [];
    return [errorIssue('E_RENDER_LAYER_UNSAFE', { src }, { path: 'layers' })];
  });
}

const CORNERS: readonly string[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/** A warning for a strong layer behind the text of a slide that has no veil over it. */
export function strongLayerIssues(
  layers: readonly LayerItem[],
  where: { slide?: number },
): Issue[] {
  return layers.flatMap((layer) => {
    const opacity = layer.opacity ?? D.layerOpacity.initial;
    const behindText = !CORNERS.includes(layer.position ?? 'right');
    if (!behindText || opacity < D.strongOpacity || scrimOf(layer) >= D.strongScrim) return [];
    return [
      warningIssue(
        'E_RENDER_LAYER_STRONG',
        { src: layer.image, opacity, scrim: D.strongScrim },
        { path: 'layers', ...where },
      ),
    ];
  });
}
