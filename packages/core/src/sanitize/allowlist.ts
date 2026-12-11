// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** The allowlists of the HTML sanitizer. Anything not listed here is removed. */

/** HTML elements an author may use. */
export const HTML_TAGS: ReadonlySet<string> = new Set([
  'div',
  'span',
  'p',
  'br',
  'hr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'strong',
  'em',
  'b',
  'i',
  'u',
  's',
  'small',
  'sub',
  'sup',
  'mark',
  'code',
  'pre',
  'blockquote',
  'figure',
  'figcaption',
  'img',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'dl',
  'dt',
  'dd',
  'article',
  'section',
  'aside',
]);

/** SVG element names by lower-case name. The value is the case SVG needs. */
export const SVG_TAGS: Readonly<Record<string, string>> = {
  svg: 'svg',
  g: 'g',
  path: 'path',
  circle: 'circle',
  ellipse: 'ellipse',
  rect: 'rect',
  line: 'line',
  polyline: 'polyline',
  polygon: 'polygon',
  defs: 'defs',
  stop: 'stop',
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient',
  clippath: 'clipPath',
  mask: 'mask',
  text: 'text',
  tspan: 'tspan',
  marker: 'marker',
  title: 'title',
  desc: 'desc',
};

/** Elements without an end tag. */
export const VOID_TAGS: ReadonlySet<string> = new Set(['br', 'hr', 'img']);

/** Removed together with everything inside them. Other unknown tags only lose the tag itself. */
export const DROP_WITH_CONTENT: ReadonlySet<string> = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'template',
  'noscript',
  'title',
  'head',
  'meta',
  'link',
  'base',
  'math',
  'audio',
  'video',
  'canvas',
  'xmp',
  'plaintext',
  'noembed',
  'noframes',
  'header',
  'footer',
  'foreignobject',
  'animate',
  'set',
  'use',
  'image',
  'a:svg',
  'source',
  'track',
  'portal',
  'dialog',
  'slot',
]);

/** How an attribute value is checked. */
export type Kind =
  | 'class'
  | 'id'
  | 'style'
  | 'href'
  | 'src'
  | 'text'
  | 'dir'
  | 'int'
  | 'anim'
  | 'delay'
  | 'trigger'
  | 'build'
  | 'morph'
  | 'paint'
  | 'path'
  | 'num'
  | 'from'
  | 'ease';

/** Attributes allowed on every HTML element. */
export const GLOBAL_ATTRS: Readonly<Record<string, Kind>> = {
  class: 'class',
  id: 'id',
  style: 'style',
  title: 'text',
  lang: 'text',
  dir: 'dir',
  'aria-label': 'text',
  'aria-hidden': 'text',
  role: 'text',
  'data-anim': 'anim',
  'data-delay': 'delay',
  'data-duration': 'delay',
  'data-from': 'from',
  'data-ease': 'ease',
  'data-stagger': 'delay',
  'data-trigger': 'trigger',
  'data-build': 'build',
  /** With `transition: morph`, an element with the same id on the next slide flies to its place. */
  'data-morph': 'morph',
};

/** Attributes by element, besides the global ones. */
export const TAG_ATTRS: Readonly<Record<string, Readonly<Record<string, Kind>>>> = {
  a: { href: 'href' },
  img: { src: 'src', alt: 'text', width: 'int', height: 'int' },
  td: { colspan: 'int', rowspan: 'int' },
  th: { colspan: 'int', rowspan: 'int' },
  ol: { start: 'int' },
};
