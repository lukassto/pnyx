import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { settingsDoc } from '../helpers/settings-doc';

const file = join(import.meta.dirname, '../../../../docs/reference/presenter-settings.md');

describe('presenter settings reference', () => {
  it('matches the settings tables (run with PNYX_WRITE_DOCS=1 to rewrite it)', () => {
    if (process.env.PNYX_WRITE_DOCS === '1') writeFileSync(file, settingsDoc());
    expect(readFileSync(file, 'utf8')).toBe(settingsDoc());
  });
});
