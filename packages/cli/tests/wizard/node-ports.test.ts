import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createWizardPorts } from '../../src/wizard/node-ports';
import type { Key } from '../../src/wizard/types';

let root = '';
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'pnyx-ports-'));
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

class FakeIn extends PassThrough {
  isTTY = true;
  raw: boolean[] = [];
  setRawMode(on: boolean): this {
    this.raw.push(on);
    return this;
  }
}

class FakeOut extends EventEmitter {
  isTTY = true;
  columns = 100;
  rows = 30;
  written: string[] = [];
  write(t: string): boolean {
    this.written.push(t);
    return true;
  }
}

function proc(over: { env?: NodeJS.ProcessEnv; platform?: string; tty?: boolean } = {}) {
  const stdin = new FakeIn();
  const stdout = new FakeOut();
  stdin.isTTY = over.tty ?? true;
  stdout.isTTY = over.tty ?? true;
  const exits: (() => void)[] = [];
  const p = {
    stdin: stdin as unknown as NodeJS.ReadStream,
    stdout: stdout as unknown as NodeJS.WriteStream,
    env: over.env ?? {},
    platform: over.platform ?? 'linux',
    on: (_e: 'exit', cb: () => void) => void exits.push(cb),
  };
  return { p, stdin, stdout, exits, ports: createWizardPorts(p) };
}

describe('exit cleanup', () => {
  it('writes nothing on exit when raw input was never used', () => {
    const t = proc();
    t.exits.forEach((f) => f());
    expect(t.stdout.written).toEqual([]);
  });
});

describe('writing and size', () => {
  it('passes text and the terminal size through and listens for resize', () => {
    const t = proc();
    t.ports.io.write('hi');
    expect(t.stdout.written).toEqual(['hi']);
    expect(t.ports.io.size()).toEqual({ columns: 100, rows: 30 });
    let n = 0;
    const off = t.ports.io.onResize(() => {
      n++;
    });
    t.stdout.emit('resize');
    off();
    t.stdout.emit('resize');
    expect(n).toBe(1);
    expect(t.ports.platform).toBe('linux');
  });
  it('sleeps for the given time', async () => {
    const t = proc();
    await expect(t.ports.io.sleep(1)).resolves.toBeUndefined();
  });
});

describe('reading keys', () => {
  const tick = () => new Promise((r) => setTimeout(r, 5));
  it('turns typed text, control keys and paste markers into keys', async () => {
    const t = proc();
    const keys: { k: Key; pasting: boolean }[] = [];
    let pasteEnds = 0;
    const stop = t.ports.io.readKeys(
      (k, pasting) => void keys.push({ k, pasting }),
      () => {
        pasteEnds++;
      },
    );
    expect(t.stdin.raw).toEqual([true]);
    t.stdin.write('a');
    t.stdin.write('\u0003');
    t.stdin.write('\u001b[A');
    t.stdin.write('\u001b[200~');
    t.stdin.write('xy');
    t.stdin.write('\u001b[201~');
    await tick();
    const plain = keys.filter((x) => x.k.name !== undefined || x.k.ch !== '');
    expect(plain[0]?.k).toMatchObject({ name: 'a', ch: 'a' });
    expect(plain[1]?.k).toMatchObject({ name: 'c', ctrl: true, ch: '' });
    expect(plain[2]?.k).toMatchObject({ name: 'up', ch: '' });
    expect(keys.some((x) => x.pasting)).toBe(true);
    expect(keys.at(-1)?.pasting).toBe(true);
    expect(pasteEnds).toBe(1);
    stop();
    expect(t.stdin.raw).toEqual([true, false]);
    const before = keys.length;
    t.stdin.write('z');
    await tick();
    expect(keys.length).toBe(before);
  });
  it('leaves Alt+key without a character', async () => {
    const t = proc();
    const keys: Key[] = [];
    const stop = t.ports.io.readKeys(
      (k) => void keys.push(k),
      () => undefined,
    );
    t.stdin.write('\u001bb');
    await tick();
    expect(keys[0]).toMatchObject({ meta: true, ch: '' });
    stop();
  });
});

describe('exit cleanup after raw input', () => {
  it('restores paste mode and the cursor on a terminal', () => {
    const t = proc();
    t.exits.forEach((f) => f());
    expect(t.stdout.written.join('')).toContain('\u001b[?2004l');
    expect(t.stdout.written.join('')).toContain('\u001b[?25h');
  });
  it('stays silent when stdout is a pipe', () => {
    const t = proc({ tty: false });
    t.exits.forEach((f) => f());
    expect(t.stdout.written).toEqual([]);
  });
});

describe('dirState', () => {
  it('tells missing, empty, non-empty and file', () => {
    const t = proc();
    mkdirSync(join(root, 'empty'));
    mkdirSync(join(root, 'full'));
    writeFileSync(join(root, 'full', 'a.txt'), 'a');
    writeFileSync(join(root, 'file.txt'), 'a');
    expect(t.ports.dirState(root, 'missing')).toBe('missing');
    expect(t.ports.dirState(root, 'empty')).toBe('empty');
    expect(t.ports.dirState(root, 'full')).toBe('nonempty');
    expect(t.ports.dirState(root, 'file.txt')).toBe('file');
  });
});

describe('external editor with a node script', () => {
  // A node script as the editor runs the same way on every platform, no shell script needed.
  const editorScript = (name: string, body: string): string => {
    const file = join(root, name);
    writeFileSync(file, body);
    return file;
  };
  const quoted = (s: string): string => `"${s}"`;
  // Only the Windows setting is parsed for quotes, the POSIX one splits at white space.
  const maybeQuoted = (s: string): string => (process.platform === 'win32' ? quoted(s) : s);
  it('runs the editor setting with its arguments and returns what was saved', () => {
    const marker = join(root, 'node-args.txt');
    const js = editorScript(
      'ed-node.cjs',
      `const fs = require('node:fs');
fs.writeFileSync(${JSON.stringify(marker)}, process.argv.slice(2, -1).join('|') + '#' + fs.readFileSync(process.argv.at(-1), 'utf8'));
fs.writeFileSync(process.argv.at(-1), 'saved');`,
    );
    const t = proc({
      platform: process.platform,
      env: { VISUAL: `${maybeQuoted(process.execPath)} ${maybeQuoted(js)} --wait` },
    });
    expect(t.ports.io.editExternally('draft')).toBe('saved');
    expect(readFileSync(marker, 'utf8')).toBe('--wait#draft');
  });
  // On a real Windows machine the fallback starts the real Notepad and waits for it, so the test
  // would hang. The shim rule itself is covered by the pure plan tests in adapters/program.test.ts.
  it.skipIf(process.platform === 'win32')(
    'does not start a .cmd editor, says so and falls back',
    () => {
      // The platform is injected: the shim is recognised by its name, nothing is started for it.
      const t = proc({ platform: 'win32', env: { EDITOR: 'C:\\Users\\a\\npm\\code.cmd --wait' } });
      expect(t.ports.io.editExternally('draft')).toBe('draft');
      const said = t.stdout.written.join('');
      expect(said).toContain('C:\\Users\\a\\npm\\code.cmd is a Windows batch shim');
      expect(said).toContain('set EDITOR to its full path');
    },
  );
});

describe('external editor', () => {
  const script = (name: string, body: string): string => {
    const file = join(root, name);
    writeFileSync(file, `#!/bin/sh\n${body}\n`);
    chmodSync(file, 0o755);
    return file;
  };
  // The editor fixtures are POSIX shell scripts, which Windows cannot run as EDITOR.
  it.skipIf(process.platform === 'win32')(
    'writes the text to a file, runs the editor and returns what was saved',
    () => {
      const marker = join(root, 'seen.txt');
      const editor = script('ed1', `cp "$1" "${marker}"\nprintf 'edited' > "$1"`);
      const t = proc({ env: { EDITOR: editor } });
      expect(t.ports.io.editExternally('draft')).toBe('edited');
      expect(readFileSync(marker, 'utf8')).toBe('draft');
      expect(t.stdin.raw).toEqual([false, true]);
    },
  );
  // Same POSIX shell script fixture as above.
  it.skipIf(process.platform === 'win32')(
    'prefers VISUAL over EDITOR and passes editor arguments',
    () => {
      const marker = join(root, 'args.txt');
      const visual = script('ed2', `printf '%s' "$1" > "${marker}"\nprintf 'v' > "$2"`);
      const t = proc({ env: { VISUAL: `${visual} --wait`, EDITOR: '/nonexistent' } });
      expect(t.ports.io.editExternally('x')).toBe('v');
      expect(readFileSync(marker, 'utf8')).toBe('--wait');
    },
  );
});
