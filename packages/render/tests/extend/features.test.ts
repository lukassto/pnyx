import { describe, expect, it } from 'vitest';
import { HEAD, LAYOUT_HTML, LAYOUT_YAML, dataOf, deckOf, page, render } from './fixtures';

const TITLE = '::: title\ntitle: Hello\n:::\n';
const sep = '\n---\n\n';

describe('look fields', () => {
  const deck = deckOf(
    `${HEAD('strict')}${TITLE.replace(':::\n', 'background: aurora\nclass: lead\nstyle:\n  accent: "#ff0066"\n  align: center\ntransition: zoom\n:::\n')}${sep}::: statement\ntext: Two\n_background: "#102030"\n:::\n${sep}::: statement\ntext: Three\n:::\n`,
  );
  const out = page(render(deck));

  it('puts class, tokens, transition and background on the section', () => {
    expect(out).toContain('class="pnx-slide pnx-title lead"');
    expect(out).toContain('data-transition="zoom"');
    expect(out).toContain('style="--pnx-accent:#ff0066"');
    expect(out).toContain('data-align="center"');
    expect(out).toContain('<div class="pnx-bg" data-preset="aurora"></div>');
    expect(out).toContain('.pnx-bg[data-preset="aurora"]{background:');
  });

  it('scopes directives: the next slide inherits, the spot form does not leak', () => {
    const sections = out.split('<section ').slice(1);
    expect(sections[1]).toContain('background:#102030');
    expect(sections[1]).toContain('lead');
    expect(sections[2]).toContain('data-preset="aurora"');
    expect(sections[2]).not.toContain('#102030');
  });

  it('records strict and emits no extension CSS for a plain deck', () => {
    expect(dataOf(out).trust).toEqual({
      level: 'strict',
      cssBytes: 0,
      cssRules: 0,
      layouts: 0,
      scripts: 0,
    });
  });
});

describe('animation presets and builds', () => {
  const deck = deckOf(
    `${HEAD('strict')}::: cards\ntitle: Items\nanim: slide-right\nbuild: items\ncards:\n  - title: One\n    text: a\n  - title: Two\n    text: b\n:::\n`,
  );
  const out = page(render(deck));

  it('replaces the default preset, emits its keyframes only when used, and numbers builds', () => {
    expect(out).toContain('data-anim="slide-right"');
    expect(out).toContain('@keyframes pnx-a-slide-right');
    expect(out).not.toContain('@keyframes pnx-a-marquee');
    expect(out).toContain('data-build="1"');
    expect(dataOf(out).slides[0]?.steps).toBeGreaterThan(0);
  });

  it('turns animation off with anim: none', () => {
    const none = page(
      render(deckOf(`${HEAD('strict')}::: statement\ntext: Hi\nanim: none\n:::\n`)),
    );
    expect(none).not.toMatch(/<[a-z0-9]+ [^>]*data-anim=/);
  });

  it('warns about a preset nobody defines', () => {
    const result = render(
      deckOf(`${HEAD('strict')}::: statement\ntext: Hi\nanim: spin-around\n:::\n`),
    );
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain(
      'E_RENDER_ANIM_UNKNOWN',
    );
  });
});

describe('presets defined by project css', () => {
  const body = (anim: string): string =>
    `${HEAD()}::: html\ntitle: Raw\nhtml: |\n  <p data-anim="${anim}">Hi</p>\n:::\n`;
  const codes = (anim: string, css?: string): string[] => {
    const result = render(deckOf(body(anim)), css === undefined ? {} : { project: { css } });
    return result.ok ? result.value.warnings.map((w) => w.code) : [];
  };

  it('does not warn when custom.css keyframes or a data-anim rule define the name', () => {
    const css = '@keyframes wobble{0%{transform:none}100%{transform:rotate(2deg)}}';
    expect(codes('wobble', css)).not.toContain('E_RENDER_ANIM_UNKNOWN');
    expect(codes('shake', '[data-anim="shake"]{animation:none}')).not.toContain(
      'E_RENDER_ANIM_UNKNOWN',
    );
  });

  it('still warns when nothing defines the name', () => {
    expect(codes('wobble', '.other{color:red}')).toContain('E_RENDER_ANIM_UNKNOWN');
  });
});

describe('extended html slides', () => {
  it('makes the html body the containing block of absolutely positioned content', () => {
    const out = page(render(deckOf(`${HEAD()}::: html\ntitle: Raw\nhtml: "<p>Hi</p>"\n:::\n`)));
    expect(out).toContain('class="pnx-html-body"');
    expect(out).toMatch(/\.pnx-html \.pnx-html-body\{position:relative;/);
  });

  const src = `${HEAD()}::: html\ntitle: Raw\nhtml: |\n  <div class="box" style="color:#fff;background:url(https://e.com/x)"><p onclick="x()">Hi <b>there</b></p><script>alert(1)</script></div>\n:::\n`;

  it('renders sanitized markup and warns about what was removed', () => {
    const result = render(deckOf(src));
    const out = page(result);
    expect(out).toContain('<div class="box" style="color:#fff"><p>Hi <b>there</b></p></div>');
    expect(out).not.toContain('alert(1)');
    expect(out).not.toContain('onclick');
    expect(result.ok && result.value.warnings.map((w) => w.code)).toEqual(
      expect.arrayContaining(['E_TRUST_HTML_TAG', 'E_TRUST_HTML_ATTR']),
    );
  });

  it('refuses the slide when the deck is strict, even without core validation', () => {
    const deck = { ...deckOf(src), meta: { ...deckOf(src).meta, trust: 'strict' as const } };
    const result = render(deck);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]?.code).toBe('E_TRUST_REQUIRED');
  });
});

describe('template layouts', () => {
  const deck = deckOf(
    `${HEAD()}::: custom\nlayout: hero\ndata:\n  heading: Big <b>idea</b>\n  points:\n    - "**bold** point"\n    - plain\n  cards:\n    - { t: One, d: x }\n    - { t: Two, d: y }\n:::\n`,
  );
  const project = {
    layouts: [
      {
        name: 'hero',
        html: LAYOUT_HTML,
        css: '.hero-h{color:red} html{display:none}',
        yaml: LAYOUT_YAML,
      },
    ],
    components: { chip: '<span class="chip">{{label}}</span>' },
  };

  it('renders the template with escaped fields, markdown, components and scoped CSS', () => {
    const result = render(deck, { project });
    const out = page(result);
    expect(out).toContain('data-layout="hero"');
    expect(out).toContain(
      '<h2 class="hero-h" data-anim="fade-up">Big &lt;b&gt;idea&lt;/b&gt;</h2>',
    );
    expect(out).toContain('<strong>bold</strong> point');
    expect(out).toContain('<span class="chip">One</span><span class="chip">Two</span>');
    expect(out).toContain('.pnx-slide[data-layout="hero"] .hero-h{color:red}');
    expect(out).not.toMatch(/html\{display:none/);
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain('E_TRUST_CSS_REJECTED');
  });

  it('reports data that the layout does not declare', () => {
    const bad = deckOf(`${HEAD()}::: custom\nlayout: hero\ndata:\n  nope: x\n:::\n`);
    const result = render(bad, { project });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.map((e) => e.code)).toContain('E_TEMPLATE_DATA');
  });

  it('reports an unknown layout with the available names', () => {
    const result = render(deck);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]?.code).toBe('E_TEMPLATE_UNKNOWN_LAYOUT');
  });

  it('ignores project files in a strict deck and says what level is needed', () => {
    const strict = deckOf(`${HEAD('strict')}${TITLE}`);
    const result = render(strict, { project });
    expect(
      result.ok && result.value.warnings.find((w) => w.code === 'E_TRUST_FILE_IGNORED')?.fix,
    ).toContain('extended');
  });

  it('lets a project layout override a built-in one, project over theme over built-in', () => {
    const over = (marker: string) => ({
      layouts: [
        {
          name: 'title',
          html: `<h1>${marker}{{title}}</h1>`,
          yaml: { name: 'title', fields: { title: { type: 'text' } } },
        },
      ],
    });
    const titleDeck = deckOf(`${HEAD()}${TITLE}`);
    const pack = { name: 'p', theme: undefined as never, ...over('pack:') };
    const out = page(render(titleDeck, { pack, project: over('project:') }));
    expect(out).toContain('project:Hello');
    expect(out).not.toContain('pack:');
    expect(page(render(titleDeck, { pack }))).toContain('pack:Hello');
  });
});

describe('icons', () => {
  it('has Lucide icons by name and sanitizes local icon packs', () => {
    const deck = deckOf(
      `${HEAD('strict')}::: cards\ntitle: Icons\ncards:\n  - title: Fast\n    text: ok\n    icon: rocket\n  - title: Safe\n    text: ok\n    icon: mine\n:::\n`,
    );
    const result = render(deck, {
      project: {
        icons: {
          mine: '<svg viewBox="0 0 8 8" onload="x()"><script>1</script><circle cx="4" cy="4" r="3"/></svg>',
        },
      },
    });
    const out = page(result);
    expect(out).toContain('M4.5 16.5c-1.5 1.26');
    expect(out).toContain('<circle cx="4" cy="4" r="3"/>');
    expect(out).not.toContain('onload');
  });
});

describe('custom code', () => {
  const deck = deckOf(`${HEAD('custom')}${TITLE}`);
  const scripts = { 'a.js': 'window.pnyx?.onSlideActivate?.(() => {});' };

  it('runs author scripts under a hashed CSP with a visible warning and the level recorded', () => {
    const result = render(deck, { project: { scripts } });
    const out = page(result);
    expect(out).toContain("(()=>{'use strict';");
    const csp = (/Content-Security-Policy" content="([^"]*)"/.exec(out)?.[1] ?? '').replaceAll(
      '&#39;',
      "'",
    );
    expect(/script-src ([^;]*)/.exec(csp)?.[1]?.match(/'sha256-/g)).toHaveLength(2);
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("connect-src 'none'");
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain('E_TRUST_CUSTOM_CODE');
    expect(out).toContain('"trust":{"level":"custom"');
  });

  it('never runs them at the extended level', () => {
    const ext = deckOf(`${HEAD('extended')}${TITLE}`);
    const result = render(ext, { project: { scripts } });
    expect(page(result)).not.toContain('use strict');
    expect(
      result.ok && result.value.warnings.find((w) => w.code === 'E_TRUST_FILE_IGNORED')?.fix,
    ).toContain('custom');
  });
});

describe('author css', () => {
  it('is scoped to the stage at extended and dropped at strict', () => {
    const css = '.hero{color:red}@keyframes glow{to{opacity:.5}}.a{animation:glow 1s}@import "x";';
    const ext = render(deckOf(`${HEAD()}${TITLE}`), { project: { css } });
    const out = page(ext);
    expect(out).toContain('.pnx-stage .hero{color:red}');
    expect(out).toContain('@keyframes pnx-k-deck-glow');
    expect(out).toContain('animation:pnx-k-deck-glow 1s');
    expect(out).not.toContain('@import');
    expect(page(render(deckOf(`${HEAD('strict')}${TITLE}`), { project: { css } }))).not.toContain(
      '.pnx-stage .hero',
    );
  });
});
