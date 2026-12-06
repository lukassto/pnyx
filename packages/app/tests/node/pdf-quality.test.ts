import { readFileSync } from 'node:fs';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef } from '@cantoo/pdf-lib';
import type { PDFHexString, PDFNumber } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { createPdfLibPort } from '../../src/node/pdf-lib';
import type { HandoutInput, PdfOptions } from '../../src/ports';

const png = new Uint8Array(readFileSync(new URL('../fixtures/pixel.png', import.meta.url)));
const missing = (name: string) => (n: string) =>
  n === name ? Promise.reject(new Error('missing')) : import(n);

async function pages(count: number): Promise<Uint8Array> {
  const d = await PDFDocument.create();
  for (let i = 0; i < count; i += 1) d.addPage([400, 300]);
  return d.save();
}

interface Item {
  title: string;
  page: number;
  children: Item[];
}

/** Reads the outline of a document back from its objects. */
function readOutline(doc: PDFDocument): Item[] {
  const ctx = doc.context;
  const root = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict);
  const pageRefs = doc.getPages().map((p) => p.ref);
  const read = (firstRef: PDFRef | undefined): Item[] => {
    const out: Item[] = [];
    let ref = firstRef;
    while (ref !== undefined) {
      const dict = ctx.lookup(ref, PDFDict);
      const dest = dict.lookup(PDFName.of('Dest'), PDFArray);
      const title = (dict.lookup(PDFName.of('Title')) as PDFHexString).decodeText();
      const page = pageRefs.findIndex((r) => r === dest.get(0)) + 1;
      const first = dict.get(PDFName.of('First'));
      out.push({ title, page, children: read(first instanceof PDFRef ? first : undefined) });
      const next = dict.get(PDFName.of('Next'));
      ref = next instanceof PDFRef ? next : undefined;
    }
    return out;
  };
  const first = root.get(PDFName.of('First'));
  return read(first instanceof PDFRef ? first : undefined);
}

const options: PdfOptions = {
  title: 'Deck',
  lang: 'ru',
  author: 'Ada Lovelace',
  keywords: ['pnyx', 'talk'],
  producer: 'pnyx',
  created: Date.UTC(2026, 11, 2, 12, 0, 0),
  outline: [
    { title: 'Title', page: 1, level: 0 },
    { title: 'Part one', page: 2, level: 0 },
    { title: 'Point', page: 3, level: 1 },
    { title: 'Другая тема', page: 4, level: 1 },
    { title: 'Part two', page: 5, level: 0 },
  ],
  notes: [
    { page: 3, text: 'Say it', label: 'Speaker notes' },
    { page: 4, text: 'Скажи это', label: 'Speaker notes' },
  ],
};

describe('PDF quality: metadata, nested outline and notes', () => {
  it('writes title, author, keywords, language, producer and dates', async () => {
    const out = await createPdfLibPort().annotate(await pages(5), options);
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const doc = await PDFDocument.load(out.value, { updateMetadata: false });
    expect(doc.getTitle()).toBe('Deck');
    expect(doc.getAuthor()).toBe('Ada Lovelace');
    expect(doc.getKeywords()).toBe('pnyx talk');
    expect(doc.getProducer()).toBe('pnyx');
    expect(doc.getCreationDate()?.toISOString()).toBe('2026-12-02T12:00:00.000Z');
    expect(doc.catalog.get(PDFName.of('Lang'))?.toString()).toContain('ru');
  });
  it('nests slides below their section in the outline, with Cyrillic titles', async () => {
    const out = await createPdfLibPort().annotate(await pages(5), options);
    if (!out.ok) throw new Error('annotate failed');
    const doc = await PDFDocument.load(out.value, { updateMetadata: false });
    expect(readOutline(doc)).toEqual([
      { title: 'Title', page: 1, children: [] },
      {
        title: 'Part one',
        page: 2,
        children: [
          { title: 'Point', page: 3, children: [] },
          { title: 'Другая тема', page: 4, children: [] },
        ],
      },
      { title: 'Part two', page: 5, children: [] },
    ]);
    const outlines = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict);
    expect((outlines.get(PDFName.of('Count')) as PDFNumber).asNumber()).toBe(5);
  });
  it('puts notes on the right pages as annotations with a title', async () => {
    const out = await createPdfLibPort().annotate(await pages(5), options);
    if (!out.ok) throw new Error('annotate failed');
    const doc = await PDFDocument.load(out.value, { updateMetadata: false });
    const counts = doc.getPages().map((p) => p.node.Annots()?.size() ?? 0);
    expect(counts).toEqual([0, 0, 1, 1, 0]);
    const annot = doc.getPages()[3]?.node.Annots()?.lookup(0, PDFDict);
    expect((annot?.lookup(PDFName.of('Contents')) as PDFHexString).decodeText()).toBe('Скажи это');
    expect((annot?.lookup(PDFName.of('T')) as PDFHexString).decodeText()).toBe('Speaker notes');
  });
  it('merges step pages into one document with the right page count', async () => {
    const port = createPdfLibPort();
    const merged = await port.merge([
      await pages(1),
      await pages(1),
      await pages(1),
      await pages(1),
    ]);
    if (!merged.ok) throw new Error('merge failed');
    expect((await PDFDocument.load(merged.value)).getPageCount()).toBe(4);
  });
  it('leaves out author and keywords when there are none', async () => {
    const out = await createPdfLibPort().annotate(await pages(1), {
      ...options,
      author: undefined,
      keywords: [],
      outline: [],
      notes: [],
    });
    if (!out.ok) throw new Error('annotate failed');
    const doc = await PDFDocument.load(out.value, { updateMetadata: false });
    expect(doc.getAuthor()).toBeUndefined();
    expect(doc.getKeywords()).toBeUndefined();
    expect(doc.catalog.get(PDFName.of('Outlines'))).toBeUndefined();
  });
});

const slide = (n: number, notes: string, title = `Slide ${n}`) => ({
  number: n,
  title,
  notes,
  image: { bytes: png, format: 'png' as const },
});
const handout = (over: Partial<HandoutInput> = {}): HandoutInput => ({
  title: 'Handout',
  lang: 'en',
  author: 'Ada',
  layout: 'slides-notes',
  perPage: 3,
  paper: 'a4',
  date: '2026-12-02',
  created: Date.UTC(2026, 11, 2),
  aspect: 16 / 9,
  slides: [1, 2, 3, 4, 5].map((n) =>
    slide(
      n,
      `Notes for slide ${n}. Café, naïve, “quotes” and a long enough line to wrap over the width of the notes column.`,
    ),
  ),
  labels: { page: 'Page {n} of {total}', noNotes: 'No notes.', notes: 'Notes' },
  ...over,
});

describe('handout adapter', () => {
  it('draws a Latin handout with the standard fonts and the right page count', async () => {
    const r = await createPdfLibPort(missing('@cantoo/fontkit')).handout(handout());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.pages).toBe(2);
    const doc = await PDFDocument.load(r.value.bytes, { updateMetadata: false });
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getTitle()).toBe('Handout');
    expect(doc.getAuthor()).toBe('Ada');
    expect(doc.getPage(0).getSize().width).toBeCloseTo(595.28);
    expect(Buffer.from(r.value.bytes).toString('latin1')).toContain('/Helvetica');
  });
  it('supports the other layouts and letter paper', async () => {
    const port = createPdfLibPort(missing('@cantoo/fontkit'));
    const grid = await port.handout(handout({ layout: 'grid', perPage: 6, paper: 'letter' }));
    expect(grid.ok && grid.value.pages).toBe(1);
    const flow = await port.handout(
      handout({
        layout: 'notes-only',
        slides: handout().slides.map((s) => ({ ...s, image: undefined })),
      }),
    );
    expect(flow.ok && flow.value.pages).toBe(1);
  });
  it('draws Cyrillic with the embedded font when fontkit is there', async () => {
    const r = await createPdfLibPort().handout(
      handout({
        title: 'Привет, мир',
        lang: 'ru',
        slides: [
          slide(1, 'Это заметки докладчика. Ещё одна строка, чтобы текст перенёсся.', 'Вступление'),
        ],
      }),
    );
    expect(r.ok).toBe(true);
    if (r.ok)
      expect(
        (await PDFDocument.load(r.value.bytes, { updateMetadata: false })).getPageCount(),
      ).toBe(1);
  });
  it('asks for fontkit when the text needs it and it is missing', async () => {
    const r = await createPdfLibPort(missing('@cantoo/fontkit')).handout(
      handout({ slides: [slide(1, 'Привет')] }),
    );
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_FONTKIT');
  });
  it('asks for pdf-lib when it is missing', async () => {
    const r = await createPdfLibPort(missing('@cantoo/pdf-lib')).handout(handout());
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_PDFLIB');
  });
  it('returns an error value for an image that is not an image', async () => {
    const bad = handout({
      slides: [{ ...slide(1, 'x'), image: { bytes: new Uint8Array([1, 2]), format: 'png' } }],
    });
    const r = await createPdfLibPort(missing('@cantoo/fontkit')).handout(bad);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_EXPORT_FAILED');
  });
});
