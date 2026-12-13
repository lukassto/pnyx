// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { cspHash } from '../csp/sha256';
import { buildCsp } from '../csp/policy';
import { esc } from '../html/safe';
import type { Html } from '../html/safe';
import { safeJson } from '../html/json';
import { brandHead } from './brand-head';
import type { BrandColors } from './brand-head';
import type { PageData } from './data';

interface Script {
  /** Inline source, or undefined when the script is a file. */
  readonly code?: string;
  readonly src?: string;
}

export interface PageInput {
  readonly lang: string;
  readonly title: string;
  readonly theme: string;
  /** Content of `<meta name="generator">`, such as `pnyx 0.1.0`. */
  readonly generator: string;
  readonly aspect: string;
  /** `data-stage-density` of a fill stage, left out for the default. */
  readonly density?: string | undefined;
  readonly scheme: 'primary' | 'alt';
  readonly print: boolean;
  readonly liveReload: boolean;
  readonly css: { readonly href: string } | { readonly inline: string };
  /** A page-only stylesheet, inlined after the shared CSS. The speaker page carries its interface here. */
  readonly pageCss?: string;
  readonly data: PageData;
  readonly body: Html;
  readonly script: Script;
  /** Author scripts of the trust level `custom`. Each one runs after the deck runtime, hashed in the CSP. */
  readonly extraScripts?: readonly string[];
  readonly media?: boolean;
  /** Origins the page may frame. Empty: no frame-src, and the page sends no referrer meta. */
  readonly frameSrc?: readonly string[];
  /** Colours for the favicon and the theme colour of the browser frame. Absent: neither is written. */
  readonly brand?: BrandColors;
}

/** The policy that sends the origin to another site, and nothing more. */
const REFERRER_POLICY = 'strict-origin-when-cross-origin';

/** Keeps `</script` out of inline code. `<\/script` means the same inside JS strings and regexes. */
const guardScript = (code: string): string => code.replace(/<\/(script)/gi, '<\\/$1');

/** Author code runs in its own strict-mode scope, so it cannot leak names into the runtime. */
const wrapModule = (code: string): string => `(()=>{'use strict';\n${code}\n})();`;

/**
 * YouTube refuses a player that gets no referrer (error 153), so a page that frames something
 * says it sends the origin. Pages without a frame keep the browser default.
 */
const referrerMeta = (frames: readonly string[]): string[] =>
  frames.length === 0 ? [] : [`<meta name="referrer" content="${REFERRER_POLICY}">`];

/** A complete static page: CSP, theme and chrome CSS, data, markup and one script. */
export function buildPage(input: PageInput): { html: string; script: string | undefined } {
  const inlineCode = input.script.code === undefined ? undefined : guardScript(input.script.code);
  const extra = (input.extraScripts ?? []).map((code) => guardScript(wrapModule(code)));
  const hashes = [
    ...(inlineCode === undefined ? [] : [cspHash(inlineCode)]),
    ...extra.map(cspHash),
  ];
  const csp = buildCsp({
    scriptHashes: hashes,
    external: input.script.src !== undefined || 'href' in input.css,
    liveReload: input.liveReload,
    media: input.media === true,
    frameSrc: input.frameSrc ?? [],
  });
  const inline = (code: string): string =>
    `<style>${code.replace(/<\/(style)/gi, '<\\/$1')}</style>`;
  const css =
    'href' in input.css
      ? `<link rel="stylesheet" href="${esc(input.css.href)}">`
      : inline(input.css.inline);
  const pageCss = input.pageCss === undefined ? [] : [inline(input.pageCss)];
  const script =
    inlineCode === undefined
      ? `<script src="${esc(input.script.src ?? '')}"></script>`
      : `<script>${inlineCode}</script>`;
  const classes = input.print ? ' class="pnx-print pnx-static"' : '';
  const density =
    input.density === undefined || input.density === 'comfortable'
      ? ''
      : ` data-stage-density="${esc(input.density)}"`;
  const html = [
    '<!doctype html>',
    `<html lang="${esc(input.lang)}" data-theme="${esc(input.theme)}" data-aspect="${esc(input.aspect)}"${density} data-scheme="${input.scheme}"${classes}>`,
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${esc(csp)}">`,
    ...referrerMeta(input.frameSrc ?? []),
    `<meta name="generator" content="${esc(input.generator)}">`,
    `<title>${esc(input.title)}</title>`,
    ...brandHead(input.brand),
    css,
    ...pageCss,
    '</head>',
    '<body>',
    input.body,
    `<script type="application/json" id="pnx-data">${safeJson(input.data)}</script>`,
    script,
    ...extra.map((code) => `<script>${code}</script>`),
    '</body>',
    '</html>',
    '',
  ].join('\n');
  return { html, script: inlineCode };
}
