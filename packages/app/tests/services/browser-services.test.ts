import { describe, expect, it } from 'vitest';
import { exportPdfService } from '../../src/services/export-pdf';
import { shotsService } from '../../src/services/shots';
import { makeDeps, noBrowser } from '../../src/testing/deps';
import { fakeBrowser, fakePdf } from '../../src/testing/fake-browser';

const base = { deck: 'deck.md', output: 'dist' };

describe('shotsService', () => {
  it('writes one image per slide and a contact sheet, then closes the browser', async () => {
    const { port, log } = fakeBrowser();
    const { deps, fs } = makeDeps(undefined, { browser: port });
    const r = await shotsService(deps, { ...base, contactSheet: true, dir: 'shots' });
    expect(r.ok && r.value.files.map((f) => f.path)).toEqual([
      'shots/01-opening.png',
      'shots/02-point.png',
    ]);
    expect(fs.files.has('shots/contact-sheet.png')).toBe(true);
    expect(fs.files.has('shots/contact-sheet.html')).toBe(false);
    expect(log.urls[0]).toMatch(/^file:\/\/.*index\.html\?static&hide=ui#opening$/);
    expect(log.closed).toBe(true);
  });

  it('renders one slide and rejects an unknown id', async () => {
    const { port } = fakeBrowser();
    const { deps } = makeDeps(undefined, { browser: port });
    const one = await shotsService(deps, {
      ...base,
      slide: 'point',
      contactSheet: false,
      dir: 's',
    });
    expect(one.ok && one.value.files.map((f) => f.path)).toEqual(['s/02-point.png']);
    const bad = await shotsService(deps, { ...base, slide: 'nope', contactSheet: false, dir: 's' });
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_SLIDE_NOT_FOUND');
  });

  it('shows step 0 by default and the asked build step otherwise', async () => {
    const urls = async (step?: number | 'last'): Promise<string[]> => {
      const { port, log } = fakeBrowser();
      const { deps } = makeDeps(undefined, { browser: port });
      await shotsService(deps, { ...base, contactSheet: false, dir: 's', step });
      return log.urls;
    };
    expect((await urls())[0]).not.toContain('step=');
    expect((await urls('last'))[0]).toContain('&step=');
    // A step past the last one of a slide shows the last one.
    expect((await urls(7))[0]).toContain('&step=0');
  });

  it('explains a missing Playwright', async () => {
    const { deps } = makeDeps(undefined, { browser: noBrowser });
    const r = await shotsService(deps, { ...base, contactSheet: false, dir: 's' });
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_PLAYWRIGHT');
  });
});

describe('exportPdfService', () => {
  const input = { ...base, file: 'out.pdf', withSteps: false, notes: false, outline: false };

  it('prints the whole deck through the print path', async () => {
    const { port, log } = fakeBrowser();
    const { deps, fs } = makeDeps(undefined, { browser: port });
    const r = await exportPdfService(deps, input);
    expect(r.ok && r.value.pages).toBe(2);
    expect(log.pdfCalls).toEqual([{ screen: false }]);
    expect(log.urls[0]).toContain('?mode=print');
    expect(fs.files.has('out.pdf')).toBe(true);
  });

  it('needs pdf-lib for steps, outline and notes', async () => {
    const { port } = fakeBrowser();
    const { deps } = makeDeps(undefined, { browser: port });
    for (const flag of ['withSteps', 'notes', 'outline'] as const) {
      const r = await exportPdfService(deps, { ...input, [flag]: true });
      expect(!r.ok && r.error[0]?.code).toBe('E_CLI_DEP_PDFLIB');
    }
  });

  it('adds a page per step, an outline and notes annotations', async () => {
    const { port, log } = fakeBrowser();
    const pdf = fakePdf();
    const { deps } = makeDeps(undefined, { browser: port, pdf: pdf.port });
    const r = await exportPdfService(deps, {
      ...input,
      withSteps: true,
      outline: true,
      notes: true,
    });
    expect(r.ok).toBe(true);
    expect(log.pdfCalls.every((c) => c.screen)).toBe(true);
    expect(log.urls.every((u) => u.includes('static&hide=ui&step='))).toBe(true);
    expect(pdf.annotated[0]?.outline.map((o) => o.page)).toEqual([1, 2]);
    expect(pdf.annotated[0]?.notes.map((n) => n.text)).toEqual(['Say hello.', 'Pause here.']);
  });

  it('exports a range and rejects a bad one', async () => {
    const { port, log } = fakeBrowser();
    const { deps } = makeDeps(undefined, { browser: port });
    const ok = await exportPdfService(deps, { ...input, range: '2' });
    expect(ok.ok && ok.value.pages).toBe(1);
    expect(log.pdfCalls[0]?.pages).toBe('2');
    const bad = await exportPdfService(deps, { ...input, range: '9' });
    expect(!bad.ok && bad.error[0]?.code).toBe('E_CLI_RANGE_INVALID');
  });

  it('confines the output file', async () => {
    const { port } = fakeBrowser();
    const { deps } = makeDeps(undefined, { browser: port });
    const r = await exportPdfService(deps, { ...input, file: '../x.pdf' });
    expect(!r.ok && r.error[0]?.code).toBe('E_FS_OUTSIDE_ROOT');
  });
});
