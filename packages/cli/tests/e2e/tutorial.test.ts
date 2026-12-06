import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { chromium } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cliArgs, words } from '../helpers/doc-commands';

const pkg = path.resolve(import.meta.dirname, '../..');
const bin = path.join(pkg, 'dist/bin.js');
const tutorial = readFileSync(path.join(pkg, '../../docs/tutorials/first-deck.md'), 'utf8');
let work = '';

beforeAll(() => {
  work = realpathSync(mkdtempSync(path.join(tmpdir(), 'pnyx-tutorial-')));
});
afterAll(async () => {
  const { rm } = await import('node:fs/promises');
  await rm(work, { recursive: true, force: true });
});

/** Runs the tutorial: `sh` blocks run line by line, a marked `markdown` block is appended to a file. */
describe('first-deck tutorial', () => {
  it('runs from start to finish', () => {
    let cwd = work;
    let marker = '';
    let ran = 0;
    const lines = tutorial.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? '';
      const m = /^<!-- test: (.+) -->$/.exec(line);
      if (m !== null) marker = m[1] ?? '';
      const fence = /^```(\w+)/.exec(line);
      if (fence === null) continue;
      const end = lines.indexOf('```', i + 1);
      const body = lines.slice(i + 1, end);
      i = end;
      const skip = marker === 'needs-browser' && !existsSync(chromium.executablePath());
      if (fence[1] === 'markdown' && marker.startsWith('append ')) {
        appendFileSync(path.join(cwd, marker.slice('append '.length)), `${body.join('\n')}\n`);
      } else if (fence[1] === 'sh' && !skip) {
        for (const cmd of body) {
          const [head = '', ...rest] = words(cmd);
          const args = cliArgs(cmd);
          if (head === 'cd') cwd = path.resolve(cwd, rest[0] ?? '.');
          else if (args !== undefined) {
            const r = spawnSync(process.execPath, [bin, ...args], { cwd, encoding: 'utf8' });
            expect(r.status, `${cmd}\n${r.stderr}`).toBe(0);
            ran += 1;
          } else throw new Error(`The tutorial uses a command the test does not know: ${cmd}`);
        }
      }
      marker = '';
    }
    expect(ran).toBeGreaterThanOrEqual(7);
    expect(tutorial).not.toMatch(/^pnyx /m);
    expect(existsSync(path.join(work, 'my-talk/dist/index.html'))).toBe(true);
    expect(readFileSync(path.join(work, 'my-talk/deck.md'), 'utf8')).toContain(
      'theme: clean-light',
    );
    expect(readFileSync(path.join(work, 'my-talk/dist/script.md'), 'utf8')).toContain(
      'slides, one text file',
    );
  });
});
