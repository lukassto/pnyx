import { DEFAULTS, parsePnyxFile } from '@pnyx/core';
import { FONT_MANIFEST, compileThemeCss, resolveTheme } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { contrastWarnings } from '../src/lib/theme-lab/contrast.ts';
import { deriveColors } from '../src/lib/theme-lab/derive.ts';
import { APPLY_COMMAND, themeYaml } from '../src/lib/theme-lab/export.ts';
import { canUndo, createHistory, push, undo } from '../src/lib/theme-lab/history.ts';
import { PAIRINGS, fontId } from '../src/lib/theme-lab/pairings.ts';
import * as S from '../src/lib/theme-lab/state.ts';
import { load, sanitize, save } from '../src/lib/theme-lab/storage.ts';
import { buildTheme, colorError, fieldErrors, isValid } from '../src/lib/theme-lab/theme.ts';
import { themeVars } from '../src/lib/theme-lab/vars.ts';

const edited = S.withRadius(S.withPairing(S.withColor(S.initialState('clean-light'), 'accent', '#ff00aa'), 'editorial'), 8);

describe('theme building and validation', () => {
  it('leaves an untouched built-in theme exactly as it is', () => {
    for (const id of DEFAULTS.theme.builtIn) {
      const theme = buildTheme(S.initialState(id));
      expect(theme.name).toBe(id);
      expect(isValid(S.initialState(id))).toBe(true);
    }
  });
  it('applies edits, derives dependent colours and stays valid', () => {
    const theme = buildTheme(S.withColor(S.initialState('cyan-mint'), 'bg', '#101010'));
    expect(theme.colors.bg).toBe('#101010');
    expect(theme.colors.bgAlt).not.toBe('#0A1F27');
    expect(theme.colors.good).toBe('#4ADE80');
    expect(isValid(edited)).toBe(true);
    expect(buildTheme(edited).name).toBe('clean-light-custom');
  });
  it('rejects values with the schema of the core', () => {
    const s = S.initialState();
    expect(colorError(s, 'accent', '#2dd4bf')).toBeUndefined();
    expect(colorError(s, 'accent', 'rgb(10 20 30 / 50%)')).toBeUndefined();
    for (const bad of ['red', 'url(x)', '#12', 'expression(1)', '#ggg000', ''])
      expect(colorError(s, 'accent', bad), bad).toBeDefined();
    expect(fieldErrors(s)).toEqual([]);
  });
  it('keeps pairing ids and fonts in line with the embedded font set', () => {
    const families = new Set(FONT_MANIFEST.map((f) => f.family));
    const ids = new Set(FONT_MANIFEST.map((f) => f.id));
    for (const p of PAIRINGS)
      for (const role of [p.body, p.heading, p.mono]) {
        expect(families.has(role.family), role.family).toBe(true);
        expect(ids.has(fontId(role.family)), role.family).toBe(true);
      }
  });
});

describe('css variables', () => {
  it('uses every custom property name the renderer emits for colours, fonts and radii', () => {
    const resolved = resolveTheme('cyan-mint');
    if (!resolved.ok) throw new Error('theme');
    const css = compileThemeCss(resolved.value);
    const emitted = [...css.matchAll(/(--pnx-[a-z-]+):/g)].map((m) => m[1]);
    const ours = Object.keys(themeVars(resolved.value.theme));
    const structural = ['--pnx-gap-base', '--pnx-pad', '--pnx-scale-title', '--pnx-scale-body', '--pnx-scale-notes'];
    for (const name of emitted) if (!structural.includes(name ?? '')) expect(ours, name).toContain(name);
  });
});

describe('contrast', () => {
  it('passes the built-in themes and warns on low contrast', () => {
    expect(contrastWarnings(buildTheme(S.initialState('clean-light')).colors)).toEqual([]);
    const poor = buildTheme(S.withColor(S.initialState('clean-light'), 'muted', '#eeeeee'));
    expect(contrastWarnings(poor.colors).some((w) => w.pair.startsWith('muted'))).toBe(true);
  });
});

describe('yaml export', () => {
  it('round trips through the parser and the core validation', () => {
    for (const state of [S.initialState('mono-bw'), edited]) {
      const text = themeYaml(buildTheme(state));
      expect(text).toContain(APPLY_COMMAND);
      const parsed = parsePnyxFile(text, 'theme');
      expect(parsed.ok).toBe(true);
      if (parsed.ok)
        expect((parsed.value.payload as { colors: { accent: string } }).colors.accent).toBe(
          buildTheme(state).colors.accent,
        );
    }
  });
  it('is a valid theme for the renderer', () => {
    const parsed = parsePnyxFile(themeYaml(buildTheme(edited)), 'theme');
    expect(parsed.ok).toBe(true);
    expect(resolveTheme(parsed.ok ? (parsed.value.payload as never) : 'mono-bw').ok).toBe(true);
  });
});

describe('derive, history and storage', () => {
  it('derives only what depends on an edit', () => {
    const base = buildTheme(S.initialState('cyan-mint')).colors;
    expect(deriveColors(base, { accent: '#ff0000' })).toEqual({ ...base, accent: '#ff0000' });
  });
  it('undoes and ignores no-op pushes', () => {
    let h = createHistory(S.initialState());
    h = push(h, S.initialState());
    expect(canUndo(h)).toBe(false);
    h = push(h, S.withRadius(S.initialState(), 4));
    expect(h.present.radius).toBe(4);
    expect(undo(h).present.radius).toBeNull();
  });
  it('persists and drops tampered values', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    save(store, edited);
    expect(load(store)).toEqual(edited);
    const hostile = sanitize({ base: '<x>', aspect: '1:1', pairing: 'nope', radius: 9999, colors: { accent: 'url(javascript:1)', bg: '#000000' } });
    expect(hostile).toEqual({ ...S.initialState(), colors: { bg: '#000000' } });
    expect(load(undefined)).toEqual(S.initialState());
  });
});
