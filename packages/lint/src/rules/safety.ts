// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Finding, Rule } from '../types';
import { finding, perSlide } from './finding';

const CODE_SMELLS: readonly (readonly [string, RegExp])[] = [
  ['eval()', /\beval\s*\(/],
  ['Function()', /\bnew\s+Function\b|\bFunction\s*\(/],
  ['a script element', /<script\b/i],
  ['an event handler attribute', /\son[a-z]+\s*=/i],
  ['a javascript: URL', /javascript\s*:/i],
  ['a network call', /\b(fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|import\s*\()/],
  ['a network address', /https?:\/\/|(^|[\s"'(=])\/\/[a-z0-9.-]+\.[a-z]{2,}/i],
];

const LOADERS: readonly RegExp[] = [
  /\b(?:src|srcset|poster|action|formaction)\s*=\s*["']?\s*(?:https?:)?\/\/[^"'\s>]+/gi,
  /<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\/[^"'\s>]+/gi,
  /url\(\s*["']?(?:https?:)?\/\/[^)"']+/gi,
  /@import\s+["']?(?:https?:)?\/\/[^"';\s]+/gi,
];

export const externalUrl: Rule = {
  id: 'external-url',
  code: 'E_LINT_EXTERNAL_URL',
  severity: 'error',
  tags: ['deterministic'],
  summary: 'An output file loads something from the network.',
  rationale:
    'A deck works offline and sends nothing. Links to pages are fine, files that are loaded are not.',
  fix: 'Use files from the deck folder only.',
  check: (m) =>
    m.files.flatMap((file): Finding[] =>
      LOADERS.flatMap((pattern) =>
        [...file.text.matchAll(pattern)].map((hit) =>
          finding(undefined, (/(?:https?:)?\/\/[^"'\s>)]+/.exec(hit[0]) ?? hit)[0], {
            file: file.path,
          }),
        ),
      ),
    ),
};

export const cspMissing: Rule = {
  id: 'csp-missing',
  code: 'E_LINT_CSP_MISSING',
  severity: 'error',
  tags: ['deterministic'],
  summary: 'A page has no Content-Security-Policy.',
  rationale: 'The policy is what keeps a deck from loading or running anything unexpected.',
  fix: 'Render the deck with pnyx again.',
  check: (m) =>
    m.files
      .filter(
        (f) =>
          f.path.endsWith('.html') &&
          !/http-equiv\s*=\s*["']?Content-Security-Policy/i.test(f.text),
      )
      .map((f) => finding(undefined, f.path, { file: f.path })),
};

export const reservedName: Rule = {
  id: 'reserved-name',
  code: 'E_LINT_RESERVED_NAME',
  severity: 'error',
  tags: ['browser', 'deterministic'],
  summary: 'Custom content uses ids or classes that belong to pnyx.',
  rationale:
    'Names that start with pnx- and ids that start with s- are used by the runtime. A clash breaks navigation or styling.',
  fix: 'Rename it. Names that start with pnx- belong to pnyx.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.custom.flatMap((part) =>
        [
          ...part.ids.filter((id) => id.startsWith('pnx-') || id.startsWith('s-')),
          ...part.classes.filter((cls) => cls.startsWith('pnx-')),
        ].map((name) => finding(slide, name)),
      ),
    ),
};

export const customCode: Rule = {
  id: 'custom-code',
  code: 'E_LINT_CUSTOM_CODE',
  severity: 'error',
  tags: ['browser', 'deterministic'],
  summary: 'Custom content contains code or network references.',
  rationale:
    'Custom content is the one place where a deck author writes HTML. It may not run code or load anything. In a strict deck it may not exist.',
  fix: 'Remove it. Custom content may not run or load code.',
  check: (m) =>
    perSlide(m, (slide) =>
      slide.custom.flatMap((part): Finding[] =>
        m.options.trust === 'strict'
          ? [finding(slide, part.sel, { measured: 'strict deck' })]
          : CODE_SMELLS.filter(([, re]) => re.test(part.html)).map(([name]) =>
              finding(slide, name),
            ),
      ),
    ),
};
