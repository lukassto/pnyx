// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

const F = RENDER_DEFAULTS.stage.fill;
const T = RENDER_DEFAULTS.type;
/** The spacing grid the lint checks positions against: the side margin snaps to it. */
const GRID = RENDER_DEFAULTS.stage.spacing[0];
// `:where` keeps the specificity of the plain class, so theme and author rules still win.
const FILL = ':where(html[data-aspect="fill"])';

/**
 * Sizes of the live stage as lengths for author CSS: `--pnx-stage-w`, `--pnx-stage-h` and
 * `--pnx-u`, one hundredth of the stage height. The runtime keeps `--pnx-w` and `--pnx-h` on the
 * stage, so they hold for fixed and `fill` stages, on screen and in print.
 */
export const STAGE_UNITS_CSS =
  '.pnx-stage{--pnx-stage-w:calc(var(--pnx-w,1920)*1px);--pnx-stage-h:calc(var(--pnx-h,1080)*1px);--pnx-u:calc(var(--pnx-h,1080)*1px/100)}';

/**
 * What a `fill` stage adds. The band beyond the widest or narrowest shape shows the slide
 * background, so the letterbox reads as part of the slide. On a canvas wider than `content` the
 * content area stops growing and the side margins take the rest, snapped to the spacing grid
 * where the browser has `round()`, and running text keeps a
 * readable measure. The footer and the kicker grow with a taller canvas like on the 16:10 and 4:3
 * stages. Each slide is a size container, so author CSS can use `cqw` and `cqh`.
 */
export function fillCss(): string {
  const lift = `var(--pnx-h,${F.base[1]})/${F.base[1]}`;
  return [
    // Full specificity: the chrome stylesheet comes later and sets the viewport colour too.
    `html[data-aspect="fill"] .pnx-viewport{background:var(--pnx-bg)}`,
    `${FILL} .pnx-slide{container:pnx-slide/size}`,
    `${FILL} .pnx-slide{--pnx-side:max(var(--pnx-pad),calc((var(--pnx-stage-w) - ${F.content}px)/2));--pnx-side:max(var(--pnx-pad),round(down,(var(--pnx-stage-w) - ${F.content}px)/2,${GRID}px))}`,
    `${FILL} .pnx-frame{padding-inline:var(--pnx-side)}`,
    `${FILL} .pnx-foot{left:var(--pnx-side);right:var(--pnx-side)}`,
    `${FILL} :is(.pnx-lead,.pnx-card-text,.pnx-step-text,.pnx-event-text,.pnx-link-note,.pnx-quote-text,.pnx-statement-text){max-width:min(100%,${F.measure}px)}`,
    `${FILL} .pnx-foot{font-size:calc(var(--pnx-fs-footer)*${lift})}`,
    `${FILL} .pnx-kicker{font-size:calc(${T.caption - 2}px*${lift})}`,
  ].join('\n');
}
