import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { buildService } from '../../src/services/build';
import { migrateService } from '../../src/services/migrate';
import { scanProject } from '../../src/services/scan';
import { makeDeps } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

vi.mock('../../src/services/formats', async (original) =>
  (await import('../helpers/synthetic-formats')).mockFormats(await original()),
);

// One folder per released format version. A new version adds a folder and never edits an old one.
// The fixtures are committed text. Every one must still be read, built and upgraded by this pnyx.
// Version 1 is the first release, so nothing older exists. The `synthetic-*` folders stand in for a
// future upgrade (a batch file from version 1 to 2) and keep the migrate machinery tested.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

function load(version: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else
        out[path.relative(path.join(ROOT, version), full).split(path.sep).join('/')] = readFileSync(
          full,
          'utf8',
        );
    }
  };
  walk(path.join(ROOT, version));
  return out;
}

const content = (html: string) => ({
  text: ['Upgrade fixture', 'One point only.'].every((t) => html.includes(t)),
  notes: ['Say hello to the room.', 'Pause after the point.'].every((t) => html.includes(t)),
});

describe('format fixtures v1', () => {
  const files = load('v1');
  it('builds with the current renderer and keeps every text and every note', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': files['deck.md'] ?? '' });
    const r = await buildService(deps, {
      deck: 'deck.md',
      output: 'dist',
      singleFile: false,
      lint: false,
    });
    expect(r.ok, JSON.stringify(r.ok ? '' : r.error)).toBe(true);
    expect(content(textOf(fs, 'dist/index.html') ?? '').text).toBe(true);
    expect(content(textOf(fs, 'dist/notes.html') ?? '').notes).toBe(true);
  });
  it('reads every file type of the project', async () => {
    const { deps } = makeDeps(files);
    const found = await scanProject(deps.fs);
    expect(found.map((f) => f.format.id).sort()).toEqual(
      ['config', 'deck', 'deck', 'file', 'layout', 'marks', 'template', 'theme'].sort(),
    );
  });
});

describe('migrating a synthetic old format', () => {
  const asked = (deps: ReturnType<typeof makeDeps>['deps']) => ({
    ...deps,
    system: { ...deps.system, interactive: () => true },
    terminal: { confirm: () => Promise.resolve(true) },
  });
  it('turns the version 1 file into exactly the version 2 file, with a backup', async () => {
    const { deps, fs } = makeDeps({ 'batch.pnyx': load('synthetic-v1')['batch.pnyx'] ?? '' });
    const d = asked(deps);
    const check = await migrateService(d, { mode: 'check', paths: [], yes: false });
    expect(!check.ok && check.error[0]?.code).toBe('E_CLI_MIGRATE_NEEDED');
    const written = await migrateService(d, { mode: 'write', paths: [], yes: false });
    expect(written.ok && written.value.items[0]).toMatchObject({ from: 1, to: 2 });
    expect(textOf(fs, 'batch.pnyx')).toBe(load('synthetic-v2')['batch.pnyx']);
    const backup = written.ok ? written.value.items[0]?.backup : undefined;
    expect(textOf(fs, backup ?? '')).toBe(load('synthetic-v1')['batch.pnyx']);
    expect((await migrateService(d, { mode: 'check', paths: [], yes: false })).ok).toBe(true);
  });
  it('refuses a file that is newer than the format and writes nothing', async () => {
    const newer = '{ "pnyx": "batch", "v": 3 }\n';
    const { deps, fs } = makeDeps({ 'batch.pnyx': newer });
    const r = await migrateService(asked(deps), { mode: 'write', paths: [], yes: true });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_FORMAT_NEWER');
    expect(textOf(fs, 'batch.pnyx')).toBe(newer);
  });
});
