// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { anim } from '../css/animations';
import { html } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { fitAttr } from './fit';
import { kicker } from './parts';

export const statementLayout = defineLayout('statement', {
  fields: ['text', 'kicker'],
  css: `
.pnx-statement .pnx-frame{justify-content:safe center}
.pnx-statement .pnx-statement-text{font-family:var(--pnx-font-heading);font-size:calc(var(--pnx-fs-statement)*var(--pnx-fit,1));line-height:1.08;font-weight:700;letter-spacing:-.025em;max-width:1560px;text-wrap:balance}
.pnx-statement .pnx-statement-text em{font-style:normal;color:var(--pnx-accent)}
.pnx-statement[data-align="center"] .pnx-statement-text{margin:0 auto}`,
  render: (slide) =>
    html`${kicker(slide.kicker)}
      <p class="pnx-statement-text" ${anim()}${fitAttr(slide.text, 'statement')}>${inline(slide.text, { breaks: true })}</p>`,
});
