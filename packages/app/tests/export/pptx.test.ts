import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildPptx } from '../../src/export/pptx/package';
import { esc } from '../../src/export/pptx/xml';
import { assertWellFormed } from '../helpers/xml-check';
import { textOf, unzip } from '../helpers/unzip';

const png = new Uint8Array(readFileSync(new URL('../fixtures/pixel.png', import.meta.url)));
const input = {
  title: 'Deck & <more>',
  author: 'Ada',
  lang: 'ru',
  aspect: 16 / 9,
  created: Date.UTC(2026, 11, 2, 9, 0, 0),
  slides: [
    {
      name: 'Opening "quote"',
      notes: 'Line one\n\nПривет, мир & <x>',
      image: { bytes: png, format: 'png' as const },
    },
    { name: 'Second', notes: '', image: { bytes: png, format: 'jpeg' as const } },
  ],
};
const zip = buildPptx(input);
const entries = unzip(zip);
const paths = entries.map((e) => e.path);

const resolve = (from: string, target: string): string => {
  const parts = from.split('/').slice(0, -1);
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
};

describe('buildPptx', () => {
  it('starts with the content types and has every part of a presentation', () => {
    expect(paths[0]).toBe('[Content_Types].xml');
    for (const part of [
      '_rels/.rels',
      'ppt/presentation.xml',
      'ppt/slideMasters/slideMaster1.xml',
      'ppt/slideLayouts/slideLayout1.xml',
      'ppt/notesMasters/notesMaster1.xml',
      'ppt/theme/theme1.xml',
      'ppt/theme/theme2.xml',
      'ppt/slides/slide1.xml',
      'ppt/slides/slide2.xml',
      'ppt/notesSlides/notesSlide2.xml',
      'ppt/media/image1.png',
      'ppt/media/image2.jpeg',
      'docProps/core.xml',
    ])
      expect(paths).toContain(part);
  });
  it('writes well formed XML in every part', () => {
    for (const e of entries.filter((x) => /\.(xml|rels)$/.test(x.path)))
      assertWellFormed(textOf(entries, e.path), e.path);
  });
  it('resolves every relationship to a part that exists', () => {
    const rels = entries.filter((e) => e.path.endsWith('.rels'));
    expect(rels.length).toBeGreaterThan(6);
    for (const rel of rels) {
      const source = rel.path.replace('_rels/', '').replace(/\.rels$/, '');
      const text = textOf(entries, rel.path);
      for (const target of [...text.matchAll(/Target="([^"]+)"/g)].map((m) => m[1] ?? '')) {
        const hit = resolve(source === '' ? '.rels' : source, target);
        expect(paths, `${rel.path} -> ${target}`).toContain(hit);
      }
    }
  });
  it('declares a content type for every part', () => {
    const types = textOf(entries, '[Content_Types].xml');
    const defaults = [...types.matchAll(/Default Extension="(\w+)"/g)].map((m) => m[1]);
    const overrides = [...types.matchAll(/PartName="\/([^"]+)"/g)].map((m) => m[1]);
    for (const p of paths.filter((x) => x !== '[Content_Types].xml')) {
      const ext = p.split('.').pop();
      expect(overrides.includes(p) || defaults.includes(ext), p).toBe(true);
    }
    for (const o of overrides) expect(paths).toContain(o);
  });
  it('lists the slides in the presentation with matching relationship ids', () => {
    const pres = textOf(entries, 'ppt/presentation.xml');
    const ids = [...pres.matchAll(/<p:sldId id="(\d+)" r:id="(rId\d+)"/g)];
    expect(ids).toHaveLength(2);
    const rels = textOf(entries, 'ppt/_rels/presentation.xml.rels');
    for (const m of ids) expect(rels).toContain(`Id="${m[2]}"`);
    expect(pres).toContain('<p:sldSz cx="12192000" cy="6858000"/>');
  });
  it('uses the slide titles as names and puts the notes in the notes page', () => {
    expect(textOf(entries, 'ppt/slides/slide1.xml')).toContain(
      '<p:cSld name="Opening &quot;quote&quot;">',
    );
    const notes = textOf(entries, 'ppt/notesSlides/notesSlide1.xml');
    expect(notes).toContain('<a:t>Line one</a:t>');
    expect(notes).toContain('<a:t>Привет, мир &amp; &lt;x&gt;</a:t>');
    expect(notes).toContain('<a:p/>');
    expect(textOf(entries, 'ppt/notesSlides/notesSlide2.xml')).toContain('<a:p/>');
  });
  it('carries title, author, language and time in the document properties', () => {
    const core = textOf(entries, 'docProps/core.xml');
    expect(core).toContain('<dc:title>Deck &amp; &lt;more&gt;</dc:title>');
    expect(core).toContain('<dc:creator>Ada</dc:creator>');
    expect(core).toContain('2026-12-02T09:00:00Z');
  });
  it('keeps the image bytes and picks the height from the aspect ratio', () => {
    expect(
      Buffer.from(entries.find((e) => e.path === 'ppt/media/image1.png')!.data).equals(
        Buffer.from(png),
      ),
    ).toBe(true);
    const square = unzip(buildPptx({ ...input, aspect: 4 / 3 }));
    expect(textOf(square, 'ppt/presentation.xml')).toContain('cy="9144000"');
  });
});

describe('esc', () => {
  it('escapes markup and drops characters that XML forbids', () => {
    expect(esc('a<b>&"\'')).toBe('a&lt;b&gt;&amp;&quot;&apos;');
    expect(esc('x\u0000y\u0008z')).toBe('xyz');
  });
});
