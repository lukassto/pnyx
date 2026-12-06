import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../../src/messages/catalog';
import { DIFF_KEYS, ISSUE_CODES } from '../../src/messages/codes';
import { renderErrorCodesDoc } from '../../src/messages/docs';
import { fixFor, interpolate, messageFor } from '../../src/messages/format';
import { errorIssue } from '../../src/issues/make';

describe('message catalog', () => {
  it('has exactly one entry per code and per diff key', () => {
    expect(Object.keys(CATALOG).sort()).toEqual([...ISSUE_CODES, ...DIFF_KEYS].sort());
  });

  it('uses the E_PARSE, E_SCHEMA, E_THEME, E_LINT, E_OP, E_TEMPLATE, E_RENDER, E_TRUST, E_FILE prefixes', () => {
    for (const code of ISSUE_CODES)
      expect(code).toMatch(/^E_(PARSE|SCHEMA|THEME|LINT|OP|TEMPLATE|RENDER|TRUST|FILE)_[A-Z_]+$/);
  });

  it('writes no em dashes and no spaced en dashes in messages', () => {
    for (const entry of Object.values(CATALOG)) {
      expect(`${entry.message} ${entry.fix ?? ''}`).not.toMatch(/\u2014| \u2013 /);
    }
  });

  it('every issue code has a fix hint', () => {
    for (const code of ISSUE_CODES) expect(CATALOG[code].fix, code).toBeTruthy();
  });

  it('interpolates placeholders and leaves unknown ones visible', () => {
    expect(interpolate('a {x} b {y}', { x: 1 })).toBe('a 1 b {y}');
    expect(messageFor('E_SCHEMA_TEXT_TOO_LONG', { field: 'title', length: 90, max: 80 })).toContain(
      '90',
    );
    expect(fixFor('DIFF_ADD')).toBeUndefined();
  });

  it('builds issues with location', () => {
    const issue = errorIssue(
      'E_SCHEMA_REQUIRED',
      { field: 'title' },
      { slide: 2, path: 'title', line: 9 },
    );
    expect(issue).toMatchObject({
      severity: 'error',
      slide: 2,
      path: 'title',
      line: 9,
      fix: 'Add "title".',
    });
  });
});

describe('error code reference', () => {
  it('matches the committed docs/reference/error-codes.md (run vitest -u to regenerate)', async () => {
    await expect(renderErrorCodesDoc()).toMatchFileSnapshot(
      '../../../../docs/reference/error-codes.md',
    );
  });

  it('lists every code', () => {
    const doc = renderErrorCodesDoc();
    for (const code of ISSUE_CODES) expect(doc).toContain(`\`${code}\``);
    expect(
      readFileSync(new URL('../../../../docs/reference/error-codes.md', import.meta.url), 'utf8'),
    ).toBe(doc);
  });
});
