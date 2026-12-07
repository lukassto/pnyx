import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { bannerLines } from '../../src/banner';

const root = path.resolve(import.meta.dirname, '../../../..');
const bin = path.join(root, 'packages/cli/dist/bin.js');

/** Text lines of a card, with the tspans of each line joined. */
function cardLines(file: string): string[] {
  const svg = readFileSync(path.join(root, file), 'utf8');
  const unescape = (s: string): string =>
    s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  return [...svg.matchAll(/<text x="28"[^>]*>(.*?)<\/text>/g)].map((m) =>
    unescape((m[1] ?? '').replace(/<[^>]+>/g, '')),
  );
}

describe('README quick start cards', () => {
  it('are small and say the same in both colour schemes', () => {
    for (const f of ['assets/quickstart-dark.svg', 'assets/quickstart-light.svg'])
      expect(readFileSync(path.join(root, f)).length, f).toBeLessThan(20 * 1024);
    expect(cardLines('assets/quickstart-dark.svg')).toEqual(
      cardLines('assets/quickstart-light.svg'),
    );
  });

  it('show the banner and what `new` prints with the answers given as flags', () => {
    const work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-card-')));
    try {
      const r = spawnSync(
        process.execPath,
        [bin, 'new', 'my-talk', '--yes', '--title', 'Why decks are text'],
        { cwd: work, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } },
      );
      const printed = `${r.stderr}${r.stdout}`
        .split('\n')
        .map((l) => l.trimEnd())
        .filter((l) => l !== '' && !l.startsWith('pnyx create '));
      const lines = cardLines('assets/quickstart-dark.svg');
      for (const line of printed) expect(lines, line).toContain(line);
      // The banner needs a terminal, so the card is checked against the lines the banner renders.
      const plan = {
        show: true,
        animate: false,
        profile: 'mono',
        ground: 'dark',
        compact: false,
        reason: 'terminal',
      } as const;
      const version = '0.0.0';
      for (const line of bannerLines(plan, version).map((l) => l.trimEnd()))
        if (line !== '') expect(lines, line).toContain(line);
      expect(
        lines.some((l) => /^Deck: +http:\/\/127\.0\.0\.1:\d+\/index\.html#token=\.\.\.$/.test(l)),
      ).toBe(true);
      expect(
        lines.some((l) =>
          /^Presenter: +http:\/\/127\.0\.0\.1:\d+\/notes\.html#token=\.\.\.$/.test(l),
        ),
      ).toBe(true);
    } finally {
      rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  });
});
