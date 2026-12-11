// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { highlightedColumns } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, join } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { head } from './parts';

export const tableLayout = defineLayout('table', {
  fields: ['title', 'columns', 'rows', 'highlight'],
  css: `
.pnx-table .pnx-body{container-type:size}
.pnx-table .pnx-data-table{width:100%;border-collapse:separate;border-spacing:0;height:72cqh;font-size:calc(40px*var(--pnx-scale-body));line-height:1.22;font-variant-numeric:tabular-nums;overflow:hidden;border:var(--pnx-bd);border-radius:var(--pnx-radius-card);background:var(--pnx-surface)}
.pnx-table th{padding:0 40px;text-align:left;font-size:max(22px,calc(24px*var(--pnx-scale-body)));font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--pnx-muted);background:var(--pnx-bg-alt);border-bottom:2px solid var(--pnx-line)}
.pnx-table td{padding:32px 40px;vertical-align:middle;border-bottom:var(--pnx-bd)}
.pnx-table tr:last-child td{border-bottom:0}
.pnx-table [data-rows="5"],.pnx-table [data-rows="6"]{font-size:calc(30px*var(--pnx-scale-body));line-height:1.18}
.pnx-table [data-rows="5"] td,.pnx-table [data-rows="6"] td{padding:14px 24px}
.pnx-table [data-rows="5"] th,.pnx-table [data-rows="6"] th{padding:18px 24px;font-size:22px}
.pnx-table [data-rows="1"] td{height:42.35cqh}
.pnx-table [data-rows="1"] th{height:29.65cqh}
.pnx-table [data-rows="2"] td{height:26.67cqh}
.pnx-table [data-rows="2"] th{height:18.67cqh}
.pnx-table [data-rows="3"] td{height:19.46cqh}
.pnx-table [data-rows="3"] th{height:13.62cqh}
.pnx-table [data-rows="4"] td{height:15.32cqh}
.pnx-table [data-rows="4"] th{height:10.72cqh}
.pnx-table [data-cols="5"] td:first-child{font-weight:600}
.pnx-table [data-rows="4"] td{padding:22px 36px}
.pnx-table td:first-child{font-weight:700;color:var(--pnx-ink)}
.pnx-table td:not(:first-child){color:var(--pnx-muted)}
.pnx-table .pnx-col-hl{background:color-mix(in srgb,var(--pnx-accent) 12%,transparent);color:var(--pnx-ink)!important;font-weight:600}
.pnx-table th.pnx-col-hl{color:var(--pnx-accent);background:color-mix(in srgb,var(--pnx-accent) 18%,var(--pnx-bg-alt));box-shadow:inset 0 -4px 0 var(--pnx-accent)}`,
  render: (slide) => {
    const lit = new Set(highlightedColumns(slide.highlight));
    return html`${head(slide.title)}
      <div class="pnx-body">
        <table
          class="pnx-data-table"
          ${anim()}
          data-rows="${slide.rows.length}"
          data-cols="${slide.columns.length}"
        >
          <thead>
            <tr>
              ${join(
                slide.columns.map((c, i) =>
                  lit.has(i + 1)
                    ? html`<th class="pnx-col-hl">${inline(c)}</th>`
                    : html`<th>${inline(c)}</th>`,
                ),
              )}
            </tr>
          </thead>
          <tbody>
            ${join(
              slide.rows.map(
                (row) =>
                  html`<tr>
                    ${join(
                      row.map((cell, i) =>
                        lit.has(i + 1)
                          ? html`<td class="pnx-col-hl">${inline(cell)}</td>`
                          : html`<td>${inline(cell)}</td>`,
                      ),
                    )}
                  </tr>`,
              ),
            )}
          </tbody>
        </table>
      </div>`;
  },
});
