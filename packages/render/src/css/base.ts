// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

const S = RENDER_DEFAULTS.stage.safe;
const T = RENDER_DEFAULTS.type;

/**
 * Reset, stage, slide frame, typography and the pieces every layout shares. --pnx-bd is the 1px rule
 * of cards and tables: the runtime stylesheet widens --pnx-hair at fractional stage scales, and
 * without it (print, static pages) the rule stays 1px.
 */
export const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--pnx-bg);color:var(--pnx-ink)}
body{font-family:var(--pnx-font-body);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;font-feature-settings:"kern","liga","calt"}
h1,h2,h3,p,figure,blockquote,ul,ol{margin:0}
ul,ol{list-style:none;padding:0}
.pnx-slide{overflow:hidden;color:var(--pnx-ink);background:var(--pnx-bg);font-size:var(--pnx-fs-body);line-height:1.35;--pnx-d:1;--pnx-gap:calc(var(--pnx-gap-base)*var(--pnx-d));--pnx-tone:var(--pnx-muted);--pnx-bd:var(--pnx-hair,1px) solid var(--pnx-line)}
.pnx-slide[data-density="compact"]{--pnx-d:.75}
.pnx-slide[data-density="spacious"]{--pnx-d:1.35}
.pnx-slide.pnx-title{flex:none;margin:0;white-space:normal;text-overflow:clip;font-weight:400;font-size:var(--pnx-fs-body)}
.pnx-frame{position:absolute;inset:0;padding:${S.top}px var(--pnx-pad) calc(${S.bottom}px + ${S.footer / 2}px);display:flex;flex-direction:column;justify-content:flex-start;z-index:1}
.pnx-slide[data-align="center"] .pnx-frame{text-align:center;align-items:center}
.pnx-slide[data-align="center"] .pnx-kicker{align-self:center}
.pnx-frame>.pnx-body{flex:1;min-height:0;display:flex;align-items:safe center;width:100%}
/* Content slides hang their block under the title, so every slide starts at the same height. */
.pnx-frame:has(>.pnx-head)>.pnx-body{align-items:flex-start}
.pnx-lead,.pnx-card-text,.pnx-step-text,.pnx-event-text,.pnx-link-note{text-wrap:pretty}
[data-tone="good"]{--pnx-tone:var(--pnx-good)}
[data-tone="bad"]{--pnx-tone:var(--pnx-bad)}
[data-tone="accent"]{--pnx-tone:var(--pnx-accent)}
.pnx-hero,.pnx-heading,.pnx-statement-text,.pnx-stat-label{font-family:var(--pnx-font-heading)}
.pnx-hero{font-size:calc(var(--pnx-fs-hero)*var(--pnx-fit,1));line-height:1.02;font-weight:800;letter-spacing:-.03em;text-wrap:balance}
.pnx-heading{font-size:var(--pnx-fs-title);line-height:1.08;font-weight:700;letter-spacing:-.02em;text-wrap:balance}
.pnx-hero em,.pnx-heading em,.pnx-statement-text em{font-style:normal;color:var(--pnx-accent)}
.pnx-slide[data-accent="true"] :is(.pnx-hero,.pnx-heading){color:var(--pnx-accent)}
.pnx-head{padding-bottom:32px;margin-bottom:48px}
.pnx-kicker{align-self:flex-start;width:fit-content;font-size:${T.caption - 2}px;letter-spacing:.2em;text-transform:uppercase;font-weight:700;color:var(--pnx-accent);margin-bottom:32px}
.pnx-lead{text-wrap:pretty}
strong{font-weight:700;color:inherit}
em{font-style:normal;color:var(--pnx-accent)}
code{font-family:var(--pnx-font-mono);font-size:.86em;padding:.05em .32em;border-radius:10px;background:color-mix(in srgb,var(--pnx-accent) 14%,transparent)}
a{color:var(--pnx-accent);text-underline-offset:.18em}
.pnx-ico{width:1em;height:1em}
.pnx-inline-icon{display:inline-block;width:1em;height:1em;vertical-align:-.14em;color:var(--pnx-accent)}
.pnx-inline-icon .pnx-ico{display:block;width:100%;height:100%}
.pnx-foot{position:absolute;left:var(--pnx-pad);right:var(--pnx-pad);bottom:28px;display:flex;gap:32px;justify-content:space-between;font-size:var(--pnx-fs-footer);line-height:1;letter-spacing:.04em;color:var(--pnx-muted);z-index:2}
.pnx-logo{position:absolute;max-height:56px;max-width:240px;object-fit:contain;z-index:2}
.pnx-logo[data-pos="top-left"]{left:var(--pnx-pad);top:24px}
.pnx-logo[data-pos="top-right"]{right:var(--pnx-pad);top:24px}
.pnx-logo[data-pos="bottom-left"]{left:var(--pnx-pad);bottom:20px}
.pnx-logo[data-pos="bottom-right"]{right:var(--pnx-pad);bottom:20px}
`;
