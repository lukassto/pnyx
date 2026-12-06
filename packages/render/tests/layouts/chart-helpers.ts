import { parseDeck } from '@pnyx/core';
import type { Slide } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import { deckWith, fileOf, mustTheme } from '../fixtures/deck';

export interface Spec {
  kind: 'bar' | 'line' | 'donut';
  labels: (string | number)[];
  series: { name?: string; values: (string | number)[] }[];
  highlight?: string | number;
  unit?: string;
}

export function svgOf(spec: Spec): string {
  const lines = [
    '::: chart',
    'id: c',
    `kind: ${spec.kind}`,
    `labels: ${JSON.stringify(spec.labels)}`,
    'series:',
    ...spec.series.flatMap((s) => [
      `  - ${s.name === undefined ? '' : `name: ${JSON.stringify(s.name)}`}`.trimEnd(),
      `    values: ${JSON.stringify(s.values)}`,
    ]),
    ...(spec.highlight === undefined ? [] : [`highlight: ${JSON.stringify(spec.highlight)}`]),
    ...(spec.unit === undefined ? [] : [`unit: ${JSON.stringify(spec.unit)}`]),
    ':::',
  ];
  const parsed = parseDeck(
    `---\nschemaVersion: 1\ntitle: T\nlang: en\n---\n\n${lines.join('\n')}\n`,
  );
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  const slides: Slide[] = parsed.value.deck.slides;
  const result = renderDeck({ deck: deckWith(slides), theme: mustTheme('cyan-mint') });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  const html = fileOf(result.value, 'index.html');
  return html.split('<svg class="pnx-chart-svg"')[1]?.split('</svg>')[0] ?? '';
}
export const count = (svg: string, pattern: RegExp): number => svg.match(pattern)?.length ?? 0;
export const texts = (svg: string, cls: string): string[] =>
  [...svg.matchAll(new RegExp(`<text class="${cls}"[^>]*>([^<]*)</text>`, 'g'))].map((m) => m[1]!);

export const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
