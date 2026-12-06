// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { XML_HEAD, NS } from './xml';

const COLORS: readonly (readonly [string, string])[] = [
  ['dk1', '000000'],
  ['lt1', 'FFFFFF'],
  ['dk2', '1F2937'],
  ['lt2', 'F3F4F6'],
  ['accent1', '2563EB'],
  ['accent2', '0891B2'],
  ['accent3', '16A34A'],
  ['accent4', 'CA8A04'],
  ['accent5', 'DC2626'],
  ['accent6', '7C3AED'],
  ['hlink', '2563EB'],
  ['folHlink', '7C3AED'],
];

const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const line = (w: number): string =>
  `<a:ln w="${w}"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>`;
const effect = '<a:effectStyle><a:effectLst/></a:effectStyle>';

/** A plain theme. The slides are images, so only the structure matters: PowerPoint needs a complete one. */
export function themeXml(name: string): string {
  const scheme = COLORS.map(([id, hex]) =>
    id === 'dk1' || id === 'lt1'
      ? `<a:${id}><a:sysClr val="${id === 'dk1' ? 'windowText' : 'window'}" lastClr="${hex}"/></a:${id}>`
      : `<a:${id}><a:srgbClr val="${hex}"/></a:${id}>`,
  ).join('');
  const font = (tag: string): string =>
    `<a:${tag}><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:${tag}>`;
  return `${XML_HEAD}<a:theme xmlns:a="${NS.a}" name="${name}"><a:themeElements><a:clrScheme name="pnyx">${scheme}</a:clrScheme><a:fontScheme name="pnyx">${font('majorFont')}${font('minorFont')}</a:fontScheme><a:fmtScheme name="pnyx"><a:fillStyleLst>${fill}${fill}${fill}</a:fillStyleLst><a:lnStyleLst>${line(6350)}${line(12700)}${line(19050)}</a:lnStyleLst><a:effectStyleLst>${effect}${effect}${effect}</a:effectStyleLst><a:bgFillStyleLst>${fill}${fill}${fill}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}
