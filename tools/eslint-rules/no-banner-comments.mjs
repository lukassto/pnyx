// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Section dividers ("// ----", "// === name ===") are noise. A file that needs them needs smaller files.
const RULE_LINE = /^(?:\s*([-=*#~_+])\1{3,}|.*([-=*#~_+])\2{5,}\s*$|\s*-{2,}\s.+\s-{2,}\s*$)/;
// JSDoc stars and the comment's own first star are not part of the text.
const lines = (comment) =>
  comment.value
    .split('\n')
    .map((line) => line.replace(comment.type === 'Block' ? /^\s*\*(?!\*\*)/ : /^/, ''));

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { banner: 'Divider banner comment. Split the file or use a plain heading line.' },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type !== 'Shebang' && lines(comment).some((line) => RULE_LINE.test(line)))
            context.report({ loc: comment.loc, messageId: 'banner' });
        }
      },
    };
  },
};
