import { describe, expect, it } from 'vitest';
import { doctorService, nodeOk } from '../../src/services/doctor';
import { exportTextService, scriptMarkdown } from '../../src/services/export-text';
import { iconsAdd, layoutList, scaffoldService } from '../../src/services/extensions';
import { parseRange } from '../../src/services/range';
import { slideLabel } from '../../src/services/text';
import {
  setThemeInSource,
  themeApply,
  themeList,
  themeNew,
  themeShow,
} from '../../src/services/theme';
import { qrLines } from '../../src/services/qr-text';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

describe('range', () => {
  it('parses lists and ranges', () => {
    expect(parseRange('1,3-4', 5)).toEqual({ ok: true, value: [1, 3, 4] });
  });
  it.each(['0', '3-2', '6', 'a', ''])('rejects %j', (value) => {
    const r = parseRange(value, 5);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_RANGE_INVALID');
  });
});

describe('export text', () => {
  it('writes a script with notes and a word count', async () => {
    const { deps, fs } = makeDeps();
    const r = await exportTextService(deps, { deck: 'deck.md', file: 'out/script.md', full: true });
    expect(r.ok && r.value.words).toBe(4);
    expect(textOf(fs, 'out/script.md')).toContain('## Slide 1: Test deck');
  });
  it('marks slides without notes', () => {
    const r = scriptMarkdown(
      {
        meta: { title: 'T', lang: 'en', schemaVersion: 1 },
        slides: [{ type: 'statement', id: 'a', text: 'Hi' } as never],
      },
      false,
    );
    expect(r.text).toContain('*No notes.*');
  });
});

describe('themes', () => {
  it('changes only the theme line', () => {
    const next = setThemeInSource(VALID_DECK, 'clean-light');
    expect(next.replace('theme: clean-light\n', '')).toBe(VALID_DECK);
    expect(setThemeInSource(next, 'mono-bw')).toContain('theme: mono-bw');
    expect(setThemeInSource(next.replaceAll('\n', '\r\n'), 'mono-bw')).toContain('\r\n');
  });
  it('applies, lists, shows and creates', async () => {
    const { deps, fs } = makeDeps();
    const applied = await themeApply(deps, { name: 'warm-editorial', deck: 'deck.md' });
    expect(applied.ok && applied.value.theme).toBe('warm-editorial');
    expect(textOf(fs, 'deck.md')).toContain('Say hello.');
    const created = await themeNew(deps, {
      name: 'brand',
      from: 'clean-light',
      dir: '.',
      force: false,
    });
    expect(created.ok && created.value.file).toBe('themes/brand/theme.pnyx');
    expect((await themeList(deps)).some((t) => t.name === 'themes/brand/theme.pnyx')).toBe(true);
    const shown = await themeShow(deps, 'themes/brand/theme.pnyx');
    expect(shown.ok && shown.value.contrast.length).toBeGreaterThan(0);
    const bad = await themeApply(deps, { name: 'missing.yaml', deck: 'deck.md' });
    expect(bad.ok).toBe(false);
  });
});

describe('extensions', () => {
  it('scaffolds a layout and refuses to overwrite', async () => {
    const { deps, fs } = makeDeps();
    const r = await scaffoldService(deps, {
      kind: 'layout',
      name: 'big-number',
      dir: '.',
      force: false,
    });
    expect(r.ok && r.value.files).toHaveLength(3);
    expect(textOf(fs, 'layouts/big-number/layout.html')).toContain('{{{md heading}}}');
    const again = await scaffoldService(deps, {
      kind: 'layout',
      name: 'big-number',
      dir: '.',
      force: false,
    });
    expect(!again.ok && again.error[0]?.code).toBe('E_FS_EXISTS');
    expect(
      (await layoutList(deps, '.')).some((l) => l.type === 'big-number' && l.source === 'project'),
    ).toBe(true);
  });
  it('scaffolds a component', async () => {
    const { deps, fs } = makeDeps();
    await scaffoldService(deps, { kind: 'component', name: 'counter', dir: '.', force: false });
    expect(textOf(fs, 'components/counter.html')).toContain('{{{md title}}}');
  });
  it.each([
    ['<svg viewBox="0 0 1 1"><script>x</script></svg>'],
    ['<svg viewBox="0 0 1 1" onload="x()"></svg>'],
    ['<svg viewBox="0 0 1 1"><image href="https://e.test/a.png"/></svg>'],
    ['<svg></svg>'],
    ['<div></div>'],
  ])('rejects an unsafe icon %#', async (svg) => {
    const { deps } = makeDeps({ 'bad.svg': svg });
    const r = await iconsAdd(deps, { file: 'bad.svg', name: undefined, dir: '.', force: false });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_ICON_INVALID');
  });
  it('adds a safe icon', async () => {
    const { deps, fs } = makeDeps({
      'logo.svg': '<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>',
    });
    const r = await iconsAdd(deps, { file: 'logo.svg', name: undefined, dir: '.', force: false });
    expect(r.ok && r.value.name).toBe('logo');
    expect(fs.files.has('icons/logo.svg')).toBe(true);
  });
});

const ctxOf = (deps: ReturnType<typeof makeDeps>['deps']) => ({
  deps,
  version: '0.0.0',
  configFile: undefined,
  files: [],
  watermark: true,
  lan: false,
  output: 'dist',
});

describe('doctor and qr', () => {
  it('checks node versions', () => {
    expect(nodeOk('v22.14.0')).toBe(true);
    expect(nodeOk('v22.13.9')).toBe(false);
    expect(nodeOk('v24.0.0')).toBe(true);
  });
  it('warns about optional parts and stays healthy', async () => {
    const { deps } = makeDeps();
    const r = await doctorService({ ctx: ctxOf(deps), timing: false });
    expect(r.ok && r.value.healthy).toBe(true);
    expect(r.ok && r.value.checks.find((c) => c.id === 'playwright')?.status).toBe('warn');
  });
  it('draws a QR code in half blocks', () => {
    const lines = qrLines('http://192.168.1.20:4173/__pnyx/clicker#token');
    expect(lines?.length).toBeGreaterThan(10);
    expect(qrLines('x'.repeat(400))).toBeUndefined();
  });
});

describe('doctor failures and labels', () => {
  it('fails on an old Node, a read-only folder and missing fonts are checked', async () => {
    const { deps } = makeDeps(undefined, {
      system: {
        nodeVersion: () => 'v20.0.0',
        platform: () => 'linux',
        env: () => undefined,
        hasModule: () => Promise.resolve(true),
        writable: () => Promise.resolve(false),
        pid: () => 1,
        alive: () => false,
        scriptPath: () => '',
        home: () => undefined,
        interactive: () => false,
        readStdin: () => Promise.resolve(''),
        terminal: () => ({
          stdinTTY: false,
          stdoutTTY: false,
          stderrTTY: false,
          columns: 80,
          rows: 24,
        }),
        writeNew: () => Promise.resolve(undefined),
      },
    });
    const r = await doctorService({
      ctx: { ...ctxOf(deps), configFile: '/p/pnyx.config.yaml' },
      timing: false,
    });
    expect(r.ok && r.value.healthy).toBe(false);
    expect(r.ok && r.value.checks.filter((c) => c.status === 'fail').map((c) => c.id)).toEqual([
      'node',
      'write',
    ]);
    expect(r.ok && r.value.checks.find((c) => c.id === 'lint')?.status).toBe('ok');
    expect(r.ok && r.value.checks.find((c) => c.id === 'config')?.detail).toBe(
      '/p/pnyx.config.yaml',
    );
  });
  it('labels slides by the first useful field', () => {
    expect(slideLabel({ type: 'stat', label: 'users', value: '5' } as never)).toBe('users');
    expect(slideLabel({ type: 'stat', value: '5' } as never)).toBe('5');
    expect(slideLabel({ type: 'agenda' })).toBe('agenda');
    expect(slideLabel({ type: 'title', title: 'A **bold** idea' } as never)).toBe('A bold idea');
  });
});
