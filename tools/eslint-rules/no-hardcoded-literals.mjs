// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Nothing hardcoded: hex colours, IPv4 addresses, localhost, URLs and ports live in the config, theme
// and message modules. The config exempts those modules by file pattern. "allow" lists URL prefixes
// that are identifiers rather than addresses, such as XML namespaces. Colour functions and named
// colours count too, so a stylesheet in a string cannot hold a colour outside the token files.
import { COLOUR_KINDS } from './colour-literals.mjs';

const KINDS = [
  ['hex colour', /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z-])/i],
  ...COLOUR_KINDS,
  ['IPv4 address', /(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?![\w.]*\w)/],
  ['host name', /\blocalhost\b/i],
  ['URL', /https?:\/\/\S/i],
  ['port', /[A-Za-z\])]:\d{4,5}\b|\bport \d{4,5}\b/i],
];

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      literal: 'Hardcoded {{kind}} in a string. Read it from the config, theme or message modules.',
    },
  },
  create(context) {
    const allow = context.options[0]?.allow ?? [];
    const check = (node, text) => {
      const rest = allow.reduce((t, prefix) => t.split(prefix).join(''), text);
      const kind = KINDS.find(([, re]) => re.test(rest));
      if (kind) context.report({ node, messageId: 'literal', data: { kind: kind[0] } });
    };
    return {
      Literal: (node) => typeof node.value === 'string' && check(node, node.value),
      TemplateElement: (node) => check(node, node.value.cooked ?? node.value.raw),
    };
  },
};
