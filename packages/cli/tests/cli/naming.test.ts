// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'vitest';
import { COMMAND_TABLE } from '../../src/commands/table';
import { ENV_VARS } from '../../src/config/env';
import { runCli } from '../helpers/host';

/** The same concept has the same name in flags, config keys, environment variables and JSON. */
describe('naming conventions of the public surface', () => {
  it('gives every flag name one type, so `--write` and `--output` mean one thing each', () => {
    const types = new Map<string, Set<string>>();
    for (const def of COMMAND_TABLE)
      for (const o of def.options) types.set(o.name, (types.get(o.name) ?? new Set()).add(o.type));
    const mixed = [...types].filter(([, set]) => set.size > 1).map(([name]) => name);
    expect(mixed).toEqual([]);
  });

  it('keeps `--write` a boolean of init and migrate only and names the path of mcp config `--output`', () => {
    const writers = COMMAND_TABLE.filter((d) => d.options.some((o) => o.name === 'write'));
    expect(writers.map((d) => d.name)).toEqual(['init', 'migrate']);
    const config = COMMAND_TABLE.find((d) => d.name === 'mcp config');
    expect(config?.options.find((o) => o.name === 'output')).toMatchObject({ short: 'o' });
  });

  it('calls the request of the deck `--request` and the build folder `output`', () => {
    const created = COMMAND_TABLE.find((d) => d.name === 'new');
    expect(created?.options.map((o) => o.name)).toContain('request');
    expect(created?.options.map((o) => o.name)).not.toContain('about');
    expect(ENV_VARS.find((v) => v.sets === 'output')?.name).toBe('PNYX_OUTPUT');
  });

  it('names counts <noun>Count and never uses a bare noun for a count', () => {
    const shapes = COMMAND_TABLE.map((d) => d.json).join('\n');
    expect(shapes).not.toMatch(/\bfiles\b(?!: \[\{ path, bytes \}\])/);
    for (const bare of ['pages', 'words', 'checked', 'tools'])
      expect(shapes, bare).not.toMatch(new RegExp(`[{,] ${bare}[,} ]`));
    // `slides` is allowed only as a list of slides, `slideCount` is the count.
    expect(shapes.match(/\bslides\b(?!: \[)/g) ?? []).toEqual([]);
  });

  it('prints files as { path, bytes } in --json output', async () => {
    const made = await runCli(['new', 'talk', '--yes', '--json']);
    const files = (JSON.parse(made.out) as { data: { files: Record<string, unknown>[] } }).data
      .files;
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(Object.keys(f).sort()).toEqual(['bytes', 'path']);
  });
});
