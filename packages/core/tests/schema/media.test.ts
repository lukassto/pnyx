import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/parse/parse-deck';
import { generateJsonSchemas } from '../../src/schema/json-schema';
import { validateSlide } from '../../src/validate/slide';
import { semanticIssues } from '../../src/validate/semantic';
import type { Deck } from '../../src/model/deck';
import { slideFiles } from '../../src/media/files';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const codes = (raw: unknown): string[] => {
  const result = validateSlide(raw, 1);
  return result.ok ? [] : result.error.map((i) => i.code);
};
const video = (fields: Record<string, unknown>): Record<string, unknown> => ({
  type: 'video',
  ...fields,
});
const demo = (fields: Record<string, unknown>): Record<string, unknown> => ({
  type: 'demo',
  ...fields,
});

describe('video slide', () => {
  it('takes exactly one source', () => {
    expect(codes(video({ src: 'media/a.mp4' }))).toEqual([]);
    expect(codes(video({ src: 'media/a.webm', poster: 'images/p.png', muted: true }))).toEqual([]);
    expect(codes(video({ youtube: 'a1B2c3D4ecQ' }))).toEqual([]);
    expect(codes(video({ vimeo: '76979871', hash: '8272103f6e' }))).toEqual([]);
    expect(codes(video({}))).toEqual(['E_SCHEMA_VIDEO_SOURCE']);
    expect(codes(video({ src: 'a.mp4', youtube: 'a1B2c3D4ecQ' }))).toEqual([
      'E_SCHEMA_VIDEO_SOURCE',
    ]);
    expect(codes(video({ youtube: 'a1B2c3D4ecQ', vimeo: '76979871' }))).toEqual([
      'E_SCHEMA_VIDEO_SOURCE',
    ]);
  });

  it('accepts a pasted link and refuses anything else for an id', () => {
    expect(codes(video({ youtube: 'https://youtu.be/a1B2c3D4ecQ' }))).toEqual([]);
    expect(codes(video({ vimeo: 'https://vimeo.com/76979871' }))).toEqual([]);
    for (const youtube of [
      'x" onload="alert(1)',
      'javascript:alert(1)',
      'https://evil.example/watch?v=a1B2c3D4ecQ',
      'a1B2c3D4ecQ/../x',
      'https://youtu.be/a1B2c3D4ecQ"onload=1',
    ])
      expect(codes(video({ youtube })), youtube).toEqual(['E_SCHEMA_VIDEO_ID']);
    for (const vimeo of ['7697/9871', '7697?x=1', 'abc', 'https://youtu.be/a1B2c3D4ecQ'])
      expect(codes(video({ vimeo })), vimeo).toEqual(['E_SCHEMA_VIDEO_ID']);
  });

  it('refuses a number where YAML would read the quoted Vimeo id as a number', () => {
    expect(codes(video({ vimeo: 76979871 }))).toEqual(['E_SCHEMA_TYPE_MISMATCH']);
  });

  it('needs an mp4 or webm file inside the deck folder', () => {
    expect(codes(video({ src: 'media/a.mov' }))).toEqual(['E_SCHEMA_VIDEO_FORMAT']);
    expect(codes(video({ src: 'media/a.mp4.exe' }))).toEqual(['E_SCHEMA_VIDEO_FORMAT']);
    for (const src of [
      '../a.mp4',
      '/etc/a.mp4',
      'https://example.org/a.mp4',
      'data:video/mp4;base64,AAAA',
    ])
      expect(codes(video({ src })), src).toContain('E_SCHEMA_UNSAFE_PATH');
    expect(codes(video({ src: 'a.mp4', poster: 'https://example.org/p.png' }))).toContain(
      'E_SCHEMA_UNSAFE_PATH',
    );
  });

  it('keeps the click as the start of a site player', () => {
    expect(codes(video({ youtube: 'a1B2c3D4ecQ', autoplay: true }))).toEqual([
      'E_SCHEMA_VIDEO_AUTOPLAY',
    ]);
    expect(codes(video({ vimeo: '76979871', autoplay: true }))).toEqual([
      'E_SCHEMA_VIDEO_AUTOPLAY',
    ]);
    expect(codes(video({ src: 'a.mp4', autoplay: true }))).toEqual([]);
  });

  it('checks the hash, the range and the limits', () => {
    expect(codes(video({ youtube: 'a1B2c3D4ecQ', hash: 'abc' }))).toEqual(['E_SCHEMA_VIDEO_ID']);
    expect(codes(video({ vimeo: '76979871', hash: 'XYZ' }))).toEqual(['E_SCHEMA_VIDEO_ID']);
    expect(codes(video({ src: 'a.mp4', start: 10, end: 10 }))).toEqual(['E_SCHEMA_VIDEO_RANGE']);
    expect(codes(video({ src: 'a.mp4', start: 20, end: 10 }))).toEqual(['E_SCHEMA_VIDEO_RANGE']);
    expect(codes(video({ src: 'a.mp4', start: 10, end: 11 }))).toEqual([]);
    expect(codes(video({ src: 'a.mp4', start: -1 }))).not.toEqual([]);
    expect(codes(video({ src: 'a.mp4', start: 36_001 }))).not.toEqual([]);
    expect(codes(video({ src: 'a.mp4', start: 1.5 }))).not.toEqual([]);
    expect(codes(video({ src: 'a.mp4', frame: 'laser' }))).not.toEqual([]);
  });
});

describe('demo slide', () => {
  it('needs an address or a program', () => {
    expect(codes(demo({ url: 'https://example.org' }))).toEqual([]);
    expect(codes(demo({ app: 'Terminal' }))).toEqual([]);
    expect(codes(demo({}))).toEqual(['E_SCHEMA_DEMO_TARGET']);
    expect(codes(demo({ text: 'Say it.' }))).toEqual(['E_SCHEMA_DEMO_TARGET']);
  });

  it('opens https, and http on this computer only', () => {
    for (const url of ['http://localhost:5173', 'http://127.0.0.1:3000/x', 'http://[::1]:8080'])
      expect(codes(demo({ url })), url).toEqual([]);
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,x',
      'file:///etc/passwd',
      'http://evil.com',
      'http://localhost.evil.com',
      'http://127.0.0.1@evil.com',
      'https://user:pw@example.org',
      '//example.org',
      'example.org',
      'https://example.org/a b',
      'https://‮example.org',
    ])
      expect(codes(demo({ url })), url).toEqual(['E_SCHEMA_DEMO_URL']);
  });

  it('shows a page inside the deck only with an address', () => {
    expect(codes(demo({ app: 'Terminal', mode: 'embed' }))).toEqual(['E_SCHEMA_DEMO_EMBED_URL']);
    expect(codes(demo({ url: 'http://localhost:5173', mode: 'embed' }))).toEqual([]);
    expect(codes(demo({ url: 'https://example.org', mode: 'window' }))).toEqual([]);
    expect(codes(demo({ url: 'https://example.org', mode: 'popup' }))).not.toEqual([]);
  });

  it('makes a QR code of a public address only', () => {
    expect(codes(demo({ url: 'https://example.org', qr: true }))).toEqual([]);
    expect(codes(demo({ url: 'http://localhost:5173', qr: true }))).toEqual(['E_SCHEMA_DEMO_QR']);
    expect(codes(demo({ app: 'Terminal', qr: true }))).toEqual(['E_SCHEMA_DEMO_QR']);
    for (const url of ['https://localhost', 'https://intranet', 'http://127.0.0.1:3000'])
      expect(codes(demo({ url, qr: true })), url).toEqual(['E_SCHEMA_DEMO_QR']);
  });
});

describe('cards with a picture', () => {
  it('takes a file and an alt text', () => {
    const slide = clone(VALID_SLIDES.cards) as { cards: Record<string, unknown>[] };
    slide.cards[0] = { ...slide.cards[0], image: { src: 'images/a.png', alt: 'A mock chart' } };
    expect(codes(slide)).toEqual([]);
    slide.cards[0] = { ...slide.cards[0], image: { src: 'images/a.png' } };
    expect(codes(slide)).not.toEqual([]);
    slide.cards[0] = { ...slide.cards[0], image: { src: 'https://example.org/a.png', alt: 'x' } };
    expect(codes(slide)).toContain('E_SCHEMA_UNSAFE_PATH');
  });
});

describe('a deck cannot grant itself network access', () => {
  const source = (extra: string) => `---
schemaVersion: 1
title: Network
${extra}
---

::: video
id: clip
youtube: a1B2c3D4ecQ
poster: images/p.png
:::

Notes:
Say it.
`;

  it('refuses a network key in the frontmatter as an unknown field', () => {
    const result = parseDeck(source('network:\n  accept:\n    - youtube'));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]).toMatchObject({ code: 'E_SCHEMA_UNKNOWN_FIELD' });
  });

  it('refuses it on the slide too', () => {
    expect(codes(video({ youtube: 'a1B2c3D4ecQ', network: ['youtube'] }))).toEqual([
      'E_SCHEMA_UNKNOWN_FIELD',
    ]);
    expect(codes(demo({ url: 'https://example.org', accept: ['*'] }))).toEqual([
      'E_SCHEMA_UNKNOWN_FIELD',
    ]);
  });

  it('parses the same deck without the key', () => {
    expect(parseDeck(source('')).ok).toBe(true);
  });
});

describe('checks that need the whole deck', () => {
  const deck = (...slides: Record<string, unknown>[]): Deck => ({
    meta: {} as Deck['meta'],
    slides: slides.map((s, i) => ({ id: `s${i}`, notes: 'n', ...s })) as unknown as Deck['slides'],
  });
  const lint = (d: Deck) => semanticIssues(d).map((i) => `${i.code}@${i.slide ?? ''}`);

  it('hints at a video without a poster, with sound autoplay and with a long range', () => {
    expect(lint(deck(video({ youtube: 'a1B2c3D4ecQ' })))).toEqual(['E_LINT_VIDEO_NO_POSTER@1']);
    expect(lint(deck(video({ src: 'a.mp4', poster: 'p.png', autoplay: true })))).toEqual([
      'E_LINT_VIDEO_AUTOPLAY_SOUND@1',
    ]);
    expect(
      lint(deck(video({ src: 'a.mp4', poster: 'p.png', autoplay: true, muted: true }))),
    ).toEqual([]);
    expect(lint(deck(video({ src: 'a.mp4', poster: 'p.png', start: 0, end: 601 })))).toEqual([
      'E_LINT_VIDEO_LONG@1',
    ]);
    expect(lint(deck(video({ src: 'a.mp4', poster: 'p.png', start: 0, end: 600 })))).toEqual([]);
  });

  it('warns once per slide that a site may refuse to be framed, but not for this computer', () => {
    expect(lint(deck(demo({ url: 'https://app.example.org', mode: 'embed' })))).toEqual([
      'E_LINT_DEMO_FRAMING_UNKNOWN@1',
    ]);
    expect(lint(deck(demo({ url: 'http://localhost:5173', mode: 'embed' })))).toEqual([]);
    expect(lint(deck(demo({ url: 'https://app.example.org' })))).toEqual([]);
  });
});

describe('files of a slide', () => {
  it('lists pictures, card images, posters and video files', () => {
    const slide = (fields: Record<string, unknown>) =>
      ({ id: 'x', notes: '', ...fields }) as unknown as Parameters<typeof slideFiles>[0];
    expect(slideFiles(slide({ type: 'video', src: 'a.mp4', poster: 'p.png' }))).toEqual({
      images: ['p.png'],
      videos: ['a.mp4'],
    });
    expect(slideFiles(slide({ type: 'video', youtube: 'a1B2c3D4ecQ' }))).toEqual({
      images: [],
      videos: [],
    });
    expect(slideFiles(slide({ type: 'cards', cards: [{ image: { src: 'c.png' } }, {}] }))).toEqual({
      images: ['c.png'],
      videos: [],
    });
    expect(slideFiles(slide({ type: 'image', images: [{ src: 'i.png' }] }))).toEqual({
      images: ['i.png'],
      videos: [],
    });
    expect(slideFiles(slide({ type: 'title' }))).toEqual({ images: [], videos: [] });
  });
});

describe('JSON Schema', () => {
  it('describes the new slide types and the card image', () => {
    const text = JSON.stringify(generateJsonSchemas().slide);
    expect(text).toContain('"youtube"');
    expect(text).toContain('"vimeo"');
    expect(text).toContain('"poster"');
    expect(text).toContain('"window"');
    expect(text).toContain('"embed"');
    expect(JSON.stringify(generateJsonSchemas().deck)).toContain('"alt"');
  });
});
