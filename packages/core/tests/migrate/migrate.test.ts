import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { migrateFrontmatter } from '../../src/migrate/migrate';
import type { Migration } from '../../src/migrate/migrate';
import { parseDeck } from '../../src/parse/parse-deck';

const fixture = (name: string): Record<string, unknown> =>
  parse(readFileSync(new URL(`../fixtures/migrate/${name}`, import.meta.url), 'utf8')) as Record<
    string,
    unknown
  >;

describe('migrateFrontmatter', () => {
  it('upgrades an older version with the steps it is given (synthetic, nothing is released yet)', () => {
    const steps: Record<number, Migration> = { 1: (fm) => ({ ...fm, duration: fm.minutes }) };
    const result = migrateFrontmatter({ schemaVersion: 1, minutes: 5 }, 2, steps);
    expect(result.ok && result.value).toEqual({
      frontmatter: { schemaVersion: 2, minutes: 5, duration: 5 },
      from: 1,
      migrated: true,
    });
  });

  it('does not change a current file and does not mutate its input', () => {
    const input = fixture('v1.yaml');
    const copy = structuredClone(input);
    const result = migrateFrontmatter(input);
    expect(result.ok && result.value.migrated).toBe(false);
    expect(input).toEqual(copy);
  });

  it('treats a missing version as current', () => {
    const result = migrateFrontmatter({ title: 'x' });
    expect(result.ok && result.value.from).toBe(1);
  });

  it('is idempotent', () => {
    const steps: Record<number, Migration> = { 1: (fm) => ({ ...fm, added: true }) };
    const once = migrateFrontmatter({ schemaVersion: 1 }, 2, steps);
    const twice = once.ok ? migrateFrontmatter(once.value.frontmatter, 2, steps) : once;
    expect(twice.ok && twice.value.frontmatter).toEqual(once.ok && once.value.frontmatter);
  });

  it('refuses a newer version with a clear error', () => {
    const result = migrateFrontmatter({ schemaVersion: 2, title: 'x' });
    expect(result.ok ? [] : result.error).toEqual([
      expect.objectContaining({ code: 'E_SCHEMA_VERSION_UNSUPPORTED', path: 'schemaVersion' }),
    ]);
    expect(result.ok ? '' : result.error[0]?.message).toContain('2');
  });

  it.each([-1, 0, 1.5, '1', null])('refuses the invalid version %j', (v) => {
    const result = migrateFrontmatter({ schemaVersion: v });
    expect(result.ok ? '' : result.error[0]?.code).toBe('E_SCHEMA_VERSION_INVALID');
  });

  it('chains several steps in order', () => {
    const steps: Record<number, Migration> = {
      1: (fm) => ({ ...fm, a: 1 }),
      2: (fm) => ({ ...fm, b: (fm.a as number) + 1 }),
    };
    const result = migrateFrontmatter({ schemaVersion: 1 }, 3, steps);
    expect(result.ok && result.value.frontmatter).toEqual({ schemaVersion: 3, a: 1, b: 2 });
  });
});

describe('migration in the parser', () => {
  it('reads a current deck and reports the declared version', () => {
    const source = `---\nschemaVersion: 1\ntitle: T\ntheme: clean-light\nduration: 3\n---\n\n::: section\ntitle: Hi\n:::\n`;
    const result = parseDeck(source);
    expect(result.ok && result.value.deck.meta).toMatchObject({
      schemaVersion: 1,
      theme: 'clean-light',
      duration: 3,
    });
    expect(result.ok && result.value.declaredVersion).toBe(1);
  });

  it('reports a future version with its line', () => {
    const result = parseDeck(
      `---\ntitle: T\nschemaVersion: 9\n---\n\n::: section\ntitle: Hi\n:::\n`,
    );
    expect(result.ok ? [] : result.error).toEqual([
      expect.objectContaining({ code: 'E_SCHEMA_VERSION_UNSUPPORTED', line: 3 }),
    ]);
  });
});
