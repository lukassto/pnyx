import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { migrateService } from '../../src/services/migrate';
import { makeDeps } from '../../src/testing/deps';

// Without the synthetic formats of upgrade.test.ts: every file of the released version 1 project
// is current, so a real `migrate --check` has nothing to do.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'v1');

function load(dir: string, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) Object.assign(out, load(full, `${prefix}${name}/`));
    else out[`${prefix}${name}`] = readFileSync(full, 'utf8');
  }
  return out;
}

describe('the version 1 project with the real formats', () => {
  it('needs no upgrade', async () => {
    const { deps } = makeDeps(load(ROOT));
    const checked = await migrateService(deps, { mode: 'check', paths: [], yes: false });
    expect(checked.ok && checked.value.items).toEqual([]);
  });
});
