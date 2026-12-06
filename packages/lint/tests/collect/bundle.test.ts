import vm from 'node:vm';
import { Linter } from 'eslint';
import globals from 'globals';
import { describe, expect, it } from 'vitest';
import { collect, collectMotion } from '../../src/collect/collect';
import { PAGE_HELPERS, collectSource, motionSource } from '../../src/collect/bundle';
const browserFunctions = { collect, collectMotion, ...PAGE_HELPERS };

describe('browser bundle', () => {
  it('is a self-contained expression that parses', () => {
    for (const source of [collectSource(), motionSource()]) {
      expect(() => new vm.Script(source)).not.toThrow();
      expect(source).not.toMatch(
        /\brequire\(|\bimport\s*\(|\bimport\s+[\w{*]|__vite|__vitest|_ts_|__name\(|\bexport\b/,
      );
    }
  });

  // Each function is sent to the page as source text, so a name from the module scope would be a
  // ReferenceError there. The linter finds such names without running anything.
  it.each(Object.entries(browserFunctions))(
    '%s uses only its own names and browser globals',
    (name, fn) => {
      const linter = new Linter();
      const messages = linter.verify(`const ${name} = ${fn.toString()};`, [
        {
          languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: globals.browser },
          rules: { 'no-undef': 'error' },
        },
      ]);
      expect(messages.map((m) => m.message)).toEqual([]);
    },
  );
});
