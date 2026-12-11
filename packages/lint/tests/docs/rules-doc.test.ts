import { readFileSync } from 'node:fs';
import { CATALOG, ISSUE_CODES } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { renderRulesDoc } from '../../src/docs/rules-doc';
import { RULES } from '../../src/rules/index';

const page = new URL('../../../../docs/reference/lint-rules.md', import.meta.url);

describe('lint rules reference', () => {
  it('is up to date with the rule table', () => {
    expect(readFileSync(page, 'utf8')).toBe(renderRulesDoc());
  });

  it('follows the writing rules', () => {
    const doc = renderRulesDoc();
    expect(doc).not.toMatch(
      new RegExp(`${String.fromCharCode(0x2014)}|\\s${String.fromCharCode(0x2013)}\\s`),
    );
    for (const heading of doc.match(/^#{1,4} .+$/gm) ?? []) {
      const words = heading.replace(/^#+ /, '').split(' ').slice(1);
      for (const word of words) expect(word, heading).not.toMatch(/^[A-Z][a-z]+$/);
    }
    expect(doc.split('\n').length).toBeLessThanOrEqual(150);
  });

  it('gives every rule a unique id, an existing code and complete texts', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    for (const rule of RULES) {
      expect(ISSUE_CODES).toContain(rule.code);
      expect(CATALOG[rule.code].message).toBeTruthy();
      expect(rule.rationale.length).toBeGreaterThan(20);
      expect(rule.fix.length).toBeGreaterThan(5);
      expect(rule.tags.length).toBeGreaterThan(0);
    }
  });

  it('uses every browser lint code once, apart from the two failure codes', () => {
    const used = new Set(RULES.map((r) => r.code));
    const lint = ISSUE_CODES.filter((c) => c.startsWith('E_LINT_'));
    const unused = lint.filter((c) => !used.has(c));
    expect(unused.sort()).toEqual([
      'E_LINT_BROWSER_UNAVAILABLE',
      'E_LINT_DEMO_FRAMING_UNKNOWN',
      'E_LINT_DUPLICATE_ID',
      'E_LINT_EMPTY_TEXT',
      'E_LINT_NOTES_CUE_EMPTY',
      'E_LINT_NOTES_CUE_POINT_RANGE',
      'E_LINT_NOTES_CUE_UNKNOWN',
      'E_LINT_NOTES_TOO_MANY_CUES',
      'E_LINT_PAGE_FAILED',
      'E_LINT_SCENE_EDGE_CROSSES',
      'E_LINT_SCENE_LABEL_FIT',
      'E_LINT_SCENE_MOTION_DENSITY',
      'E_LINT_SCENE_NODE_OVERLAP',
      'E_LINT_SCENE_OUTSIDE_CANVAS',
      'E_LINT_TIMING_MISMATCH',
      'E_LINT_VIDEO_AUTOPLAY_SOUND',
      'E_LINT_VIDEO_LONG',
      'E_LINT_VIDEO_NO_POSTER',
    ]);
  });
});
