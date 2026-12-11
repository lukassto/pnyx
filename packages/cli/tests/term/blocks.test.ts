import { describe, expect, it } from 'vitest';
import { failWith } from '@pnyx/app';
import {
  box,
  header,
  keyHints,
  problemBlock,
  problemBlocks,
  resultLine,
  table,
} from '../../src/term/blocks';
import { clip, makeStyle, strip, visibleLength } from '../../src/term/style';
import { clockTime, elapsed, wrap } from '../../src/term/text';
import { richLines } from '../../src/term/result';

const mono = { s: makeStyle('mono'), width: 80 };
const ascii = { s: makeStyle('mono', 'dark', { unicode: false }), width: 60 };
const colour = { s: makeStyle('truecolor'), width: 60 };
const problem = (code = 'E_FS_NOT_FOUND') => {
  const r = failWith(code as 'E_FS_NOT_FOUND', { path: 'a.md' });
  if (r.ok) throw new Error('expected a failure');
  return { ...r.error[0]!, slide: 3 };
};

describe('blocks', () => {
  it('puts the message first, the code and place dim, and the fix last', () => {
    expect(problemBlock(mono, problem())).toEqual([
      '✗ The file or folder "a.md" does not exist.',
      '  E_FS_NOT_FOUND  slide 3',
      '  ➜ Check the path. Paths are relative to the project folder.',
    ]);
    expect(problemBlock(ascii, problem())[0]).toBe('x The file or folder "a.md" does not exist.');
    expect(problemBlock(colour, problem())[0]).toContain('\u001b[1m');
  });

  it('shows the first few problems and counts the rest with a hint', () => {
    const lines = problemBlocks(mono, [problem(), problem(), problem()], 1, 'pnyx lint');
    expect(lines.at(-1)).toBe('… 2 more, run pnyx lint to see all');
  });

  it('draws a result line with the run time, a table, key hints and a header', () => {
    expect(resultLine(mono, 'ok', 'Built 9 files into dist', 1234)).toBe(
      '✓ Built 9 files into dist  1.2s',
    );
    expect(
      table(mono, [
        ['Deck', 'a'],
        ['Presenter', 'b'],
      ]),
    ).toEqual(['  Deck       a', '  Presenter  b']);
    expect(
      keyHints(mono, [
        ['d', 'deck'],
        ['q', 'quit'],
      ]),
    ).toBe('  d deck · q quit');
    expect(
      keyHints(ascii, [
        ['d', 'deck'],
        ['q', 'quit'],
      ]),
    ).toBe('  d deck - q quit');
    expect(header(mono, 'pnyx dev', 'deck.md')).toBe('◆ pnyx dev  deck.md');
  });

  it('boxes lines with a title and keeps the box inside the width', () => {
    expect(box(mono, ['one', 'three'], 'Next')).toEqual([
      '╭─ Next ─╮',
      '│ one    │',
      '│ three  │',
      '╰────────╯',
    ]);
    expect(box(ascii, ['xy'])).toEqual(['+----+', '| xy |', '+----+']);
    const wide = box({ ...mono, width: 20 }, ['x'.repeat(40)]);
    expect(wide.every((l) => visibleLength(l) <= 20)).toBe(true);
  });

  it('renders a check list above the result and the next steps under it', () => {
    const lines = richLines(
      mono,
      {
        title: '3 checks passed',
        checks: [{ status: 'warn', label: 'chromium', detail: 'missing', fix: 'Install it.' }],
        next: ['Run pnyx dev'],
      },
      50,
    );
    expect(lines).toEqual([
      '▲ chromium  missing',
      '  ➜ Install it.',
      '',
      '✓ 3 checks passed',
      '',
      '  Next',
      '  ➜ Run pnyx dev',
    ]);
  });
});

describe('text', () => {
  it('wraps at spaces and cuts words longer than the width', () => {
    expect(wrap('aaa bbb ccc', 8)).toEqual(['aaa bbb', 'ccc']);
    expect(wrap('x'.repeat(20), 8)).toEqual(['xxxxxxxx', 'xxxxxxxx', 'xxxx']);
  });
  it('formats run times and the time of day', () => {
    expect([elapsed(12), elapsed(1500), elapsed(65_000)]).toEqual(['12ms', '1.5s', '1m 05s']);
    expect(clockTime(new Date(2026, 0, 1, 9, 5, 7).getTime())).toBe('09:05:07');
  });
  it('clips styled text and links to the visible width and closes the styles', () => {
    const s = makeStyle('truecolor', 'dark', { links: true });
    const line = s.link('https://example.org', s.mint('a long link text here'));
    const cut = clip(line, 10);
    expect(visibleLength(cut)).toBe(10);
    expect(strip(cut)).toBe('a long li…');
    expect(cut).toContain('\u001b]8;;https://example.org\u001b\\');
    expect(makeStyle('truecolor').link('https://example.org', 'x')).toBe('x');
  });
});
