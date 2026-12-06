// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

type Aspect = keyof typeof RENDER_DEFAULTS.stage.heights;

/**
 * Page size equal to the stage, one slide per page, backgrounds kept, chrome and animation off.
 * Notes live on their own page and are never part of the deck page. The runtime adds the same
 * layout for `?print` through the `pnx-print` class.
 */
export function printCss(aspect: Aspect): string {
  const w = RENDER_DEFAULTS.stage.width;
  const h = RENDER_DEFAULTS.stage.heights[aspect];
  return [
    `@page{size:${w}px ${h}px;margin:0}`,
    '@media print{',
    `html,body{height:auto;background:var(--pnx-paper);-webkit-print-color-adjust:exact;print-color-adjust:exact}`,
    '.pnx-viewport,.pnx-stage{position:static!important;transform:none!important;width:auto!important;height:auto!important;overflow:visible!important}',
    `.pnx-slide{position:relative!important;visibility:visible!important;opacity:1!important;width:${w}px;height:${h}px;break-after:page;page-break-after:always;break-inside:avoid;overflow:hidden}`,
    '[data-anim],[data-build]{animation:none!important;opacity:1!important;visibility:visible!important;transform:none!important}',
    '[data-anim="stagger"]>*{animation:none!important;opacity:1!important}',
    '.pnx-slide::before,.pnx-slide::after{animation:none!important}',
    '}',
  ].join('\n');
}
