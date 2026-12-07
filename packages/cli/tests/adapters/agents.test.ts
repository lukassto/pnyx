import { chmodSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAgents, onPath } from '../../src/adapters/agents';

let root = '';
beforeAll(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'pnyx-agents-')));
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

const env = (over: Partial<Parameters<typeof createAgents>[0]> = {}) => ({
  platform: 'linux',
  path: undefined,
  pathExt: undefined,
  server: [] as string[],
  ...over,
});

describe('finding programs', () => {
  // The executable bit does not exist on Windows. The PATHEXT rules are tested below.
  it.skipIf(process.platform === 'win32')(
    'finds a file on PATH and ignores plain files, directories and a missing PATH',
    () => {
      const bin = join(root, 'bin');
      mkdirSync(bin);
      writeFileSync(join(bin, 'tool'), '#!/bin/sh\n');
      chmodSync(join(bin, 'tool'), 0o755);
      writeFileSync(join(bin, 'plain'), 'x');
      chmodSync(join(bin, 'plain'), 0o644);
      mkdirSync(join(bin, 'dir'));
      const e = env({ path: bin });
      expect(onPath('tool', e)).toBe(true);
      expect(onPath('plain', e)).toBe(false);
      expect(onPath('dir', e)).toBe(false);
      expect(onPath('tool', env())).toBe(false);
    },
  );
  it('uses the semicolon and PATHEXT on Windows', () => {
    const seen = new Set(['C:\\bin\\code.CMD']);
    const e = env({ platform: 'win32', path: 'C:\\x;C:\\bin\\', pathExt: '.EXE;.CMD' });
    expect(onPath('code', e, (f) => seen.has(f))).toBe(true);
    expect(onPath('claude', e, (f) => seen.has(f))).toBe(false);
  });
});

describe('running a command', () => {
  const port = createAgents(env());
  it('returns code and output, with no terminal on stdin', async () => {
    const r = await port.run(
      [
        process.execPath,
        '-e',
        'process.stdout.write("out");process.stderr.write("err");process.exit(3)',
      ],
      10_000,
    );
    expect(r).toEqual({ code: 3, stdout: 'out', stderr: 'err', timedOut: false });
  });
  it('does not use a shell: an argument stays one word', async () => {
    const r = await port.run(
      [process.execPath, '-e', 'process.stdout.write(process.argv[1])', '$(echo hacked); x'],
      10_000,
    );
    expect(r.stdout).toBe('$(echo hacked); x');
  });
  it('stops a command at the time limit', async () => {
    const r = await port.run([process.execPath, '-e', 'setTimeout(()=>{},60000)'], 200);
    expect(r.timedOut).toBe(true);
  });
  it('reports a command that cannot start', async () => {
    const r = await port.run([join(root, 'nope')], 5000);
    expect(r.code).toBeNull();
    expect(r.stderr).toContain('ENOENT');
    expect(await port.run([], 5000)).toMatchObject({ code: null });
  });
});

describe('running a .cmd shim', () => {
  // A .cmd file only exists as a program on Windows, where npm installs agents this way.
  const shim = (): { dir: string } => {
    const dir = join(root, 'shims');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'fakeagent.cmd'), '@echo off\r\necho got %1 %2\r\n');
    return { dir };
  };
  it.skipIf(process.platform !== 'win32')(
    'finds the shim by PATHEXT and runs it through cmd.exe',
    async () => {
      const port = createAgents(
        env({
          platform: 'win32',
          path: shim().dir,
          pathExt: process.env.PATHEXT,
          comSpec: process.env.ComSpec,
        }),
      );
      expect(port.has('fakeagent')).toBe(true);
      const r = await port.run(['fakeagent', 'mcp', 'a b'], 10_000);
      expect(r.code).toBe(0);
      expect(r.stdout).toContain('got "mcp" "a b"');
    },
  );
  it.skipIf(process.platform !== 'win32')(
    'refuses an unsafe argument without starting anything',
    async () => {
      const port = createAgents(
        env({
          platform: 'win32',
          path: shim().dir,
          pathExt: process.env.PATHEXT,
          comSpec: process.env.ComSpec,
        }),
      );
      const r = await port.run(['fakeagent', '{"name":"x"}'], 10_000);
      expect(r.code).toBeNull();
      expect(r.stderr).toContain('Run the command by hand');
    },
  );
});

const SERVER = `
const rl = require('node:readline').createInterface({ input: process.stdin });
rl.on('line', (line) => {
  const m = JSON.parse(line);
  if (m.method === 'initialize') console.log(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: {} }));
  if (m.method === 'tools/list')
    console.log(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { tools: Array.from({ length: Number(process.env.TOOLS) }, () => ({})) } }));
});`;

describe('speaking to a server', () => {
  const script = () => {
    const file = join(root, 'server.cjs');
    writeFileSync(file, SERVER);
    return file;
  };
  const listTools = async (tools: string): Promise<number | undefined> => {
    process.env.TOOLS = tools;
    const session = await createAgents(env({ server: [process.execPath, script()] })).startServer();
    try {
      await session?.request({ jsonrpc: '2.0', id: 1, method: 'initialize' }, 5000);
      const list = (await session?.request(
        { jsonrpc: '2.0', id: 2, method: 'tools/list' },
        5000,
      )) as { result?: { tools?: unknown[] } } | undefined;
      return list?.result?.tools?.length;
    } finally {
      session?.close();
    }
  };
  it('does the handshake with a real child process', async () => {
    expect(await listTools('8')).toBe(8);
  });
  it('passes on the tool list as the server sends it', async () => {
    expect(await listTools('5')).toBe(5);
  });
  it('gives up on a server that does not exist', async () => {
    const port = createAgents(env({ server: [join(root, 'nope')] }));
    expect(await port.startServer()).toBeUndefined();
    expect(await createAgents(env()).startServer()).toBeUndefined();
  });
  it('times out on a server that never answers', async () => {
    const port = createAgents(
      env({ server: [process.execPath, '-e', 'setTimeout(()=>{},60000)'] }),
    );
    const session = await port.startServer();
    expect(await session?.request({ id: 1, method: 'x' }, 150)).toBeUndefined();
    session?.close();
  });
});
