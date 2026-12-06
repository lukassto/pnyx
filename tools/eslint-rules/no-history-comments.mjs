// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Comments describe what the code does now. Words that tell a story of the past, or that
// say it is unfinished, belong in the commit message. A real use is exempted with "history-ok" in the comment.
const HISTORY = new RegExp(
  [
    'previously',
    'formerly',
    'no longer',
    'legacy',
    'temporar(?:y (?:fix|workaround|hack|solution|measure|shim|code)|ily)',
    'for now',
    'for the time being',
    'at the moment',
    'used to (?:be|have|work|return)',
    '(?<!what )was (?:changed|renamed|moved|removed|replaced|added|introduced)',
    'round (?:one|two|three|\\d)',
    'not (?:set up|implemented|built|supported|available) yet',
    'does not exist yet',
    'newly added',
    'new:',
  ].join('|'),
  'i',
);
const EXEMPT = 'history-ok';

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      history:
        'Comment tells history or status ("{{word}}"). Describe what the code does now, or add "history-ok" for a real use.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Shebang' || comment.value.includes(EXEMPT)) continue;
          const found = HISTORY.exec(comment.value);
          if (found)
            context.report({ loc: comment.loc, messageId: 'history', data: { word: found[0] } });
        }
      },
    };
  },
};
