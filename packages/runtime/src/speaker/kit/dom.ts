// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ICONS, MARK, type IconName } from './icon-data';

const NS = 'http://www.w3.org/2000/svg';

/** Attribute values of `el`. `false`, null and undefined leave the attribute out, `true` sets it empty. */
export type Attrs = Record<
  string,
  string | number | boolean | null | undefined | ((e: never) => void)
>;

/** A child of `el`: a node, text, or nothing. Arrays are flattened. */
export type Kid = Node | string | null | undefined | false | readonly Kid[];

function append(parent: Element, kids: readonly Kid[]): void {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) append(parent, k as readonly Kid[]);
    else parent.append(k as Node | string);
  }
}

/** Create an element. Keys starting with `on` add listeners; text children are text, never HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  attrs: Attrs = {},
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const e = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on') && typeof v === 'function') {
      e.addEventListener(k.slice(2), v as EventListener);
      continue;
    }
    if (typeof v !== 'string' && typeof v !== 'number' && v !== true) continue;
    e.setAttribute(k, v === true ? '' : String(v));
  }
  append(e, kids);
  return e;
}

function part(doc: Document, spec: string): SVGElement {
  let s = spec;
  let width: string | null = null;
  const heavy = /^w([\d.]+):/.exec(s);
  if (heavy?.[1]) {
    width = heavy[1];
    s = s.slice(heavy[0].length);
  }
  if (s.startsWith('M')) {
    const p = doc.createElementNS(NS, 'path');
    p.setAttribute('d', s);
    if (width) p.setAttribute('stroke-width', width);
    return p;
  }
  const [kind, ...rest] = s.split(' ');
  const fill = rest.at(-1) === 'f';
  const n = rest.filter((x) => x !== 'f');
  const node = doc.createElementNS(NS, kind === 'c' ? 'circle' : 'rect');
  const keys = kind === 'c' ? ['cx', 'cy', 'r'] : ['x', 'y', 'width', 'height', 'rx'];
  keys.forEach((key, i) => node.setAttribute(key, n[i] ?? '0'));
  if (fill) node.setAttribute('fill', 'currentColor');
  return node;
}

/** An inline icon, styled by `.pnx-ui-i`. */
export function icon(doc: Document, name: IconName, cls = ''): SVGSVGElement {
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('class', `pnx-ui-i${cls ? ` ${cls}` : ''}`);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  for (const spec of ICONS[name].split('|')) svg.append(part(doc, spec));
  return svg;
}

/** The pnyx mark as a filled inline SVG. */
export function mark(doc: Document, cls = ''): SVGSVGElement {
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', MARK.viewBox);
  if (cls) svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  const p = doc.createElementNS(NS, 'path');
  p.setAttribute('fill', 'currentColor');
  p.setAttribute('fill-rule', 'evenodd');
  p.setAttribute('d', MARK.d);
  svg.append(p);
  return svg;
}

/** All matches of a selector under a root, as an array. */
export const all = <T extends Element = HTMLElement>(root: ParentNode, sel: string): T[] => [
  ...root.querySelectorAll<T>(sel),
];

/** Clamp a number into a range. */
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Tooltip attributes for `el`: the text, an optional shortcut and a second line. */
export function tipAttrs(tip: string, kbd?: string, sub?: string): Attrs {
  return { 'data-tip': tip, 'data-kbd': kbd ?? null, 'data-sub': sub ?? null };
}

/** An icon button with a tooltip. */
export function ibtn(
  doc: Document,
  name: IconName,
  tip: string,
  onclick: (e: MouseEvent) => void,
  extra: Attrs = {},
): HTMLButtonElement {
  const cls = typeof extra.class === 'string' ? ` ${extra.class}` : '';
  return el(
    doc,
    'button',
    { type: 'button', 'data-tip': tip, ...extra, class: `pnx-ui-ibtn${cls}`, onclick },
    icon(doc, name),
  );
}

/** A text button. `kind` adds `pri`, `ghost`, `sm`, `danger` modifiers. */
export function btn(
  doc: Document,
  kind: string,
  kids: Kid,
  onclick: (e: MouseEvent) => void,
  extra: Attrs = {},
): HTMLButtonElement {
  return el(
    doc,
    'button',
    { type: 'button', ...extra, class: `pnx-ui-btn${kind ? ` ${kind}` : ''}`, onclick },
    kids,
  );
}

/** A `<kbd>` per space separated key. */
export const kbds = (doc: Document, keys: string): HTMLElement[] =>
  keys.split(' ').map((k) => el(doc, 'kbd', {}, k));
