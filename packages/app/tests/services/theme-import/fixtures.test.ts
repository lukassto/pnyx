import { parsePnyxFile } from '@pnyx/core';
import { checkContrast } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { fixture, page, runImport } from './helpers';

const NAMES = ['dark-gradient', 'light-flat', 'var-heavy', 'sparse'] as const;

describe('theme import from neutral fixture pages', () => {
  it('reads a dark page with gradients, writes layers and keeps the contrast', async () => {
    const { result, fs, text } = await runImport(
      { 'ref/dark-gradient.html': fixture('dark-gradient') },
      { file: 'ref/dark-gradient.html' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { theme, report } = result.value;
    expect(theme.mode).toBe('dark');
    expect(theme.colors.bg).toBe('#0b1020');
    expect(theme.colors.ink).toBe('#e8ecff');
    expect(theme.radius).toEqual({ card: '20px', image: '12px', button: '32px' });
    expect(theme.spacing).toEqual({ gap: '24px', padding: '80px' });
    expect(theme.fonts.body.family).toBe('Space Grotesk');
    expect(theme.fonts.heading).toMatchObject({ family: 'Source Serif 4', fallback: 'serif' });
    expect(theme.fonts.mono).toMatchObject({ family: 'JetBrains Mono', fallback: 'monospace' });
    expect(theme.motion).toEqual({ enter: 'fade-up', duration: 600 });
    expect(theme.layers).toHaveLength(2);
    expect(theme.layers?.every((l) => l.position === 'full' && l.opacity !== undefined)).toBe(true);
    expect(checkContrast(theme.colors).filter((c) => !c.passes)).toEqual([]);
    expect(report.ignored.scripts).toBe(1);
    expect(report.counts.unmapped).toBeGreaterThan(0);
    // The pack is on disk: the theme file and the generated layer pictures.
    expect([...fs.files.keys()].sort()).toEqual([
      'ref/dark-gradient.html',
      'themes/dark-gradient/assets/gradient-1.svg',
      'themes/dark-gradient/assets/gradient-2.svg',
      'themes/dark-gradient/theme.pnyx',
    ]);
    const svg = text('themes/dark-gradient/assets/gradient-1.svg');
    expect(svg).toContain('<linearGradient');
    expect(text('themes/dark-gradient/assets/gradient-2.svg')).toContain('<radialGradient');
    expect(parsePnyxFile(text('themes/dark-gradient/theme.pnyx'), 'theme').ok).toBe(true);
  });

  it('reads a light flat page without layers', async () => {
    const { result } = await runImport(
      { 'light.html': fixture('light-flat') },
      { file: 'light.html', name: 'flat' },
    );
    expect(result.ok && result.value.dir).toBe('themes/flat');
    if (!result.ok) return;
    const { theme } = result.value;
    expect(theme.mode).toBe('light');
    expect(theme.colors).toMatchObject({
      bg: '#fafaf7',
      ink: '#1d1d1b',
      surface: '#ffffff',
      accent: '#b4411f',
      bad: '#b3261e',
    });
    expect(theme.fonts.body.family).toBe('Source Serif 4');
    expect(theme.fonts.heading.family).toBe('Inter');
    expect(theme.radius.card).toBe('4px');
    expect(theme.layers).toBeUndefined();
    expect(theme.motion).toBeUndefined();
  });

  it('resolves var() chains and reports what it could not use', async () => {
    const { result } = await runImport({ 'v.html': fixture('var-heavy') }, { file: 'v.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { theme, report } = result.value;
    expect(theme.mode).toBe('dark');
    expect(theme.colors.bg).toBe('#101820');
    expect(theme.colors.ink).toBe('#f2f4f8');
    expect(theme.colors.accent).toMatch(/^#[0-9a-f]{6}$/);
    expect(theme.colors.accentAlt).not.toBe(theme.colors.accent);
    expect(theme.radius.card).toBe('12px');
    expect(theme.fonts.body.family).toBe('Geist');
    const notes = report.items.map((i) => i.note).join('\n');
    expect(notes).toContain('1 values use var() that could not be resolved');
    expect(notes).toContain('1 colours use a syntax the theme cannot take');
  });

  it('fills what a sparse page leaves out from the colours around it', async () => {
    const { result } = await runImport({ 's.html': fixture('sparse') }, { file: 's.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { theme, report } = result.value;
    expect(theme.colors.ink).toBe('#222222');
    expect(theme.mode).toBe('light');
    expect(report.counts.taken).toBe(1);
    expect(report.counts.approximated).toBeGreaterThan(10);
  });

  it('writes a valid theme with a passing contrast for every fixture, also in a dry run', async () => {
    for (const name of NAMES) {
      const { result, fs } = await runImport(
        { [`${name}.html`]: fixture(name) },
        { file: `${name}.html`, dryRun: true },
      );
      expect(result.ok, name).toBe(true);
      if (!result.ok) continue;
      expect(result.value.dryRun).toBe(true);
      expect(fs.files.size).toBe(1);
      expect(checkContrast(result.value.theme.colors).filter((c) => !c.passes)).toEqual([]);
      expect(result.value.lines[0]).toContain('Dry run');
      expect(result.value.files.length).toBeGreaterThan(0);
    }
  });

  it('refuses a page without any look', async () => {
    const { result } = await runImport({ 'e.html': fixture('empty') }, { file: 'e.html' });
    expect(!result.ok && result.error[0]?.code).toBe('E_THEME_IMPORT_EMPTY');
  });
});

describe('theme import options and refusals', () => {
  const files = { 'a.html': fixture('light-flat') };

  it('names the theme from the file and refuses to replace one without --force', async () => {
    const first = await runImport(files, { file: 'a.html', out: 'brand/pack' });
    expect(first.result.ok && first.result.value.file).toBe('brand/pack/theme.pnyx');
    const again = await runImport({ ...files, 'themes/a/theme.pnyx': 'x' }, { file: 'a.html' });
    expect(!again.result.ok && again.result.error[0]?.code).toBe('E_FS_EXISTS');
    const forced = await runImport(
      { ...files, 'themes/a/theme.pnyx': 'x' },
      { file: 'a.html', force: true },
    );
    expect(forced.result.ok).toBe(true);
    expect(forced.text('themes/a/theme.pnyx')).toContain('pnyx: theme');
  });

  it('refuses a bad name and a file that is not an HTML page', async () => {
    const bad = await runImport(files, { file: 'a.html', name: 'Not A Slug' });
    expect(!bad.result.ok && bad.result.error[0]?.code).toBe('E_CLI_NAME_INVALID');
    for (const file of ['shot.png', 'style.css', 'deck.md']) {
      const r = await runImport({ [file]: 'x' }, { file });
      expect(!r.result.ok && r.result.error[0]?.code, file).toBe('E_THEME_IMPORT_UNSUPPORTED');
    }
    const missing = await runImport({}, { file: 'nothing.html' });
    expect(!missing.result.ok && missing.result.error[0]?.code).toBe('E_FS_NOT_FOUND');
  });
});

describe('theme import with short variable names and glow elements', () => {
  it('takes the roles from --a, --b and --mute, not from emphasis, badge or legend rules', async () => {
    const { result } = await runImport({ 's.html': fixture('short-vars') }, { file: 's.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { theme, report } = result.value;
    expect(theme.colors).toMatchObject({
      bg: '#0e1116',
      ink: '#eef1f5',
      accent: '#ff6b3d',
      accentAlt: '#3dd6c6',
      muted: '#8b93a1',
      line: '#262c36',
    });
    expect(theme.colors.bad).not.toBe('#ff00aa');
    expect(theme.colors.muted).not.toBe('#55ffcc');
    expect(report.items.some((i) => i.field === 'colors.accent' && i.note.includes('--a'))).toBe(
      true,
    );
  });

  it('turns the glow elements into placed gradient layers and reports them', async () => {
    const { result, text } = await runImport(
      { 's.html': fixture('short-vars') },
      { file: 's.html', name: 'short-vars' },
    );
    if (!result.ok) throw new Error('import failed');
    const { theme, report } = result.value;
    expect(theme.layers).toHaveLength(3);
    const glow = text('themes/short-vars/assets/gradient-1.svg');
    // #bg .glow1 sits at left 60%, width 50%: the centre is at 85% and the radius 0.3 of the larger side.
    expect(glow).toContain('cx="0.85"');
    expect(glow).toContain('r="0.3"');
    expect(report.items.filter((i) => i.note.startsWith('glow of')).length).toBe(3);
  });

  it('uses the colours of large text and areas for the accent when no variable fits', async () => {
    const css =
      ':root{background:#101418;color:#f0f0f0}h1{color:#ff6b3d}.bar{background:#ff6b3d}strong{color:#2c8de0}.badge{color:#aa22cc}';
    const { result } = await runImport({ 'p.html': page(css) }, { file: 'p.html' });
    expect(result.ok && result.value.theme.colors.accent).toBe('#ff6b3d');
  });
});
