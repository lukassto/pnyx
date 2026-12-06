// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const ALLOWED = new Set([
  'P',
  'STRONG',
  'EM',
  'CODE',
  'A',
  'BR',
  'UL',
  'OL',
  'LI',
  'B',
  'I',
  'H3',
  'H4',
  'BLOCKQUOTE',
  'SPAN',
]);
const SAFE_HREF = /^(https:|mailto:|[^:]*$)/i;

/**
 * Defence in depth for notes HTML. The renderer already escapes everything, this keeps only an
 * allowlist of elements and the href and class attributes, so a bug upstream cannot run script.
 */
export function setSafeHtml(doc: Document, target: HTMLElement, html: string): void {
  const tpl = doc.createElement('template');
  tpl.innerHTML = html;
  const walk = (node: Element): void => {
    for (const child of Array.from(node.children)) {
      if (!ALLOWED.has(child.tagName)) {
        child.replaceWith(doc.createTextNode(child.textContent ?? ''));
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const keep =
          attr.name === 'class' ||
          (attr.name === 'href' && child.tagName === 'A' && SAFE_HREF.test(attr.value));
        if (!keep) child.removeAttribute(attr.name);
      }
      if (child.tagName === 'A') child.setAttribute('rel', 'noopener noreferrer');
      walk(child);
    }
  };
  walk(tpl.content as unknown as Element);
  target.replaceChildren(tpl.content);
}
