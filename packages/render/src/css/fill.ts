// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

const F = RENDER_DEFAULTS.stage.fill;
const S = RENDER_DEFAULTS.stage.safe;
/** The spacing grid the lint checks positions against: the side margin snaps to it. */
const GRID = RENDER_DEFAULTS.stage.spacing[0];
// `:where` keeps the specificity of the plain class, so theme and author rules still win.
const FILL = ':where(html[data-aspect="fill"])';
/**
 * Icons, dots and markers are drawn for a canvas three quarters as wide as the smallest fill canvas.
 * A fill canvas is wider than that, so they grow with the canvas width, up to a ceiling, to stay in
 * proportion to the text and the cards. `--pnx-k` is that factor, 1 on every fixed frame.
 */
const GLYPH_MAX = 1.8;

/**
 * Sizes of the live stage as lengths for author CSS: `--pnx-stage-w`, `--pnx-stage-h` and
 * `--pnx-u`, one hundredth of the stage height. The render writes `--pnx-w` and `--pnx-h` on the
 * stage and the runtime keeps them current, for fixed frames and `fill` stages, on screen and in print.
 */
export const STAGE_UNITS_CSS =
  '.pnx-stage{--pnx-stage-w:calc(var(--pnx-w)*1px);--pnx-stage-h:calc(var(--pnx-h)*1px);--pnx-u:calc(var(--pnx-h)*1px/100)}';

/** The side margin of each density, as a share of the stage width. */
function sideCss(): string {
  return Object.entries(F.density)
    .map(([name, d]) =>
      name === 'comfortable'
        ? `${FILL} .pnx-slide{--pnx-side-share:${d.side}}`
        : `:where(html[data-aspect="fill"][data-stage-density="${name}"]) .pnx-slide{--pnx-side-share:${d.side}}`,
    )
    .join('\n');
}

/**
 * What a `fill` stage adds. The band beyond the widest or narrowest shape shows the slide
 * background, so the window reads as one surface. The content sits a small inset from every edge,
 * a share of the stage width set by the density and snapped to the spacing grid where the browser
 * has `round()`; it becomes `--pnx-pad`, so the title, the content, the footer, the logo and the
 * pnyx mark share it, while backgrounds and layers run to the edges. Grids and cards use the whole
 * width; only running text keeps a measure. Headings take the screen sizes of the config. Each
 * slide is a size container, so author CSS can use `cqw` and `cqh`.
 */
export function fillCss(): string {
  const T = F.type;
  const title = (units: number): string => `calc(${units}px*var(--pnx-scale-title))`;
  const share = `var(--pnx-stage-w)*var(--pnx-side-share)`;
  return [
    // Full specificity: the chrome stylesheet comes later and sets the viewport colour too.
    `html[data-aspect="fill"] .pnx-viewport{background:var(--pnx-edge,var(--pnx-bg))}`,
    `html[data-aspect="fill"]{--pnx-fs-hero:${title(T.hero)};--pnx-fs-statement:${title(T.statement)};--pnx-fs-title:${title(T.title)}}`,
    `${FILL} .pnx-slide{container:pnx-slide/size;--pnx-k:clamp(1,calc(var(--pnx-w)/${F.canvas[0]}*4/3),${GLYPH_MAX})}`,
    sideCss(),
    `${FILL} .pnx-slide{--pnx-side:calc(${share});--pnx-side:round(down,${share},${GRID}px);--pnx-pad:var(--pnx-side)}`,
    `${FILL} .pnx-frame{padding:var(--pnx-side) var(--pnx-side) calc(var(--pnx-side) + ${S.footer}px)}`,
    `${FILL} .pnx-foot{bottom:var(--pnx-side);font-size:calc(var(--pnx-fs-footer)*var(--pnx-k,1))}`,
    `${FILL} :is(.pnx-lead,.pnx-link-note,.pnx-quote-text,.pnx-statement-text){max-width:min(100%,${F.measure}em)}`,
  ].join('\n');
}
