import { describe, expect, it } from 'vitest';
import { speakerFontCss, speakerFonts } from '../../src/output/speaker-fonts';
import { STARTER, fileOf, mustRender } from '../fixtures/deck';

const faces = (page: string, family: string): number =>
  page.split(`@font-face{font-family:'${family}'`).length - 1;

describe('speaker page fonts', () => {
  it('embeds Inter and JetBrains Mono in the notes page of a Geist deck, in a folder build', () => {
    const out = mustRender(STARTER, 'cyan-mint');
    const notes = fileOf(out, 'notes.html');
    expect(notes).toContain("@font-face{font-family:'Inter';src:url(assets/inter.woff2)");
    expect(faces(notes, 'JetBrains Mono')).toBe(1);
    expect(out.files.map((file) => file.path)).toEqual(
      expect.arrayContaining([
        'assets/inter.woff2',
        'assets/jetbrainsmono.woff2',
        'assets/geist.woff2',
      ]),
    );
    expect(fileOf(out, 'index.html')).not.toContain("font-family:'Inter'");
  });

  it('does not embed a family twice when the theme already has it', () => {
    const out = mustRender(STARTER, 'clean-light');
    expect(faces(fileOf(out, 'notes.html'), 'Inter')).toBe(0);
    expect(faces(fileOf(out, 'assets/deck.css'), 'Inter')).toBe(1);
    const inter = out.files.filter((file) => file.path === 'assets/inter.woff2');
    expect(inter).toHaveLength(1);
  });

  it('inlines the faces as data URIs in single-file mode and only on the notes page', () => {
    const out = mustRender(STARTER, 'cyan-mint', { singleFile: true });
    expect(out.files.map((file) => file.path).sort()).toEqual(['index.html', 'notes.html']);
    expect(fileOf(out, 'notes.html')).toMatch(
      /@font-face\{font-family:'Inter';src:url\(data:font\/woff2;base64,/,
    );
    expect(faces(fileOf(out, 'index.html'), 'Inter')).toBe(0);
  });

  it('lists only the families that the deck does not carry', () => {
    expect(speakerFonts([]).map((font) => font.family)).toEqual(['Inter', 'JetBrains Mono']);
    const have = speakerFonts([]).slice(0, 1);
    expect(speakerFonts(have).map((font) => font.family)).toEqual(['JetBrains Mono']);
    expect(speakerFontCss([], { singleFile: false, base: 'assets/' })).toBe('');
  });
});
