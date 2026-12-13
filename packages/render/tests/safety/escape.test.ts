import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Deck, Slide } from '@pnyx/core';
import { esc } from '../../src/html/safe';
import { safeJson } from '../../src/html/json';
import { notesHtml } from '../../src/output/notes-html';
import { STARTER, fileOf, mustRender } from '../fixtures/deck';

// Hostile text: tag openers, closers, quotes, protocol prefixes and event handler names.
const hostile = fc
  .array(
    fc.oneof(
      fc.constantFrom(
        '<script>alert(1)</script>',
        '</style><script>',
        '"><img src=x onerror=alert(1)>',
        "' onmouseover='x'",
        'javascript:alert(1)',
        '<svg onload=alert(1)>',
        '&lt;b&gt;',
        '`',
        '\u0000',
      ),
      fc.string({ maxLength: 12 }),
    ),
    { maxLength: 4 },
  )
  .map((parts) => parts.join(' ') || 'x');

const ALLOWED_TAGS = new Set([
  'a',
  'article',
  'b',
  'blockquote',
  'body',
  'br',
  'circle',
  'desc',
  'g',
  'line',
  'path',
  'polyline',
  'rect',
  'text',
  'code',
  'div',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'head',
  'header',
  'html',
  'i',
  'img',
  'li',
  'link',
  'main',
  'meta',
  'ol',
  'p',
  'path',
  'pre',
  'script',
  'section',
  'span',
  'strong',
  'style',
  'svg',
  'table',
  'tbody',
  'td',
  'template',
  'th',
  'thead',
  'title',
  'tr',
  'ul',
  'em',
  'button',
  'video',
]);

/** Splits a page into tags and checks every one against an allowlist, without a DOM. */
function audit(page: string): void {
  const body = page
    .replace('<!doctype html>', '')
    .replace(/<style>[\s\S]*?<\/style>/g, '<style></style>')
    .replace(/<script type="application\/json" id="pnx-data">[\s\S]*?<\/script>/, '')
    .replace(/<script>[\s\S]*?<\/script>/g, '<script></script>')
    .replace(/<script src="[^"]*"><\/script>/g, '<script></script>');
  for (const match of body.matchAll(
    /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g,
  )) {
    const [, , name = '', attrs = ''] = match;
    expect(ALLOWED_TAGS.has(name.toLowerCase()), `tag ${name}`).toBe(true);
    for (const attr of attrs.matchAll(/\s([a-zA-Z:-]+)(?:=("[^"]*"|'[^']*'))?/g)) {
      const attribute = attr[1] ?? '';
      expect(attribute.toLowerCase().startsWith('on'), `attribute ${attribute}`).toBe(false);
      if (attribute === 'href' || attribute === 'src') {
        const value = (attr[2] ?? '').slice(1, -1);
        expect(value).not.toMatch(/^\s*(?:javascript|data:text|vbscript)/i);
      }
    }
  }
  // Every `<` that is not a tag must be an escaped entity in text.
  expect(body.replace(/<\/?[a-zA-Z][^>]*>/g, '').includes('<')).toBe(false);
}

function poisoned(text: string): Deck {
  const swap = (slide: Slide): Slide => {
    const clone: unknown = JSON.parse(JSON.stringify(slide));
    const walk = (value: unknown): unknown => {
      if (typeof value === 'string') return text;
      if (Array.isArray(value)) return value.map(walk);
      if (typeof value === 'object' && value !== null)
        return Object.fromEntries(
          Object.entries(value).map(([key, item]) => [
            key,
            ['type', 'id', 'src', 'tone', 'language', 'url', 'kind', 'poster'].includes(key)
              ? item
              : walk(item),
          ]),
        );
      return value;
    };
    const next = walk(clone) as Slide;
    return { ...next, notes: text };
  };
  return { meta: { ...STARTER.meta, title: text }, slides: STARTER.slides.map(swap) };
}

describe('escaping', () => {
  it('escapes the five dangerous characters and backticks', () => {
    expect(esc(`<>&"'\``)).toBe('&lt;&gt;&amp;&quot;&#39;&#96;');
  });

  it('writes JSON that cannot close the element', () => {
    const json = safeJson({ a: '</script><!--', b: '\u2028\u2029&' });
    expect(json).not.toMatch(/[<>&\u2028\u2029]/);
    expect(JSON.parse(json)).toEqual({ a: '</script><!--', b: '\u2028\u2029&' });
  });

  it('renders hostile text in every field as inert text', () => {
    fc.assert(
      fc.property(hostile, (text) => {
        const output = mustRender(poisoned(text));
        audit(fileOf(output, 'index.html'));
        audit(fileOf(output, 'notes.html'));
        expect(fileOf(output, 'index.html').match(/<\/style/gi)?.length ?? 0).toBe(0);
        const single = mustRender(poisoned(text), 'cyan-mint', { singleFile: true });
        expect(fileOf(single, 'index.html').match(/<\/style/gi)?.length).toBe(1);
        expect(fileOf(single, 'index.html').match(/<\/script/gi)?.length).toBe(2);
        audit(fileOf(single, 'index.html'));
      }),
      { numRuns: 40 },
    );
  });

  it('turns notes into paragraphs with allowlisted inline markup only', () => {
    const html = notesHtml('One **bold** [link](javascript:x) <b>x</b>\nsecond line\n\nTwo `code`');
    expect(html).toBe(
      '<p>One <strong>bold</strong> link &lt;b&gt;x&lt;/b&gt;<br>second line</p><p>Two <code>code</code></p>',
    );
  });
});

describe('cues in notes', () => {
  it('renders cue lines as marked paragraphs with the kind from the closed set', () => {
    const html = notesHtml('Say it.\n[do] Click **here**\n[point 2] Item\n[pause 5s]\nMore.');
    expect(html).toBe(
      '<p>Say it.</p>' +
        '<p class="pnx-cue pnx-cue-do"><span class="pnx-cue-label"></span><span class="pnx-cue-text">Click <strong>here</strong></span></p>' +
        '<p class="pnx-cue pnx-cue-point"><span class="pnx-cue-label">2</span><span class="pnx-cue-text">Item</span></p>' +
        '<p class="pnx-cue pnx-cue-pause"><span class="pnx-cue-label">5s</span></p>' +
        '<p>More.</p>',
    );
  });

  it('escapes injection attempts in the text and refuses them as words or arguments', () => {
    const html = notesHtml(
      '[do] <img src=x onerror=alert(1)> [x](javascript:alert(1))\n[point "><script>] x\n[do pnx-cue-ask] y\n[<b>] z',
    );
    expect(html).not.toMatch(/<img|<script|<b>|javascript:/i);
    expect(html.match(/class="pnx-cue /g)).toHaveLength(1);
  });
});
