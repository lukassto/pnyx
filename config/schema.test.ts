// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ConfigSchema } from './schema';
import { PACKAGE_DIRS, SHARED_TARGETS } from './targets';

const dir = fileURLToPath(new URL('.', import.meta.url));
const read = (name: string): unknown => parse(readFileSync(resolve(dir, `${name}.yaml`), 'utf8'));
type Tree = Record<string, unknown>;
const load = (): Tree => ({ defaults: read('defaults'), theme: read('theme') });
/** Sets the value at a dotted path of a parsed config. */
function set(tree: Tree, path: string, value: unknown): Tree {
  const keys = path.split('.');
  const last = keys.pop() ?? '';
  const parent = keys.reduce<Tree>((node, key) => node[key] as Tree, tree);
  parent[last] = value;
  return tree;
}
const valid = (tree: Tree): boolean => ConfigSchema.safeParse(tree).success;

describe('config schema', () => {
  it('accepts the committed YAML files', () => {
    expect(valid(load())).toBe(true);
  });

  it('rejects an unknown key, so a typo cannot be ignored', () => {
    expect(valid(set(load(), 'defaults.runtime.heartBeatMs', 1))).toBe(false);
  });

  it('rejects a colour that is not a hex value', () => {
    expect(valid(set(load(), 'theme.runtime.onColour.dark', 'black'))).toBe(false);
  });

  it('rejects a colour scheme that lacks a token, so a scheme stays complete', () => {
    const tree = load();
    const schemes = (tree.theme as { css: { chrome: { schemes: { light: Tree } } } }).css.chrome
      .schemes;
    delete schemes.light.overlay;
    expect(valid(tree)).toBe(false);
  });

  it('rejects a chrome token value that would open another rule', () => {
    expect(valid(set(load(), 'theme.css.chrome.tones.red', '#f00; } a { color: red'))).toBe(false);
  });

  it('rejects a timeout of zero and a port below 1024', () => {
    expect(valid(set(load(), 'defaults.runtime.heartbeatMs', 0))).toBe(false);
    expect(valid(set(load(), 'defaults.app.server.port', 80))).toBe(false);
  });

  it('names a target package for every shared key and no other', () => {
    const config = ConfigSchema.parse(load());
    for (const file of ['defaults', 'theme'] as const) {
      expect(Object.keys(config[file].shared).sort()).toEqual(
        Object.keys(SHARED_TARGETS[file]).sort(),
      );
      for (const targets of Object.values(SHARED_TARGETS[file])) {
        for (const pkg of targets) expect(Object.keys(PACKAGE_DIRS)).toContain(pkg);
      }
    }
  });
});
