import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseConfig } from '../../src/config/load';

// The released version 1 project lives with the format table, in the tests of @pnyx/app.
const FIXTURE = path.resolve(
  import.meta.dirname,
  '../../../app/tests/upgrade/fixtures/v1/pnyx.config.yaml',
);

describe('the version 1 config file', () => {
  it('is still read by the current config loader', () => {
    expect(parseConfig(readFileSync(FIXTURE, 'utf8'), 'pnyx.config.yaml').ok).toBe(true);
  });
});
