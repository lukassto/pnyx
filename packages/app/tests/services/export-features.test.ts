import { describe, expect, it } from 'vitest';
import { exportBundleService } from '../../src/services/export-bundle';
import { exportHandoutService } from '../../src/services/export-handout';
import { exportPdfService } from '../../src/services/export-pdf';
import { exportPptxService } from '../../src/services/export-pptx';
import { makeDeps, noBrowser, VALID_DECK } from '../../src/testing/deps';
import { fakeBrowser, fakePdf } from '../../src/testing/fake-browser';
import { textOf, unzip } from '../helpers/unzip';

const base = { deck: 'deck.md', output: 'dist' };

const SECTIONS = `---
title: Sections
lang: en
---

::: title
id: opening
title: Opening
:::

---

::: section
id: part-one
title: Part one
:::

---

::: statement
id: point
text: A point.
:::

Notes:
Say it.
`;

describe('export pdf: levels and metadata', () => {
  it('nests slides below sections and passes author, keywords and time', async () => {
    const { port } = fakeBrowser();
    const pdf = fakePdf();
    const { deps } = makeDeps({ 'deck.md': SECTIONS }, { browser: port, pdf: pdf.port });
    const r = await exportPdfService(deps, {
      ...base,
      file: 'o.pdf',
      withSteps: false,
      notes: true,
      outline: true,
      author: 'Ada',
      keywords: ['a', 'b'],
    });
    expect(r.ok).toBe(true);
    const o = pdf.annotated[0];
    expect(o?.outline.map((e) => e.level)).toEqual([0, 0, 1]);
    expect(o).toMatchObject({
      author: 'Ada',
      keywords: ['a', 'b'],
      producer: 'pnyx',
      created: 1000,
    });
    expect(o?.notes[0]?.label).toBe('Speaker notes');
  });
});

describe('exportHandoutService', () => {
  const input = {
    ...base,
    file: 'h.pdf',
    layout: 'slides-notes' as const,
    perPage: 3,
    paper: 'a4' as const,
  };

  it('screenshots the slides as JPEG and hands the notes to the PDF port', async () => {
    const { port, log } = fakeBrowser();
    const pdf = fakePdf();
    const { deps, fs } = makeDeps(undefined, { browser: port, pdf: pdf.port });
    const r = await exportHandoutService(deps, { ...input, date: 'today', author: 'Ada' });
    expect(r.ok && r.value).toMatchObject({
      file: 'h.pdf',
      pages: 2,
      slides: 2,
      layout: 'slides-notes',
    });
    expect(log.shots).toEqual([
      { format: 'jpeg', quality: 85 },
      { format: 'jpeg', quality: 85 },
    ]);
    expect(log.urls.every((u) => u.includes('?static&hide=ui'))).toBe(true);
    const h = pdf.handouts[0];
    expect(h?.date).toBe('1970-01-01');
    expect(h?.author).toBe('Ada');
    expect(h?.slides.map((s) => s.notes)).toEqual(['Say hello.', 'Pause here.']);
    expect(h?.slides[0]?.image?.format).toBe('jpeg');
    expect(h?.aspect).toBeCloseTo(16 / 9);
    expect(h?.labels.page).toBe('Page {n} of {total}');
    expect(fs.files.has('h.pdf')).toBe(true);
    expect(log.closed).toBe(true);
  });
  it('prints a date text as given and warns about cut notes', async () => {
    const { port } = fakeBrowser();
    const pdf = fakePdf();
    const { deps } = makeDeps(undefined, { browser: port, pdf: pdf.port });
    const r = await exportHandoutService(deps, { ...input, date: 'Dec 2' });
    expect(pdf.handouts[0]?.date).toBe('Dec 2');
    expect(r.ok && r.value.warnings.map((w) => w.code)).toContain('E_CLI_HANDOUT_TRUNCATED');
  });
  it('needs no browser for notes-only', async () => {
    const pdf = fakePdf();
    const { deps } = makeDeps(undefined, { browser: noBrowser, pdf: pdf.port });
    const r = await exportHandoutService(deps, { ...input, layout: 'notes-only' });
    expect(r.ok).toBe(true);
    expect(pdf.handouts[0]?.slides.every((s) => s.image === undefined)).toBe(true);
  });
  it('explains missing pdf-lib and Playwright', async () => {
    const a = await exportHandoutService(makeDeps().deps, input);
    expect(!a.ok && a.error[0]?.code).toBe('E_CLI_DEP_PDFLIB');
    const { deps } = makeDeps(undefined, { browser: noBrowser, pdf: fakePdf().port });
    const b = await exportHandoutService(deps, input);
    expect(!b.ok && b.error[0]?.code).toBe('E_CLI_DEP_PLAYWRIGHT');
  });
});

describe('exportPptxService', () => {
  it('writes a pptx with notes and titles, PNG by default', async () => {
    const { port, log } = fakeBrowser();
    const { deps, fs } = makeDeps(undefined, { browser: port });
    const r = await exportPptxService(deps, { ...base, file: 'd.pptx', author: 'Ada' });
    expect(r.ok && r.value).toMatchObject({ slides: 2, format: 'png' });
    expect(log.shots.every((s) => s?.format === 'png')).toBe(true);
    const entries = unzip(fs.files.get('d.pptx')!);
    expect(textOf(entries, 'ppt/notesSlides/notesSlide1.xml')).toContain('Say hello.');
    expect(textOf(entries, 'ppt/slides/slide2.xml')).toContain('<p:cSld name="One point only.">');
    expect(textOf(entries, 'docProps/core.xml')).toContain('<dc:creator>Ada</dc:creator>');
  });
  it('uses JPEG with the given quality', async () => {
    const { port, log } = fakeBrowser();
    const { deps, fs } = makeDeps(undefined, { browser: port });
    const r = await exportPptxService(deps, { ...base, file: 'd.pptx', quality: 70 });
    expect(r.ok && r.value.format).toBe('jpeg');
    expect(log.shots[0]).toEqual({ format: 'jpeg', quality: 70 });
    expect(unzip(fs.files.get('d.pptx')!).map((e) => e.path)).toContain('ppt/media/image1.jpeg');
  });
  it('explains a missing Playwright', async () => {
    const r = await exportPptxService(makeDeps().deps, { ...base, file: 'd.pptx' });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_PLAYWRIGHT');
  });
});

describe('exportBundleService', () => {
  it('zips the built folder with index.html first and needs no browser', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': VALID_DECK });
    const r = await exportBundleService(deps, { ...base, file: 'share.zip' });
    expect(r.ok).toBe(true);
    const entries = unzip(fs.files.get('share.zip')!);
    expect(entries[0]?.path).toBe('index.html');
    expect(entries.map((e) => e.path)).toContain('notes.html');
    expect(textOf(entries, 'index.html')).toBe(
      textOf([{ path: 'x', data: fs.files.get('dist/index.html')!, method: 0 }], 'x'),
    );
  });
  it('stops with the problems of a broken deck', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': 'broken' });
    const r = await exportBundleService(deps, { ...base, file: 'share.zip' });
    expect(r.ok).toBe(false);
    expect(fs.files.has('share.zip')).toBe(false);
  });
});
