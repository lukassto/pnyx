import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { deckWith, fileOf, mustRender } from '../fixtures/deck';

const table = {
  type: 'table',
  id: 'compare',
  notes: '',
  columns: ['', 'VM', 'Docker'],
  rows: [['Start time', 'Minutes', 'Seconds']],
  highlight: 1,
} as unknown as Slide;

describe('table layout', () => {
  it('renders an empty header cell as an empty th that keeps its column', () => {
    const html = fileOf(mustRender(deckWith([table])), 'index.html');
    const head = /<thead>([\s\S]*?)<\/thead>/.exec(html)?.[1] ?? '';
    const cells = head.match(/<th[^>]*>[\s\S]*?<\/th>/g) ?? [];
    expect(cells).toHaveLength(3);
    expect(cells[0]).toMatch(/^<th class="pnx-col-hl">\s*<\/th>$/);
    expect(cells[1]).toContain('VM');
  });
});
