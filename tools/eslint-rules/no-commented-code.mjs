// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Commented-out code rots. Version control keeps old code. The check is conservative: consecutive line
// comments must parse as TypeScript statements and carry a code token (; { } => = or a call).
import ts from 'typescript';

const CODE_TOKEN = /[;{}]|=>|[^=!<>]=[^=]|\w\(/;
const DIRECTIVE =
  /^\s*(?:eslint|@ts-|prettier-|istanbul|c8 |v8 |vitest|SPDX|\/\s*<|#region|#endregion)/;
const TRIVIAL = new Set([
  ts.SyntaxKind.Identifier,
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NumericLiteral,
]);

function looksLikeCode(text) {
  if (!CODE_TOKEN.test(text) || DIRECTIVE.test(text)) return false;
  const file = ts.createSourceFile('c.ts', text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
  if (file.parseDiagnostics.length > 0 || file.statements.length === 0) return false;
  return file.statements.some(
    (s) => !(ts.isExpressionStatement(s) && TRIVIAL.has(s.expression.kind)),
  );
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      code: 'This comment looks like commented-out code. Delete it, git keeps the history.',
    },
  },
  create(context) {
    const check = (text, loc) => looksLikeCode(text) && context.report({ loc, messageId: 'code' });
    return {
      Program() {
        let run = [];
        const flush = () => {
          const loc = run.length > 0 && { start: run[0].loc.start, end: run.at(-1).loc.end };
          if (loc) check(run.map((c) => c.value).join('\n'), loc);
          run = [];
        };
        for (const comment of context.sourceCode.getAllComments()) {
          const last = run.at(-1);
          if (comment.type !== 'Line' || (last && comment.loc.start.line !== last.loc.end.line + 1))
            flush();
          if (comment.type === 'Line') run.push(comment);
          else if (comment.type === 'Block' && !comment.value.startsWith('*'))
            check(comment.value, comment.loc);
        }
        flush();
      },
    };
  },
};
