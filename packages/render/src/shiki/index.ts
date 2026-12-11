// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createHighlighter } from 'shiki';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import type { BundledLanguage, ThemeRegistration } from 'shiki';
import type { CodeToken, HighlightPort, TokenKind } from '../types';

/** Marker colour to token kind. The plain marker is the default colour, which is plain text. */
const PLAIN = '#ff0008';
const MARKERS: Readonly<Record<string, TokenKind | undefined>> = {
  '#ff0001': 'keyword',
  '#ff0002': 'string',
  '#ff0003': 'comment',
  '#ff0004': 'number',
  '#ff0005': 'function',
  '#ff0006': 'type',
  '#ff0007': 'punctuation',
  [PLAIN]: undefined,
  '#ff0009': 'key',
};

/**
 * Scopes per marker. TextMate picks the most specific selector, so the YAML plain scalars below
 * win over `string` and render as plain text: a manifest reads as accent keys and ink values.
 */
const SCOPES: readonly (readonly [string, string[]])[] = [
  ['#ff0001', ['keyword', 'storage', 'constant.language', 'keyword.control', 'variable.language']],
  ['#ff0002', ['string', 'string.quoted', 'markup.inline.raw', 'string.regexp']],
  ['#ff0003', ['comment', 'punctuation.definition.comment']],
  ['#ff0004', ['constant.numeric', 'constant.character', 'constant.other']],
  [
    '#ff0005',
    ['entity.name.function', 'support.function', 'meta.function-call', 'entity.name.command'],
  ],
  ['#ff0006', ['entity.name.type', 'entity.name.class', 'support.type', 'support.class']],
  ['#ff0007', ['punctuation', 'meta.brace', 'keyword.operator']],
  [PLAIN, ['string.unquoted.plain.out.yaml', 'string.unquoted.plain.in.yaml']],
  [
    '#ff0009',
    [
      'entity.name.tag',
      'entity.other.attribute-name',
      'meta.object-literal.key',
      'support.type.property-name',
      'variable.other.property.yaml',
    ],
  ],
];

/**
 * A Shiki theme whose colours are markers, not real colours. Each marker stands for one token kind,
 * so the page CSS decides the final colour from the deck theme and no runtime code is needed.
 */
export const MARKER_THEME: ThemeRegistration = {
  name: 'pnyx-markers',
  type: 'dark',
  fg: PLAIN,
  bg: '#000000',
  settings: SCOPES.map(([color, scope]) => ({ scope, settings: { foreground: color } })),
};

/** Languages loaded by default. Others render as plain text unless the caller adds them. */
export const DEFAULT_LANGUAGES: readonly BundledLanguage[] = [
  'typescript',
  'javascript',
  'json',
  'yaml',
  'bash',
  'python',
  'go',
  'rust',
  'markdown',
  'html',
  'css',
  'sql',
  'diff',
  'toml',
  'tsx',
  'dockerfile',
];

/** Short names people write in fences, to the Shiki name of a default language. */
const ALIASES: Readonly<Record<string, string>> = {
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'tsx',
  sh: 'bash',
  shell: 'bash',
  shellscript: 'bash',
  zsh: 'bash',
  console: 'bash',
  py: 'python',
  golang: 'go',
  rs: 'rust',
  md: 'markdown',
  htm: 'html',
  yml: 'yaml',
  jsonc: 'json',
  patch: 'diff',
  docker: 'dockerfile',
  containerfile: 'dockerfile',
};

/**
 * Builds the highlight port for `renderDeck` with Shiki's JavaScript regex engine, which needs no
 * WebAssembly. Call it once, then pass the returned function to every render.
 */
export async function createShikiHighlight(
  languages: readonly BundledLanguage[] = DEFAULT_LANGUAGES,
): Promise<HighlightPort> {
  const highlighter = await createHighlighter({
    themes: [MARKER_THEME],
    langs: [...languages],
    engine: createJavaScriptRegexEngine(),
  });
  const loaded = new Set<string>(highlighter.getLoadedLanguages());
  return (code, language) => {
    const lang = ALIASES[language] ?? language;
    if (!loaded.has(lang)) return undefined;
    const lines = highlighter.codeToTokensBase(code, {
      lang: lang as BundledLanguage,
      theme: MARKER_THEME,
    });
    return lines.map((line) =>
      line.map<CodeToken>((token) => {
        const kind = MARKERS[(token.color ?? PLAIN).toLowerCase()];
        return kind === undefined ? { text: token.content } : { text: token.content, kind };
      }),
    );
  };
}
