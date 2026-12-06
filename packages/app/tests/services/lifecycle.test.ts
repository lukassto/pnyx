import { describe, expect, it, vi } from 'vitest';
import { ok } from '@pnyx/core';
import { agentSessionOf, refuseInAgentSession } from '../../src/services/agent-session';
import { detectInstall, upgradeCommands } from '../../src/services/install-method';
import { isProtectedPath, mcpConfigService } from '../../src/services/mcp-config';
import { migrateService, stamp } from '../../src/services/migrate';
import { changelogBetween, updateService } from '../../src/services/update';
import { lineDiff } from '../../src/services/diff';
import { makeDeps, VALID_DECK as VALID } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

vi.mock('../../src/services/formats', async (original) =>
  (await import('../helpers/synthetic-formats')).mockFormats(await original()),
);

// The synthetic format of the helper: a batch file on version 1 that the mocked formats upgrade.
const OLD_FILE = '{\n  "pnyx": "batch",\n  "v": 1,\n  "minutes": 5\n}\n';

describe('agent session guard', () => {
  it('knows the markers of the clients and refuses unless the owner allows it', () => {
    expect(agentSessionOf((n) => (n === 'CLAUDECODE' ? '1' : undefined))).toBe('Claude Code');
    expect(agentSessionOf((n) => (n === 'GEMINI_CLI' ? '1' : undefined))).toBe('Gemini CLI');
    expect(agentSessionOf((n) => (n === 'CLAUDECODE' ? '0' : undefined))).toBeUndefined();
    const refused = refuseInAgentSession(
      (n) => (n === 'CODEX_SANDBOX' ? 'seatbelt' : undefined),
      'update',
    );
    expect(!refused.ok && refused.error[0]?.code).toBe('E_CLI_AGENT_SESSION');
    const allowed = refuseInAgentSession(
      (n) => ({ CLAUDECODE: '1', PNYX_ALLOW_IN_AGENT_SESSION: '1' })[n],
      'update',
    );
    expect(allowed.ok).toBe(true);
    expect(refuseInAgentSession(() => undefined, 'update').ok).toBe(true);
  });
});

describe('install method', () => {
  const lock = ['pnpm-lock.yaml'];
  it('reads the path of the running script', () => {
    expect(detectInstall('/home/a/.npm/_npx/abc/node_modules/.bin/pnyx', '/work', []).method).toBe(
      'npx',
    );
    expect(detectInstall('/work/node_modules/@pnyx/cli/dist/bin.js', '/work', lock)).toEqual({
      method: 'local',
      manager: 'pnpm',
    });
    expect(detectInstall('/usr/lib/node_modules/@pnyx/cli/dist/bin.js', '/work', []).method).toBe(
      'global',
    );
    expect(detectInstall('/home/a/.claude/plugins/cache/pnyx/bin.js', '/work', []).method).toBe(
      'plugin',
    );
    expect(
      detectInstall('C:\\Users\\a\\AppData\\Local\\_npx\\1\\node_modules\\pnyx', 'C:\\w', [])
        .method,
    ).toBe('npx');
    expect(detectInstall('/x/y.js', '/work', []).method).toBe('unknown');
  });
  it('prints the exact command for each method and never runs it', () => {
    expect(upgradeCommands({ method: 'local', manager: 'pnpm' }, '1.2.3')).toEqual([
      'pnpm add -D @pnyx/cli@1.2.3',
    ]);
    expect(upgradeCommands({ method: 'local', manager: 'npm' }, '1.2.3')).toEqual([
      'npm install -D @pnyx/cli@1.2.3',
    ]);
    expect(upgradeCommands({ method: 'global', manager: 'npm' }, '1.2.3')[0]).toBe(
      'npm install -g @pnyx/cli@1.2.3',
    );
    expect(upgradeCommands({ method: 'plugin', manager: 'npm' }, '1.2.3')[0]).toBe(
      'claude plugin update pnyx',
    );
  });
});

describe('update', () => {
  const CHANGELOG = `# Changelog\n\n## [0.3.0] (2026-12-01)\n\n### Fixes\n- security: refuse a path\n- other\n\n## [0.2.0]\n- thing\n\n## [0.1.0]\n- first\n`;
  it('reads sections between two versions and flags security entries', () => {
    const list = changelogBetween(CHANGELOG, '0.1.0', '0.3.0');
    expect(list.map((s) => s.version)).toEqual(['0.3.0', '0.2.0']);
    expect(list[0]?.security).toBe(true);
    expect(list[1]?.security).toBe(false);
  });
  it('asks the registry once and says what to run', async () => {
    const asked: string[] = [];
    const { deps } = makeDeps(undefined, {
      registry: {
        package: (n) =>
          Promise.resolve((asked.push(n), ok({ tags: { latest: '0.3.0', next: '0.4.0-rc.1' } }))),
        text: () => Promise.resolve(ok(CHANGELOG)),
      },
    });
    const r = await updateService(deps, { version: '0.1.0', changelog: true });
    expect(asked).toEqual(['@pnyx/cli']);
    expect(r.ok && r.value).toMatchObject({
      latest: '0.3.0',
      newer: true,
      install: { method: 'local' },
    });
    expect(r.ok && r.value.commands[0]).toBe('npm install -D @pnyx/cli@0.3.0');
    expect(r.ok && r.value.changelog).toHaveLength(2);
  });
  it('says nothing to do when current, and fails softly when the registry is out', async () => {
    const a = makeDeps().deps;
    const current = await updateService(a, { version: '0.0.0', changelog: false });
    expect(current.ok && current.value.newer).toBe(false);
    const { deps } = makeDeps(undefined, {
      registry: {
        package: () =>
          Promise.resolve({
            ok: false,
            error: [{ severity: 'error', code: 'E_CLI_UPDATE_FAILED', message: 'x', path: '' }],
          }),
        text: () => Promise.resolve(ok('')),
      },
    });
    const failed = await updateService(deps, { version: '0.0.0', changelog: false });
    expect(!failed.ok && failed.error[0]?.code).toBe('E_CLI_UPDATE_FAILED');
  });
});

describe('migrate', () => {
  const run = (
    files: Record<string, string>,
    mode: 'check' | 'dry-run' | 'write',
    over: { yes?: boolean; confirm?: boolean; tty?: boolean } = {},
  ) => {
    const { deps, fs } = makeDeps(files, {
      terminal: { confirm: () => Promise.resolve(over.confirm ?? false) },
    });
    const system = { ...deps.system, interactive: () => over.tty ?? false };
    return {
      fs,
      result: migrateService({ ...deps, system }, { mode, paths: [], yes: over.yes ?? false }),
    };
  };
  it('--check fails while something is old, and passes for a current project', async () => {
    const old = await run({ 'batch.pnyx': OLD_FILE }, 'check').result;
    expect(!old.ok && old.error[0]?.code).toBe('E_CLI_MIGRATE_NEEDED');
    const current = await run({ 'batch.pnyx': textOfCurrent() }, 'check').result;
    expect(current.ok && current.value.items).toEqual([]);
  });
  it('--dry-run shows the diff and writes nothing', async () => {
    const { fs, result } = run({ 'batch.pnyx': OLD_FILE }, 'dry-run');
    const r = await result;
    expect(r.ok && r.value.items[0]).toMatchObject({ file: 'batch.pnyx', from: 1, to: 2 });
    expect(r.ok && r.value.items[0]?.diff.join('\n')).toContain('+   "duration": 5');
    expect(textOf(fs, 'batch.pnyx')).toBe(OLD_FILE);
  });
  it('--write needs a terminal or --yes, asks, keeps a backup and writes the canonical file', async () => {
    const noTty = await run({ 'batch.pnyx': OLD_FILE }, 'write').result;
    expect(!noTty.ok && noTty.error[0]?.code).toBe('E_CLI_NEEDS_TERMINAL');
    const no = await run({ 'batch.pnyx': OLD_FILE }, 'write', { tty: true, confirm: false }).result;
    expect(!no.ok && no.error[0]?.code).toBe('E_CLI_NOT_CONFIRMED');
    const { fs, result } = run({ 'batch.pnyx': OLD_FILE }, 'write', { tty: true, confirm: true });
    const r = await result;
    expect(r.ok && r.value.written).toBe(true);
    const backup = r.ok ? r.value.items[0]?.backup : undefined;
    expect(backup).toMatch(/^batch\.pnyx\.bak-\d{8}T\d{6}Z$/);
    expect(textOf(fs, backup ?? '')).toBe(OLD_FILE);
    expect(textOf(fs, 'batch.pnyx')).toContain('"v": 2');
    expect(textOf(fs, 'batch.pnyx')).toContain('"duration": 5');
    expect((await run({ 'batch.pnyx': textOf(fs, 'batch.pnyx') ?? '' }, 'check').result).ok).toBe(
      true,
    );
  });
  it('refuses a file with a newer version and writes nothing', async () => {
    const newer = OLD_FILE.replace('"v": 1', '"v": 9');
    const { fs, result } = run({ 'batch.pnyx': newer }, 'write', { yes: true });
    const r = await result;
    expect(!r.ok && r.error.map((e) => e.code)).toContain('E_CLI_FORMAT_NEWER');
    expect(textOf(fs, 'batch.pnyx')).toBe(newer);
  });
  it('names the backup time in UTC', () => {
    expect(stamp(Date.parse('2026-12-02T15:30:05.123Z'))).toBe('20261202T153005Z');
  });
});

function textOfCurrent(): string {
  return OLD_FILE.replace('"v": 1', '"v": 2').replace('"minutes"', '"duration"');
}

describe('line diff', () => {
  it('marks removed and added lines with context', () => {
    expect(lineDiff('a\nb\nc', 'a\nx\nc')).toEqual(['  a', '- b', '+ x', '  c']);
  });
});

describe('mcp config', () => {
  const deps = (
    over: {
      interactive?: boolean;
      confirm?: boolean;
      writeNew?: () => Promise<string | undefined>;
    } = {},
  ) => {
    const { deps: d } = makeDeps(undefined, {
      terminal: { confirm: () => Promise.resolve(over.confirm ?? false) },
    });
    return {
      ...d,
      system: {
        ...d.system,
        interactive: () => over.interactive ?? false,
        writeNew: over.writeNew ?? (() => Promise.resolve(undefined)),
      },
    };
  };
  it('prints the snippets with the pinned version and writes nothing', async () => {
    const r = await mcpConfigService(deps(), {
      client: 'cursor',
      version: '1.2.3',
      output: undefined,
      remove: false,
      yes: false,
    });
    expect(r.ok && JSON.stringify(r.value.snippets)).toContain('@pnyx/cli@1.2.3');
    expect(r.ok && r.value.file).toBeUndefined();
  });
  it('knows its clients and says so for an unknown one', async () => {
    const r = await mcpConfigService(deps(), {
      client: 'nope',
      version: undefined,
      output: undefined,
      remove: false,
      yes: false,
    });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_MCP_CONFIG_UNKNOWN_CLIENT');
  });
  it('writes only to a confirmed new path, never into settings or hook files', async () => {
    const base = { client: 'cursor', version: undefined, remove: false };
    const written: string[] = [];
    const d = deps({
      interactive: true,
      confirm: true,
      writeNew: () => Promise.resolve(void 0),
    });
    const sys = {
      ...d.system,
      writeNew: (p: string) => Promise.resolve((written.push(p), undefined)),
    };
    const ok1 = await mcpConfigService(
      { ...d, system: sys },
      { ...base, output: '.cursor/mcp.json', yes: false },
    );
    expect(ok1.ok && ok1.value.file).toBe('.cursor/mcp.json');
    expect(written).toEqual(['.cursor/mcp.json']);
    for (const path of [
      '.claude/settings.json',
      '.claude/settings.local.json',
      '.codex/config.toml',
      'x/hooks/pre.json',
      '.gemini/settings.json',
    ]) {
      const r = await mcpConfigService({ ...d, system: sys }, { ...base, output: path, yes: true });
      expect(!r.ok && r.error[0]?.code, path).toBe('E_CLI_MCP_CONFIG_PATH');
      expect(isProtectedPath(path)).toBe(true);
    }
    expect(written).toHaveLength(1);
    const noTty = await mcpConfigService(deps(), { ...base, output: 'a.json', yes: false });
    expect(!noTty.ok && noTty.error[0]?.code).toBe('E_CLI_NEEDS_TERMINAL');
    const no = await mcpConfigService(deps({ interactive: true, confirm: false }), {
      ...base,
      output: 'a.json',
      yes: false,
    });
    expect(!no.ok && no.error[0]?.code).toBe('E_CLI_NOT_CONFIRMED');
    const exists = await mcpConfigService(
      deps({ writeNew: () => Promise.resolve('the file already exists') }),
      { ...base, output: 'a.json', yes: true },
    );
    expect(!exists.ok && exists.error[0]?.message).toContain('already exists');
  });
  it('prints the removal steps', async () => {
    const r = await mcpConfigService(deps(), {
      client: 'claude-code',
      version: undefined,
      output: undefined,
      remove: true,
      yes: false,
    });
    expect(r.ok && r.value.removal?.[0]).toBe('claude mcp remove pnyx');
  });
});

describe('pnyx data files in the project', () => {
  it('apply reads a .pnyx batch, and migrate and the scan know the files', async () => {
    const batch =
      '{\n  "pnyx": "batch",\n  "v": 1,\n  "operations": [{ "op": "setNotes", "target": "opening", "notes": "From a batch." }]\n}\n';
    const { deps, fs } = makeDeps({ 'deck.md': VALID, 'notes.pnyx': batch });
    const { applyBatchService } = await import('../../src/services/apply');
    const r = await applyBatchService(deps, {
      batch: 'notes.pnyx',
      deck: undefined,
      dryRun: false,
      confirmTrust: false,
    });
    expect(r.ok && r.value.applied).toBe(true);
    expect(textOf(fs, 'deck.md')).toContain('From a batch.');
    const wrong = await applyBatchService(
      makeDeps({ 'deck.md': VALID, 's.pnyx': '{"pnyx":"settings","v":1,"values":{}}' }).deps,
      { batch: 's.pnyx', deck: undefined, dryRun: false, confirmTrust: false },
    );
    expect(!wrong.ok && wrong.error[0]?.code).toBe('E_CLI_BATCH_INVALID');
  });
  it('migrate refuses a .pnyx file with a newer version', async () => {
    const { deps } = makeDeps({
      'deck.md': VALID,
      'x.marks.pnyx': '{"pnyx":"marks","v":3,"deck":"a","marks":[]}',
    });
    const r = await migrateService(deps, { mode: 'check', paths: [], yes: false });
    expect(!r.ok && r.error.map((e) => e.code)).toContain('E_CLI_FORMAT_NEWER');
  });
});
