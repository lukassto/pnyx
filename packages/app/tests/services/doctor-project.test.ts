import { describe, expect, it, vi } from 'vitest';
import { doctorService } from '../../src/services/doctor';
import { scanProject } from '../../src/services/scan';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';

vi.mock('../../src/services/formats', async (original) =>
  (await import('../helpers/synthetic-formats')).mockFormats(await original()),
);

/** Runs the doctor over an in-memory project and returns the check by id. */
async function check(
  files: Record<string, string>,
  id: string,
  over: { version?: string; alive?: boolean } = {},
) {
  const made = makeDeps(files);
  const deps = {
    ...made.deps,
    system: { ...made.deps.system, alive: () => over.alive ?? false },
  };
  const r = await doctorService({
    ctx: {
      deps,
      version: over.version ?? '1.0.0',
      configFile: undefined,
      files: await scanProject(made.fs),
      watermark: true,
      lan: false,
      output: 'dist',
    },
    timing: false,
  });
  if (!r.ok) throw new Error('doctor failed');
  return r.value.checks.find((c) => c.id === id);
}

const deck = (front: string) => `---\n${front}\n---\n\n::: title\nid: a\ntitle: T\n:::\n`;

describe('doctor format checks', () => {
  it('reports older and newer versions of a file', async () => {
    expect(
      (await check({ 'deck.md': deck('schemaVersion: 99\ntitle: T') }, 'format.deck'))?.status,
    ).toBe('fail');
    // The synthetic formats put the batch format one version ahead of its file.
    expect(
      (await check({ 'batch.pnyx': '{ "pnyx": "batch", "v": 1 }' }, 'format.file'))?.status,
    ).toBe('info');
    expect(
      (await check({ 'deck.md': deck('schemaVersion: 0\ntitle: T') }, 'format.deck'))?.detail,
    ).toBe('none');
    const ok = await check({ 'deck.md': VALID_DECK }, 'format.deck');
    expect(ok?.status).toBe('ok');
    expect((await check({}, 'format.deck'))?.detail).toBe('none');
  });
  it('lists at most six files and ignores unreadable versions', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => [`d${i}/deck.md`, deck('schemaVersion: 99\ntitle: T')]),
    );
    expect((await check(many, 'format.deck'))?.detail).toContain('...');
    const odd = await check({ 'deck.md': deck('schemaVersion: x\ntitle: T') }, 'format.deck');
    expect(odd?.detail).toBe('none');
  });
});

describe('doctor project checks', () => {
  it('counts trust levels and warns about custom trust or scripts', async () => {
    expect((await check({ 'deck.md': VALID_DECK }, 'trust.decks'))?.status).toBe('info');
    expect((await check({}, 'trust.decks'))?.detail).toBe('no deck');
    expect(
      (await check({ 'deck.md': deck('trust: custom\ntitle: T') }, 'trust.decks'))?.status,
    ).toBe('warn');
    expect((await check({ 'deck.md': VALID_DECK, 'custom.js': '1' }, 'trust.decks'))?.status).toBe(
      'warn',
    );
  });
  it('compares the built page with the installed version', async () => {
    const page = (v: string) => `<meta name="generator" content="pnyx ${v}">`;
    expect((await check({}, 'build.versions'))?.detail).toBe('no build yet');
    expect((await check({ 'dist/index.html': page('1.0.0') }, 'build.versions'))?.status).toBe(
      'ok',
    );
    expect((await check({ 'dist/index.html': page('0.9.0') }, 'build.versions'))?.status).toBe(
      'info',
    );
    expect((await check({ 'dist/index.html': '<p>x</p>' }, 'build.versions'))?.status).toBe('ok');
  });
  it('tells a running server from a leftover session file', async () => {
    const session = {
      '.pnyx/session.pnyx': '{"pnyx":"session","v":1,"port":4000,"token":"t","pid":7,"lan":false}',
    };
    expect((await check({}, 'serve.session'))?.status).toBe('ok');
    expect((await check(session, 'serve.session', { alive: true }))?.status).toBe('info');
    expect((await check(session, 'serve.session', { alive: false }))?.status).toBe('warn');
  });
  it('checks the version range an installed skill declares', async () => {
    const skill = (c: string) => ({ 'skills/pnyx/SKILL.md': c });
    expect((await check({}, 'skill.version'))?.detail).toBe('no skill installed');
    expect((await check(skill('x'), 'skill.version'))?.status).toBe('info');
    expect((await check(skill('<!-- pnyx-cli: >=0.5.0 <2.0.0 -->'), 'skill.version'))?.status).toBe(
      'ok',
    );
    expect((await check(skill('<!-- pnyx-cli: >=1.5.0 -->'), 'skill.version'))?.status).toBe(
      'warn',
    );
    expect((await check(skill('<!-- pnyx-cli: <1.0.0 -->'), 'skill.version'))?.status).toBe('warn');
    expect((await check(skill('<!-- pnyx-cli: any -->'), 'skill.version'))?.status).toBe('ok');
  });
  it('reads pins in MCP client configs', async () => {
    const cfg = (t: string) => ({ '.mcp.json': t });
    expect((await check({}, 'mcp.config'))?.detail).toBe('none found');
    expect((await check(cfg('{"a":"x"}'), 'mcp.config'))?.detail).toBe('none found');
    expect((await check(cfg('"@pnyx/cli"'), 'mcp.config'))?.status).toBe('info');
    expect((await check(cfg('"@pnyx/cli@1.0.0"'), 'mcp.config'))?.status).toBe('info');
    expect((await check(cfg('"@pnyx/cli@0.1.0"'), 'mcp.config'))?.status).toBe('warn');
  });
});
