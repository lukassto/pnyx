// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { flowCss } from '../layouts/steps-css';
import { SCENE_CSS } from '../scene/static-css';

/**
 * Layers sit between the slide background (z-index 0) and the frame (z-index 1). Positions and
 * fades are closed names, sizes and opacities come from custom properties the renderer wrote.
 */
const LAYER_CSS = `
.pnx-layers{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}
.pnx-layer{position:absolute;display:block;height:var(--pnx-ls);width:auto;max-width:none;opacity:var(--pnx-lo);filter:blur(var(--pnx-lb,0px))}
.pnx-layer[data-pos="full"]{inset:0;width:100%;height:100%;object-fit:cover}
.pnx-layer[data-pos="center"]{left:50%;top:50%;transform:translate(-50%,-50%)}
.pnx-layer[data-pos="left"]{left:0;top:50%;transform:translateY(-50%)}
.pnx-layer[data-pos="right"]{right:0;top:50%;transform:translateY(-50%)}
.pnx-layer[data-pos="top"]{top:0;left:50%;transform:translateX(-50%)}
.pnx-layer[data-pos="bottom"]{bottom:0;left:50%;transform:translateX(-50%)}
.pnx-layer[data-pos="top-left"]{top:0;left:0}
.pnx-layer[data-pos="top-right"]{top:0;right:0}
.pnx-layer[data-pos="bottom-left"]{bottom:0;left:0}
.pnx-layer[data-pos="bottom-right"]{bottom:0;right:0}
.pnx-layer[data-fade="left"]{mask-image:linear-gradient(to left,var(--pnx-bg) 40%,transparent)}
.pnx-layer[data-fade="right"]{mask-image:linear-gradient(to right,var(--pnx-bg) 40%,transparent)}
.pnx-layer[data-fade="top"]{mask-image:linear-gradient(to top,var(--pnx-bg) 40%,transparent)}
.pnx-layer[data-fade="bottom"]{mask-image:linear-gradient(to bottom,var(--pnx-bg) 40%,transparent)}
.pnx-layer-scrim{position:absolute;inset:0;background:var(--pnx-bg);opacity:var(--pnx-lsc)}`;

/** The number in the footer row, beside the pnyx mark when the mark is on. */
const NUMBER_CSS = `
.pnx-foot[data-num="left"]{justify-content:flex-start}
.pnx-foot[data-num="right"]>.pnx-slide-num:only-child{margin-left:auto}
.pnx-slide:has(>[data-pnx-watermark]) .pnx-foot[data-num]{right:calc(var(--pnx-pad) + 160px*var(--pnx-k,1))}
.pnx-slide-num{font-family:var(--pnx-font-mono);font-variant-numeric:tabular-nums;letter-spacing:.08em;color:var(--pnx-muted);white-space:nowrap}`;

/** A bar along the top or bottom edge, as long as the share of slides shown so far. */
const PROGRESS_CSS = `
.pnx-slide-progress{position:absolute;left:0;right:0;height:var(--pnx-sph);z-index:2;pointer-events:none;background:color-mix(in srgb,var(--pnx-ink) 8%,transparent)}
.pnx-slide-progress[data-pos="top"]{top:0}
.pnx-slide-progress[data-pos="bottom"]{bottom:0}
.pnx-slide-progress::after{content:"";position:absolute;inset:0;transform:scaleX(var(--pnx-sp));transform-origin:0 50%;background:linear-gradient(90deg,var(--pnx-accent),var(--pnx-accent-alt))}`;

/** CSS of the design features a deck uses, found by their classes in the rendered slides. */
export function designCss(sections: readonly string[]): string {
  const all = sections.join('');
  return [
    all.includes('class="pnx-layers"') ? LAYER_CSS : '',
    all.includes('class="pnx-slide-num"') ? NUMBER_CSS : '',
    all.includes('class="pnx-slide-progress"') ? PROGRESS_CSS : '',
    flowCss(all),
    all.includes('class="pnx-sc ') ? SCENE_CSS : '',
  ]
    .filter((part) => part !== '')
    .join('\n');
}
