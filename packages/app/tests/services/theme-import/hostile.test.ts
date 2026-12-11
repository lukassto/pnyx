import { validateTheme } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { page, PNG, runImport } from './helpers';

const DARK = 'body{background:#101820;color:#f2f4f8;}';

describe('theme import ignores what it must never use', () => {
  it('does not read scripts or inline handlers, and counts them', async () => {
    const html = page(
      DARK,
      `<h1 onclick="document.body.style.background='#ff0000'" onload="x()">t</h1>
       <script>var css = "body{background:#ff0000}"; document.write('<style>body{color:#00ff00}</style>');</script>
       <script src="https://example.invalid/a.js"></script>
       <iframe src="https://example.invalid/"></iframe>`,
    );
    const { result } = await runImport({ 'p.html': html }, { file: 'p.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.theme.colors.bg).toBe('#101820');
    expect(result.value.theme.colors.ink).toBe('#f2f4f8');
    expect(result.value.report.ignored).toMatchObject({ scripts: 2, handlers: 2, frames: 1 });
  });

  it('never loads remote stylesheets, imports, fonts or pictures', async () => {
    const css = `@import url("https://example.invalid/theme.css");
      @import 'https://example.invalid/more.css';
      @font-face { font-family: Remote; src: url(https://example.invalid/f.woff2); }
      ${DARK}
      .hero { background: url(https://example.invalid/bg.png); }`;
    const html = page(css, '<img class="logo" src="https://example.invalid/logo.png">').replace(
      '<head>',
      '<head><link rel="stylesheet" href="https://example.invalid/site.css"><link rel="stylesheet" href="//example.invalid/s.css">',
    );
    const { result, fs } = await runImport({ 'p.html': html }, { file: 'p.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const { ignored } = result.value.report;
    expect(ignored.imports).toBe(2);
    expect(ignored.remote).toBeGreaterThanOrEqual(4);
    expect(result.value.theme.brand).toBeUndefined();
    expect([...fs.files.keys()].some((k) => k.includes('assets/'))).toBe(false);
    const notes = result.value.report.items.map((i) => i.note).join('\n');
    expect(notes).toContain('it is a remote address');
    expect(notes).toContain('it is not a local file');
  });

  it('keeps linked stylesheets and pictures inside the folder of the page', async () => {
    const html = page(DARK, '<img class="logo" src="../outside.png">').replace(
      '<head>',
      `<head>
      <link rel="stylesheet" href="../secret.css">
      <link rel="stylesheet" href="/etc/secret.css">
      <link rel="stylesheet" href="..%2Fsecret.css">
      <link rel="stylesheet" href="..\\secret.css">
      <link rel="stylesheet" href="file:///etc/x.css">
      <link rel="stylesheet" href="deep/../../secret.css">`,
    );
    const files = {
      'deck/p.html': html,
      'secret.css': 'body{background:#ff0000;color:#00ff00}',
      'outside.png': PNG,
    };
    const { result, fs } = await runImport(files, { file: 'deck/p.html' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.theme.colors.bg).toBe('#101820');
    expect(result.value.report.ignored.blocked + result.value.report.ignored.remote).toBe(6);
    expect(result.value.theme.brand).toBeUndefined();
    expect([...fs.files.keys()].filter((k) => k.startsWith('themes/')).length).toBe(1);
  });

  it('copies a local picture only when it is what its name says', async () => {
    const css = `${DARK} .logo { top: 0; right: 0; }`;
    const body = '<img class="logo" src="img/mark.png"><img class="hero" src="img/hero.svg">';
    const files = {
      'deck/p.html': page(css, body),
      'deck/img/mark.png': PNG,
      'deck/img/hero.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    };
    const { result, fs } = await runImport(files, { file: 'deck/p.html', name: 'pic' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.theme.brand).toEqual({
      logo: 'assets/logo.png',
      logoPosition: 'top-right',
    });
    expect(result.value.theme.layers?.[0]).toMatchObject({ image: 'assets/picture.svg' });
    expect(fs.files.get('themes/pic/assets/logo.png')).toEqual(PNG);
  });

  it('refuses pictures that are scripts in disguise, too large, missing or of another type', async () => {
    const cases: Record<string, string | Uint8Array> = {
      'i/fake.png': 'not a png at all',
      'i/evil.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><script>alert(1)</script></svg>',
      'i/linked.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><image href="https://example.invalid/a.png"/></svg>',
      'i/big.png': new Uint8Array(1_000_001)
        .fill(1)
        .map((v, i) => (i < 4 ? ([0x89, 0x50, 0x4e, 0x47][i] ?? v) : v)),
      'i/page.html': '<p>x</p>',
    };
    for (const [path, bytes] of Object.entries(cases)) {
      const ref = path.slice(2);
      const html = page(DARK, `<img class="logo" src="i/${ref}">`);
      const { result, fs } = await runImport({ 'p.html': html, [path]: bytes }, { file: 'p.html' });
      expect(result.ok, path).toBe(true);
      if (!result.ok) continue;
      expect(result.value.theme.brand, path).toBeUndefined();
      expect(
        [...fs.files.keys()].some((k) => k.includes('/assets/')),
        path,
      ).toBe(false);
    }
    const missing = await runImport(
      { 'p.html': page(DARK, '<img class="logo" src="gone.png">') },
      { file: 'p.html' },
    );
    expect(missing.result.ok && missing.result.value.theme.brand).toBeUndefined();
  });
});

describe('theme import survives broken and hostile CSS', () => {
  it('never throws on malformed stylesheets and keeps what it can read', async () => {
    const broken = [
      'body{background:#101820;color:#f2f4f8;} .a{ color: red',
      '}}}} body{background:#101820} {{{{ ;;; @media (',
      'body{background:#101820;color:#f2f4f8} /* open comment',
      'body{font-family:"unterminated; color:#fff} h1{color:#000}',
      '@media screen { @media print { @supports (x:y) { body{background:#000} } } ',
      'body{background:rgb(1,2,3,4,5,6);color:hsl(a b c);}',
      `body{background:#101820;color:#f2f4f8} ${'.x{'.repeat(5000)}`,
      '\u0000\u0001body{background:#101820;color:#f2f4f8}￿',
    ];
    for (const css of broken) {
      const { result } = await runImport({ 'p.html': page(css) }, { file: 'p.html' });
      if (result.ok) expect(validateTheme(result.value.theme).ok, css).toBe(true);
      else expect(['E_THEME_IMPORT_EMPTY'], css).toContain(result.error[0]?.code);
    }
  });

  it('stops var() cycles, long chains and exponential growth', async () => {
    const chain = Array.from({ length: 200 }, (_, i) => `--c${i}: var(--c${i + 1});`).join('');
    const grow = Array.from(
      { length: 40 },
      (_, i) => `--g${i}: var(--g${i + 1}) var(--g${i + 1});`,
    ).join('');
    const css = `:root{ --a: var(--b); --b: var(--a); ${chain} ${grow} --c200:#ff0000; --g40:#00ff00; }
      body{ background: var(--a); color: var(--c0); border-color: var(--g0); }
      .card{ background: var(--c0, #123456); } h1{ color: var(--a, #f2f4f8); }`;
    const started = Date.now();
    const { result } = await runImport({ 'p.html': page(css) }, { file: 'p.html' });
    expect(Date.now() - started).toBeLessThan(2000);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // The cycle is unresolved, the chain is deeper than the limit, so the fallbacks are used.
    expect(result.value.theme.colors.surface).toMatch(/^#123456$/);
    expect(result.value.theme.colors.bg).not.toBe('#ff0000');
  });

  it('refuses a page over the size limit and cuts off a stylesheet with too many rules', async () => {
    const huge = `<style>${'a'.repeat(2_000_001)}</style>`;
    const big = await runImport({ 'p.html': huge }, { file: 'p.html' });
    expect(!big.result.ok && big.result.error[0]?.code).toBe('E_THEME_IMPORT_TOO_LARGE');
    const rules = Array.from(
      { length: 20_000 },
      (_, i) => `.r${i}{color:#00${(i % 90) + 10}ff}`,
    ).join('');
    const started = Date.now();
    const many = await runImport({ 'p.html': page(DARK + rules) }, { file: 'p.html' });
    expect(Date.now() - started).toBeLessThan(3000);
    expect(many.result.ok).toBe(true);
    if (!many.result.ok) return;
    expect(many.result.value.report.items.map((i) => i.note).join()).toContain(
      'more than 5000 rules',
    );
  });

  it('survives deep nesting and long runs of one character', async () => {
    const nest = '@media screen{'.repeat(5000) + 'body{background:#101820}' + '}'.repeat(5000);
    const a = await runImport({ 'p.html': page(DARK + nest) }, { file: 'p.html' });
    expect(a.result.ok).toBe(true);
    const tags = `${'<div '.repeat(20_000)}x`;
    const b = await runImport({ 'p.html': `<style>${DARK}</style>${tags}` }, { file: 'p.html' });
    expect(b.result.ok).toBe(true);
    const attrs = `<img ${'a=1 '.repeat(50_000)} src="x.png">`;
    const c = await runImport({ 'p.html': `<style>${DARK}</style>${attrs}` }, { file: 'p.html' });
    expect(c.result.ok).toBe(true);
  });

  it('puts only validated values into the theme and the generated pictures', async () => {
    const css = `body{
        background: linear-gradient(90deg, #101820, red;}</style><script>alert(1)</script>, #000);
        color: #f2f4f8; font-family: "x</style><script>alert(1)</script>", Evil;
      }
      .card{ border-radius: 9999999px; background: url("javascript:alert(1)") #17212b; }
      .a{ background: radial-gradient(circle at 10% 10%, #f2f4f8, 'x"/><script>a</script>', #101820); }`;
    // In a linked file, so that a closing style tag in a value is only text.
    const html = '<link rel="stylesheet" href="a.css"><p>x</p>';
    const { result, fs } = await runImport(
      { 'p.html': html, 'a.css': css },
      { file: 'p.html', name: 'x' },
    );
    expect(result.ok ? '' : JSON.stringify(result.error)).toBe('');
    if (!result.ok) return;
    expect(validateTheme(result.value.theme).ok).toBe(true);
    for (const [path, bytes] of fs.files) {
      if (!path.startsWith('themes/')) continue;
      const text = new TextDecoder().decode(bytes);
      expect(text, path).not.toMatch(/script|javascript|alert|<\/style/i);
      if (path.endsWith('.svg'))
        expect(text, path).toMatch(
          /^<svg[^<>]*><defs>(?:<[^<>]*>)+<\/defs><rect[^<>]*\/><\/svg>\n$/,
        );
    }
  });
});
