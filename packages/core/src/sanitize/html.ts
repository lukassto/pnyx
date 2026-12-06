// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { hasHiddenChars } from '../text/chars';
import { DROP_WITH_CONTENT, HTML_TAGS, SVG_TAGS, VOID_TAGS } from './allowlist';
import { cleanAttributes } from './attrs';
import { endTagName, indexAfter, readTag, skipElement } from './tag-reader';
import type { OpenTag } from './tag-reader';
import type { SanitizeProblem, SanitizeResult } from './types';

const S = DEFAULTS.sanitize;
const ENTITY = /^&(?:amp|lt|gt|quot|apos|nbsp|#\d{1,6}|#x[0-9a-fA-F]{1,5});/;

/** Text between tags: `<` and `>` become entities, a bare `&` too, known entities stay. */
function escapeText(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const char = text.charAt(i);
    if (char === '&') out += ENTITY.test(text.slice(i, i + 12)) ? '&' : '&amp;';
    else if (char === '<') out += '&lt;';
    else if (char === '>') out += '&gt;';
    else out += hasHiddenChars(char) ? '' : char;
  }
  return out;
}

interface Frame {
  readonly name: string;
  /** Lower-case name, as the end tag spells it. */
  readonly key: string;
  readonly svg: boolean;
}

interface State {
  readonly src: string;
  readonly maxDepth: number;
  readonly stack: Frame[];
  readonly problems: SanitizeProblem[];
  out: string;
}

const tagProblem = (tag: string): SanitizeProblem => ({
  code: 'E_TRUST_HTML_TAG',
  params: { tag },
});

function closeFrom(state: State, at: number): void {
  while (at >= 0 && state.stack.length > at) state.out += `</${state.stack.pop()?.name ?? ''}>`;
}

/** Handles `</name>`: closes the matching open element and everything inside it. */
function endTag(state: State, lt: number): number {
  const at = state.stack.map((f) => f.key).lastIndexOf(endTagName(state.src, lt));
  closeFrom(state, at);
  return indexAfter(state.src, '>', lt);
}

type TagVerdict =
  | { readonly kind: 'skip-element' }
  | { readonly kind: 'skip-tag' }
  | { readonly kind: 'keep'; readonly name: string; readonly svg: boolean };

/** Decides what happens to a start tag, recording the problem when it is refused. */
function judgeTag(state: State, tag: OpenTag): TagVerdict {
  const { stack, problems } = state;
  const inSvg = stack.some((f) => f.svg);
  if (DROP_WITH_CONTENT.has(tag.name) && !(inSvg && SVG_TAGS[tag.name] !== undefined)) {
    problems.push(tagProblem(tag.name));
    return { kind: tag.selfClosing ? 'skip-tag' : 'skip-element' };
  }
  const svgName = SVG_TAGS[tag.name];
  const svg = svgName !== undefined && (inSvg || tag.name === 'svg');
  if (!svg && (inSvg || !HTML_TAGS.has(tag.name))) {
    problems.push(tagProblem(tag.name));
    return { kind: 'skip-tag' };
  }
  if (stack.length >= state.maxDepth) {
    problems.push({
      code: 'E_TRUST_HTML_LIMIT',
      params: { detail: `nesting deeper than ${state.maxDepth}` },
    });
    return { kind: 'skip-tag' };
  }
  return { kind: 'keep', name: svg ? svgName : tag.name, svg };
}

/** Handles a start tag. Returns the next index, or -1 when the tag never ends. */
function startTag(state: State, lt: number): number {
  const tag = readTag(state.src, lt);
  if (tag.end < 0) return -1;
  const verdict = judgeTag(state, tag);
  if (verdict.kind === 'skip-tag') return tag.end;
  if (verdict.kind === 'skip-element') return skipElement(state.src, tag.end, tag.name);
  const { name, svg } = verdict;
  const attrs = cleanAttributes(name, svg, tag.attrs);
  state.problems.push(...attrs.problems);
  const closesItself = svg && tag.selfClosing;
  state.out += `<${name}${attrs.text}${closesItself ? '/' : ''}>`;
  const isVoid = !svg && VOID_TAGS.has(name);
  if (!isVoid && !closesItself) state.stack.push({ name, key: tag.name, svg });
  return tag.end;
}

/** Handles a `<` that starts a comment, a declaration, a tag or plain text. -1 stops the scan. */
function markup(state: State, lt: number): number {
  const { src } = state;
  const next = src.charAt(lt + 1);
  if (src.startsWith('<!--', lt)) return indexAfter(src, '-->', lt + 4);
  if (next === '!' || next === '?') return indexAfter(src, '>', lt);
  if (next === '/' && /[A-Za-z]/.test(src.charAt(lt + 2))) return endTag(state, lt);
  if (/[A-Za-z]/.test(next)) return startTag(state, lt);
  state.out += '&lt;';
  return lt + 1;
}

/**
 * Rewrites untrusted HTML into markup that contains only allowlisted tags and attributes. It is
 * a tokenizer and a stack, not a parser: whatever it does not recognise is removed, and it only
 * ever writes tags it builds itself, so the output has no script, no event handler and no URL
 * scheme other than https, mailto, relative paths and raster data images.
 */
export function sanitizeHtml(
  input: string,
  maxInput: number = S.maxInput,
  maxDepth: number = S.maxDepth,
): SanitizeResult {
  const problems: SanitizeProblem[] = [];
  const src = input.length > maxInput ? input.slice(0, maxInput) : input;
  if (src.length < input.length)
    problems.push({
      code: 'E_TRUST_HTML_LIMIT',
      params: { detail: `input over ${maxInput} characters` },
    });
  const state: State = { src, maxDepth, stack: [], problems, out: '' };
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    state.out += escapeText(src.slice(i, lt < 0 ? src.length : lt));
    if (lt < 0) break;
    i = markup(state, lt);
    if (i < 0) break;
  }
  closeFrom(state, 0);
  return { html: state.out, problems };
}
