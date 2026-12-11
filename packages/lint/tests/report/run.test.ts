import { describe, expect, it } from 'vitest';
import { normalise } from '../../src/report/normalise';
import { runRules } from '../../src/report/run';
import { RULES } from '../../src/rules/index';
import type { RawMeasurements } from '../../src/collect/raw';
import { deck, rawText, slide, text } from '../fixtures/measure';

describe('runRules', () => {
  it('turns findings into issues with slide, selector and numbers', () => {
    const report = runRules(deck([{ scrollHeight: 1272 }]));
    const first = report.findings.find((f) => f.rule === 'overflow');
    expect(first).toMatchObject({
      code: 'E_LINT_OVERFLOW',
      severity: 'error',
      slide: 1,
      slideId: 's1',
      selector: '#s-s1 .pnx-frame',
      measured: 192,
      path: '#s-s1 .pnx-frame',
    });
    expect(first?.message).toContain('192');
    expect(first?.fix).toBeTruthy();
    expect(report.errors).toBe(1);
  });

  it('lets a finding lower its severity and counts both kinds', () => {
    const report = runRules(deck([{ texts: [text({ fontSize: 28, words: 8 })], notesWords: 0 }]));
    expect(report.findings.find((f) => f.rule === 'min-font-size')?.severity).toBe('warning');
    expect(report.warnings).toBeGreaterThan(0);
  });

  it('gives a short label its own fix hint and body text the general one', () => {
    const label = runRules(
      deck([{ texts: [text({ fontSize: 14, role: 'caption' })], notesWords: 0 }]),
    );
    const hint = label.findings.find((f) => f.rule === 'min-font-size')?.fix ?? '';
    expect(hint).toContain('aria-hidden');
    expect(hint).not.toContain('Shorten');
    const body = runRules(deck([{ texts: [text({ fontSize: 18, words: 12 })], notesWords: 0 }]));
    expect(body.findings.find((f) => f.rule === 'min-font-size')?.fix).toContain('Shorten');
  });

  it('orders by slide, then by rule', () => {
    const report = runRules(deck([{ notesWords: 0 }, { scrollHeight: 2000, notesWords: 0 }]));
    const slides = report.findings.map((f) => f.slide ?? 0);
    expect(slides).toEqual([...slides].sort((a, b) => a - b));
  });

  it('skips rules by id and reports clean decks without findings', () => {
    const m = deck([{ scrollHeight: 2000 }]);
    expect(runRules(m, RULES).findings.some((f) => f.rule === 'overflow')).toBe(true);
    expect(runRules(m, RULES, ['overflow']).findings.some((f) => f.rule === 'overflow')).toBe(
      false,
    );
  });

  it('returns the same report twice', () => {
    const m = deck([{ scrollHeight: 1500 }, { type: 'cards' }, { type: 'cards' }]);
    expect(JSON.stringify(runRules(m))).toBe(JSON.stringify(runRules(m)));
  });
});

describe('normalise', () => {
  it('derives lines, last line words and area from word boxes', () => {
    const wordBoxes = [
      { x: 0, y: 0, w: 10, h: 20, c: 0 },
      { x: 20, y: 0, w: 10, h: 20, c: 0 },
      { x: 0, y: 30, w: 10, h: 20, c: 0 },
    ];
    const input: RawMeasurements = {
      stage: { w: 1920, h: 1080 },
      tokens: [],
      slides: [{ ...slide(), texts: [rawText(text(), wordBoxes)] }],
    };
    const m = normalise(input, {
      files: [],
      failed: [],
      motion: { running: 0, selectors: [] },
      trust: 'strict',
    });
    expect(m.slides[0]?.texts[0]).toMatchObject({
      lines: 2,
      lastLineWords: 1,
      words: 3,
      area: 600,
    });
  });
});
