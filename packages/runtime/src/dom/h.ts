// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

type Attrs = Record<string, string | number | boolean | null | undefined>;

/** Create an element with attributes and children. Text children are set as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Attrs = {},
  ...kids: (Node | string | null)[]
): HTMLElementTagNameMap[K] {
  const el = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids) if (kid !== null) el.append(kid);
  return el;
}

export function svg(doc: Document, tag: string, attrs: Attrs = {}): SVGElement {
  const el = doc.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs))
    if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  return el;
}

export const setVar = (el: HTMLElement, name: string, value: string | number): void => {
  el.style.setProperty(name, String(value));
};
