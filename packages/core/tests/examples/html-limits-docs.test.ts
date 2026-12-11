import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { sanitizeHtml } from '../../src/sanitize/html';

const how = (name: string): string =>
  readFileSync(new URL(`../../../../docs/how-to/${name}`, import.meta.url), 'utf8');
const trust = how('trust-levels.md');
const layout = how('write-a-layout.md');

describe('the documented limits of html slides match the sanitizer', () => {
  it('names the limits with the numbers of the config', () => {
    const S = DEFAULTS.sanitize;
    expect(trust).toContain(`${DEFAULTS.extend.maxHtml} characters in the \`html\` field`);
    expect(trust).toContain(`${S.maxInput} characters, or nesting deeper than ${S.maxDepth}`);
    expect(trust).toContain(`more than ${S.maxAttrValue * 10} characters`);
    expect(trust).toContain(`cut at ${S.maxAttrValue} characters`);
    expect(trust).toContain(`More than ${S.maxStyleDeclarations} declarations`);
  });

  it('removes what the known limits table says it removes', () => {
    for (const tag of ['kbd', 'tfoot', 'caption', 'details', 'summary', 'abbr'])
      expect(sanitizeHtml(`<${tag}>x</${tag}>`).html, tag).toBe('x');
    expect(sanitizeHtml('<svg><animate attributeName="x"/><use href="#a"/></svg>').html).toBe(
      '<svg></svg>',
    );
    const svg = sanitizeHtml('<svg><text vector-effect="x" letter-spacing="2" font-family="a">t</text></svg>');
    expect(svg.html).toBe('<svg><text>t</text></svg>');
    expect(sanitizeHtml('<p style="letter-spacing:2px;font-family:serif">t</p>').problems).toEqual([]);
    expect(sanitizeHtml('<p data-item="1">t</p>').html).toBe('<p>t</p>');
  });

  it('documents the layout limits of the schema', () => {
    const X = DEFAULTS.extend;
    const text = layout.toLowerCase();
    expect(text).toContain(`at most ${X.maxCustomItems} items`);
    expect(text).toContain(`1 to ${X.maxCustomText} characters`);
    expect(text).toContain(`at most ${X.maxCustomKeys} fields`);
    expect(text).toContain(`at most ${DEFAULTS.text.note} characters`);
    expect(text).toContain(`at most ${DEFAULTS.text.label} characters`);
    expect(text).toContain('at most 8');
  });
});
