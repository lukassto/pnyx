import { describe, expect, it } from 'vitest';
import { fakeBrowser, fakePdf, VALID_DECK } from '@pnyx/app/testing';
import { runCli } from '../helpers/host';

const ports = () => {
  const b = fakeBrowser();
  const pdf = fakePdf();
  return { b, pdf, deps: { browser: b.port, pdf: pdf.port } };
};

describe('export handout', () => {
  it('writes handout.pdf into the build folder with the default layout and paper', async () => {
    const p = ports();
    const r = await runCli(['export', 'handout'], { deps: p.deps });
    expect(r.code).toBe(0);
    expect(r.files.has('dist/handout.pdf')).toBe(true);
    expect(p.pdf.handouts[0]).toMatchObject({ layout: 'slides-notes', perPage: 3, paper: 'a4' });
    expect(r.out).toContain('dist/handout.pdf');
  });
  it('uses the grid default of 6 per page and honours --output, --paper and --date', async () => {
    const p = ports();
    const r = await runCli(
      [
        'export',
        'handout',
        '--layout',
        'grid',
        '--paper',
        'letter',
        '-o',
        'out/h.pdf',
        '--date',
        'today',
      ],
      { deps: p.deps },
    );
    expect(r.code).toBe(0);
    expect(r.files.has('out/h.pdf')).toBe(true);
    expect(p.pdf.handouts[0]).toMatchObject({ layout: 'grid', perPage: 6, paper: 'letter' });
  });
  it('takes an explicit --per-page', async () => {
    const p = ports();
    await runCli(['export', 'handout', '--per-page', '2'], { deps: p.deps });
    expect(p.pdf.handouts[0]?.perPage).toBe(2);
  });
  it('needs no browser for notes-only', async () => {
    const p = ports();
    const r = await runCli(['export', 'handout', '--layout', 'notes-only'], {
      deps: { pdf: p.pdf.port },
    });
    expect(r.code).toBe(0);
    expect(p.pdf.handouts[0]?.layout).toBe('notes-only');
  });
  it('rejects an unknown layout, paper and per-page value', async () => {
    const p = ports();
    for (const args of [
      ['--layout', 'poster'],
      ['--paper', 'a3'],
      ['--per-page', '5'],
    ]) {
      const r = await runCli(['export', 'handout', ...args], { deps: p.deps });
      expect(r.code).not.toBe(0);
      expect(r.err).toContain('Use one of');
    }
    expect(p.pdf.handouts).toHaveLength(0);
  });
  it('refuses -o - and a path outside the project', async () => {
    const p = ports();
    const dash = await runCli(['export', 'handout', '-o', '-'], { deps: p.deps });
    expect(dash.code).not.toBe(0);
    const out = await runCli(['export', 'handout', '-o', '../x.pdf'], { deps: p.deps });
    expect(out.code).not.toBe(0);
  });
  it('fails clearly when the deck does not exist', async () => {
    const p = ports();
    const r = await runCli(['export', 'handout', 'nope.md'], { deps: p.deps });
    expect(r.code).not.toBe(0);
  });
  it('reports the data under --json', async () => {
    const p = ports();
    const r = await runCli(['export', 'handout', '--json'], { deps: p.deps });
    const data = (JSON.parse(r.out) as { data: Record<string, unknown> }).data;
    expect(data).toMatchObject({ file: 'dist/handout.pdf', layout: 'slides-notes', pageCount: 2 });
  });
});

describe('export pptx', () => {
  it('writes deck.pptx as PNG without --quality and as JPEG with it', async () => {
    const png = ports();
    const a = await runCli(['export', 'pptx', '--json'], { deps: png.deps });
    expect(a.code).toBe(0);
    expect(a.files.has('dist/deck.pptx')).toBe(true);
    expect((JSON.parse(a.out) as { data: { format: string } }).data.format).toBe('png');
    const jpg = ports();
    const b = await runCli(['export', 'pptx', '--quality', '80', '-o', 'x.pptx', '--json'], {
      deps: jpg.deps,
    });
    expect(b.files.has('x.pptx')).toBe(true);
    expect((JSON.parse(b.out) as { data: { format: string } }).data.format).toBe('jpeg');
  });
  it('rejects a quality outside 1 to 100 and a non-integer', async () => {
    for (const q of ['0', '101', '7.5', 'high']) {
      const r = await runCli(['export', 'pptx', '--quality', q], { deps: ports().deps });
      expect(r.code).not.toBe(0);
      expect(r.err).toContain('whole number from 1 to 100');
    }
  });
  it('refuses -o - and a missing deck', async () => {
    expect((await runCli(['export', 'pptx', '-o', '-'], { deps: ports().deps })).code).not.toBe(0);
    expect((await runCli(['export', 'pptx', 'nope.md'], { deps: ports().deps })).code).not.toBe(0);
  });
});

describe('export bundle', () => {
  it('writes deck.zip with the built files and needs no browser', async () => {
    const r = await runCli(['export', 'bundle', '--json']);
    expect(r.code).toBe(0);
    expect(r.files.has('dist/deck.zip')).toBe(true);
    const data = (JSON.parse(r.out) as { data: { files: { path: string; bytes: number }[] } }).data;
    expect(data.files.map((f) => f.path)).toContain('index.html');
    expect(data.files.every((f) => f.bytes > 0)).toBe(true);
  });
  it('honours --output and refuses -o - and a path outside the project', async () => {
    const r = await runCli(['export', 'bundle', '-o', 'my.zip']);
    expect(r.files.has('my.zip')).toBe(true);
    expect((await runCli(['export', 'bundle', '-o', '-'])).code).not.toBe(0);
    expect((await runCli(['export', 'bundle', '-o', '../x.zip'])).code).not.toBe(0);
  });
  it('places the output beside an explicit deck argument', async () => {
    const r = await runCli(['export', 'bundle', 'talk/deck.md'], {
      files: { 'talk/deck.md': VALID_DECK },
    });
    expect(r.code).toBe(0);
    expect(r.files.has('talk/dist/deck.zip')).toBe(true);
    const folder = await runCli(['export', 'bundle', 'talk'], {
      files: { 'talk/deck.md': VALID_DECK },
    });
    expect(folder.files.has('talk/dist/deck.zip')).toBe(true);
  });
});
