import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  addPnyxHeader,
  hasPnyxHeader,
  parsePnyxFile,
  serializePnyxFile,
  validateTheme,
} from '../../src/index';

const THEME = `# A dark theme with a green accent.
pnyx: theme
v: 1
name: midnight
label: Midnight
mode: dark
colors:
  bg: "#101820"
  bgAlt: "#16222e"
  surface: "#1d2b3a"
  ink: "#f2f5f7"
  muted: "#b4c0cb"
  dim: "#8795a3"
  accent: "#3ddc97"
  accentAlt: "#6ec6ff"
  good: "#3ddc97"
  bad: "#ff6b6b"
  line: "#2c3e50"
fonts:
  body: { family: Inter, fallback: sans-serif, cyrillicFallback: Manrope }
  heading: { family: Inter, fallback: sans-serif, cyrillicFallback: Manrope }
  mono: { family: JetBrains Mono, fallback: monospace, cyrillicFallback: JetBrains Mono }
scale: { title: 1, body: 1 }
radius: { card: 8px }
`;

const code = (text: string, kind?: 'theme' | 'template' | 'layout') => {
  const r = parsePnyxFile(text, kind);
  return !r.ok && r.error[0]?.code;
};

describe('design files', () => {
  it('reads a hand-written theme with comments and unquoted words', () => {
    const r = parsePnyxFile(THEME, 'theme');
    expect(r.ok && r.value.kind).toBe('theme');
    expect(r.ok && r.value.payload.name).toBe('midnight');
  });
  it('suggests the header when it is missing and names the kind when it is wrong', () => {
    const bare = THEME.replace('pnyx: theme\nv: 1\n', '');
    expect(code(bare, 'theme')).toBe('E_FILE_HEADER_EXPECTED');
    expect(code(bare)).toBe('E_FILE_HEADER_MISSING');
    expect(code(THEME, 'template')).toBe('E_FILE_KIND_MISMATCH');
    expect(code(THEME.replace('v: 1', 'v: 2'), 'theme')).toBe('E_FILE_VERSION_UNSUPPORTED');
  });
  it('refuses anchors, aliases and duplicate keys', () => {
    expect(code(`${THEME}x: &a 1\n`, 'theme')).toBe('E_FILE_NOT_YAML');
    expect(code(`${THEME}x: *a\n`, 'theme')).toBe('E_FILE_NOT_YAML');
    expect(code(`${THEME}name: other\n`, 'theme')).toBe('E_FILE_NOT_YAML');
  });
  it('adds the header as a text edit and keeps comments', () => {
    const bare = THEME.replace('pnyx: theme\nv: 1\n', '');
    const edited = addPnyxHeader('theme', bare);
    expect(edited).toBe(`pnyx: theme\nv: 1\n${bare}`);
    expect(edited.endsWith(bare)).toBe(true);
    expect(parsePnyxFile(edited, 'theme').ok).toBe(true);
    expect(addPnyxHeader('theme', `---\n${bare}`).startsWith('---\npnyx: theme\nv: 1\n')).toBe(
      true,
    );
    expect(addPnyxHeader('theme', bare.replace(/\n/g, '\r\n'))).toContain('v: 1\r\n');
    expect(hasPnyxHeader(THEME)).toBe(true);
    expect(hasPnyxHeader(bare)).toBe(false);
  });
  it('keeps JSON bodies valid when the header is added', () => {
    const json = '{"name":"mine","mode":"dark"}';
    expect(JSON.parse(addPnyxHeader('theme', json))).toMatchObject({ pnyx: 'theme', v: 1 });
  });
  it('validates a theme without a header, as the website editor does', () => {
    const r = parsePnyxFile(THEME, 'theme');
    expect(r.ok && validateTheme(r.value.payload).ok).toBe(true);
  });
  it('round trips every design kind through canonical YAML', () => {
    const theme = parsePnyxFile(THEME, 'theme');
    const text = theme.ok ? serializePnyxFile('theme', theme.value.payload) : theme;
    expect(text.ok && text.value.startsWith('pnyx: theme\nv: 1\nname: midnight\n')).toBe(true);
    const again = text.ok ? parsePnyxFile(text.value, 'theme') : text;
    expect(again.ok && again.value.payload).toEqual(theme.ok && theme.value.payload);
    const layout = { name: 'hero', fields: { heading: { type: 'markdown', required: true } } };
    const lt = serializePnyxFile('layout', layout);
    expect(lt.ok && parsePnyxFile(lt.value, 'layout').ok).toBe(true);
    const template = { name: 'talk', title: 'Talk', deck: 'deck.md', variables: [] };
    const tt = serializePnyxFile('template', template);
    expect(tt.ok && parsePnyxFile(tt.value, 'template').ok).toBe(true);
  });
  it('property: the header edit never changes the rest of a text', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z]{1,8}: [a-z0-9]{1,8}(\n[a-z]{1,8}: [a-z0-9]{1,8}){0,4}$/),
        (body) => {
          const out = addPnyxHeader('layout', `${body}\n`);
          expect(out.endsWith(`${body}\n`)).toBe(true);
          expect(out.startsWith('pnyx: layout\nv: 1\n')).toBe(true);
        },
      ),
    );
  });
  it('property: canonical serialisation is stable for layout names and fields', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z][a-z0-9]{0,15}$/),
        fc.constantFrom('text', 'markdown', 'list', 'image', 'icon'),
        (name, type) => {
          const text = serializePnyxFile('layout', { name, fields: { body: { type } } });
          expect(text.ok).toBe(true);
          const back = text.ok ? parsePnyxFile(text.value, 'layout') : text;
          const second = back.ok ? serializePnyxFile('layout', back.value.payload) : back;
          expect(second.ok && text.ok && second.value).toBe(text.ok && text.value);
        },
      ),
    );
  });
});
