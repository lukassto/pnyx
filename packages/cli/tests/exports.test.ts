import { describe, expect, it } from 'vitest';
import * as root from '../src/index';

describe('entry points', () => {
  it('exports the root keys', () => {
    expect(Object.keys(root).sort()).toMatchInlineSnapshot(`
      [
        "CLI_CATALOG",
        "CLI_CODES",
        "CLI_DEFAULTS",
        "COMMAND_TABLE",
        "GLOBAL_OPTIONS",
        "run",
      ]
    `);
  });
});
