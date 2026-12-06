import { describe, expect, it } from 'vitest';
import { inline } from '../../src/html/inline';
import { inlineIconRef, resolveInlineIcons, withDefaultIcons } from '../../src/html/inline-icons';
import { staticHtml } from '../../src/html/safe';
import { createIconRegistry } from '../../src/icons/registry';

const registry = createIconRegistry({ 'mine:rocket': staticHtml('<svg id="mine"></svg>') });

describe('inline icon placeholders', () => {
  it('is what inline() leaves for an icon node', () => {
    expect(String(inline(':icon{rocket}'))).toBe(String(inlineIconRef(undefined, 'rocket')));
  });

  it('resolves a known icon into a span', () => {
    const out = resolveInlineIcons(String(inlineIconRef(undefined, 'check')), registry);
    expect(out.markup).toContain('class="pnx-inline-icon"');
    expect(out.markup).not.toContain('pnx-icon-ref');
    expect(out.unknown).toEqual([]);
  });

  it('prefers the pack name and falls back to the bare name', () => {
    const packed = resolveInlineIcons(String(inlineIconRef('mine', 'rocket')), registry);
    expect(packed.markup).toContain('id="mine"');
    const bare = resolveInlineIcons(String(inlineIconRef('other', 'check')), registry);
    expect(bare.unknown).toEqual([]);
  });

  it('drops unknown icons and reports each name once, in order', () => {
    const markup = [
      inlineIconRef('p', 'nope'),
      inlineIconRef(undefined, 'zip'),
      inlineIconRef('p', 'nope'),
    ].join('');
    const out = resolveInlineIcons(`a${markup}b`, registry);
    expect(out.markup).toBe('ab');
    expect(out.unknown).toEqual(['p:nope', 'zip']);
  });

  it('cannot be forged by user text', () => {
    const forged = String(inline('<pnx-icon-ref data-ref="check"></pnx-icon-ref>'));
    expect(resolveInlineIcons(forged, registry).markup).not.toContain('pnx-inline-icon');
  });

  it('withDefaultIcons uses the built-in set and ignores unknown names', () => {
    expect(withDefaultIcons(inline(':icon{check} :icon{nope}'))).toMatch(/pnx-inline-icon.*\s$/s);
  });
});
