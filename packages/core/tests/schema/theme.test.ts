import { describe, expect, it } from 'vitest';
import { validateTemplate, validateTheme } from '../../src/validate/files';

const theme = () => ({
  name: 'mine',
  mode: 'dark',
  colors: Object.fromEntries(
    [
      'bg',
      'bgAlt',
      'surface',
      'ink',
      'muted',
      'dim',
      'accent',
      'accentAlt',
      'good',
      'bad',
      'line',
    ].map((k) => [k, '#0a1122']),
  ),
  fonts: {
    body: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    heading: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
    mono: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
  },
  scale: { title: 1, body: 1 },
  radius: { card: '1rem' },
});

const failCodes = (raw: unknown): string[] => {
  const r = validateTheme(raw);
  return r.ok ? [] : r.error.map((i) => i.code);
};

describe('theme schema', () => {
  it('accepts a complete theme and defaults the aspect ratio', () => {
    const r = validateTheme(theme());
    expect(r.ok && r.value.aspect).toBe('fill');
  });

  it.each(['16:9', '16:10', '4:3', 'fill'])('accepts aspect %s', (aspect) => {
    expect(validateTheme({ ...theme(), aspect }).ok).toBe(true);
  });
  it('refuses other aspect ratios', () => {
    expect(failCodes({ ...theme(), aspect: '21:9' })).toEqual(['E_SCHEMA_INVALID_VALUE']);
  });

  it.each([
    '#fff',
    '#ffff',
    '#112233',
    '#11223344',
    'rgb(1, 2, 3)',
    'rgba(1,2,3,0.5)',
    'rgb(1 2 3 / 50%)',
    'hsl(200 50% 40%)',
    'hsl(200deg, 50%, 40%)',
  ])('accepts the colour %s', (color) => {
    const t = theme();
    t.colors.bg = color;
    expect(validateTheme(t).ok).toBe(true);
  });

  it.each([
    'red',
    '#12',
    '#ggg',
    'url(x)',
    'rgb(1,2,3); background:url(//e)',
    'var(--x)',
    'expression(1)',
    '#fff}body{x:y',
    'rgb(1 2)',
  ])('refuses the colour %j', (color) => {
    const t = theme();
    t.colors.bg = color;
    expect(failCodes(t)).toEqual(['E_SCHEMA_INVALID_COLOR']);
  });

  it.each(['1rem', '0', '12px', '0.5em'])('accepts the length %s', (v) => {
    expect(validateTheme({ ...theme(), radius: { card: v } }).ok).toBe(true);
  });
  it.each(['1', '1vh', 'calc(1px)', '1rem; x', '-1px', 'auto'])('refuses the length %j', (v) => {
    expect(failCodes({ ...theme(), radius: { card: v } })).toEqual(['E_SCHEMA_INVALID_LENGTH']);
  });

  it.each(['Inter', 'JetBrains Mono', 'Source Serif 4'])('accepts the font %s', (family) => {
    const t = theme();
    t.fonts.body.family = family;
    expect(validateTheme(t).ok).toBe(true);
  });
  it.each(['Inter; x', 'a"b', "a'b", 'url(x)', 'a,b', '{'])('refuses the font %j', (family) => {
    const t = theme();
    t.fonts.body.family = family;
    expect(failCodes(t)).toEqual(['E_SCHEMA_INVALID_FONT']);
  });

  it('requires a Cyrillic fallback and keeps font files local', () => {
    const t = theme();
    delete (t.fonts.body as Record<string, unknown>).cyrillicFallback;
    expect(failCodes(t)).toEqual(['E_SCHEMA_REQUIRED']);
    const files = {
      ...theme(),
      fontFiles: [{ family: 'Inter', src: 'https://cdn.example/x.woff2' }],
    };
    expect(failCodes(files)).toEqual(['E_SCHEMA_UNSAFE_PATH']);
    expect(
      validateTheme({
        ...theme(),
        fontFiles: [
          {
            family: 'Inter',
            src: 'fonts/inter.woff2',
            weight: 400,
            subsets: ['latin', 'cyrillic'],
          },
        ],
      }).ok,
    ).toBe(true);
  });

  it('refuses unknown keys, bad scale and unsafe logo', () => {
    expect(failCodes({ ...theme(), css: 'body{}' })).toEqual(['E_SCHEMA_UNKNOWN_FIELD']);
    expect(failCodes({ ...theme(), scale: { title: 5, body: 1 } })).toEqual([
      'E_SCHEMA_OUT_OF_RANGE',
    ]);
    expect(failCodes({ ...theme(), brand: { logo: '/abs/logo.svg' } })).toEqual([
      'E_SCHEMA_UNSAFE_PATH',
    ]);
  });

  it('accepts per-layout options for known slide types only', () => {
    expect(validateTheme({ ...theme(), layouts: { title: { align: 'center' } } }).ok).toBe(true);
    expect(failCodes({ ...theme(), layouts: { banner: {} } })).toEqual(['E_SCHEMA_UNKNOWN_FIELD']);
  });
});

describe('template schema', () => {
  const base = {
    name: 'pitch',
    title: 'Pitch',
    deck: 'deck.md',
    variables: [{ key: 'company', label: 'Company', type: 'text' }],
  };
  it('accepts a template', () => {
    expect(validateTemplate(base).ok).toBe(true);
  });
  it('refuses duplicate and badly named variables', () => {
    const dup = validateTemplate({ ...base, variables: [...base.variables, ...base.variables] });
    expect(dup.ok ? [] : dup.error.map((i) => i.code)).toEqual(['E_SCHEMA_DUPLICATE_KEY']);
    const bad = validateTemplate({
      ...base,
      variables: [{ key: 'Bad-Key', label: 'x', type: 'text' }],
    });
    expect(bad.ok).toBe(false);
  });
});
