import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { report } from '../../src/testing/lint-report';
import { createLintLoader } from '../../src/node/lint-loader';
import { createPlaywrightBrowser } from '../../src/node/browser-playwright';
import { createPdfLibPort } from '../../src/node/pdf-lib';
import { createSystem } from '../../src/node/system';

const missing = () => Promise.reject(new Error('Cannot find package'));

describe('optional packages missing', () => {
  it('names the install step for each', async () => {
    const pw = await createPlaywrightBrowser(missing).launch();
    expect(!pw.ok && pw.error[0]).toMatchObject({ code: 'E_CLI_DEP_PLAYWRIGHT' });
    expect(!pw.ok && pw.error[0]?.fix).toContain('npx playwright install chromium');
    expect(await createPlaywrightBrowser(missing).probe()).toMatchObject({ playwright: false });
    const pdf = createPdfLibPort(missing);
    expect(await pdf.available()).toBe(false);
    const merged = await pdf.merge([]);
    expect(!merged.ok && merged.error[0]?.code).toBe('E_CLI_DEP_PDFLIB');
    const lint = await createLintLoader(missing).run({
      rendered: {} as never,
      assets: {},
      trust: 'strict',
    });
    expect(!lint.ok && lint.error[0]?.code).toBe('E_CLI_DEP_LINT');
  });
  it('runs the lint package and closes its browser', async () => {
    let closed = false;
    const lint = createLintLoader(() =>
      Promise.resolve({
        createPlaywrightPort: () => ({ close: () => Promise.resolve(void (closed = true)) }),
        createNodeFs: () => ({}),
        createBrowserLint: () => ({ lintDeck: () => Promise.resolve(ok(report())) }),
      }),
    );
    expect((await lint.run({ rendered: {} as never, assets: {}, trust: 'strict' })).ok).toBe(true);
    expect(closed).toBe(true);
  });
  it('a package without the expected export counts as missing', async () => {
    const lint = await createLintLoader(() => Promise.resolve({})).run({
      rendered: {} as never,
      assets: {},
      trust: 'strict',
    });
    expect(!lint.ok).toBe(true);
  });
  it('reports a browser that fails to start', async () => {
    const pw = {
      chromium: {
        launch: () => Promise.reject(new Error("Executable doesn't exist\nmore")),
        executablePath: () => '/x',
      },
    };
    const r = await createPlaywrightBrowser(() => Promise.resolve(pw)).launch();
    expect(!r.ok && r.error[0]).toMatchObject({
      code: 'E_CLI_DEP_BROWSER',
      message: expect.stringContaining("Executable doesn't exist") as unknown,
    });
  });
  it('detects modules through the importer', async () => {
    const sys = createSystem({}, { version: 'v22.14.0', platform: 'linux' }, (n) =>
      n === 'a' ? Promise.resolve({}) : missing(),
    );
    expect(await sys.hasModule('a')).toBe(true);
    expect(await sys.hasModule('b')).toBe(false);
  });
});

describe('pdf-lib port', () => {
  it('merges, outlines and annotates a real PDF', async () => {
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const one = async () => {
      const d = await PDFDocument.create();
      d.addPage([400, 300]);
      return d.save();
    };
    const port = createPdfLibPort();
    const merged = await port.merge([await one(), await one(), await one()]);
    expect(merged.ok).toBe(true);
    if (!merged.ok) return;
    const out = await port.annotate(merged.value, {
      title: 'Deck',
      lang: 'en',
      keywords: [],
      producer: 'pnyx',
      created: 0,
      outline: [
        { title: 'One', page: 1, level: 0 },
        { title: 'Two', page: 2, level: 0 },
        { title: 'Gone', page: 9, level: 0 },
      ],
      notes: [{ page: 2, text: 'Say this', label: 'Speaker notes' }],
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const doc = await PDFDocument.load(out.value);
    const text = Buffer.from(out.value).toString('latin1');
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe('Deck');
    expect(text).toContain('/Outlines');
    expect(doc.getPages()[1]?.node.Annots()?.size()).toBe(1);
    expect(doc.getPages()[0]?.node.Annots()?.size() ?? 0).toBe(0);
  });
  it('returns an error value for broken input', async () => {
    const r = await createPdfLibPort().merge([new Uint8Array([1, 2, 3])]);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_EXPORT_FAILED');
  });
});
