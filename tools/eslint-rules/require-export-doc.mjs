// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// The public surface is a contract, so every public export says what it promises. Option "names" lists
// the exported names to check (the entry points of contracts/exports.json), "all" checks every export.
const KINDS = new Set([
  'FunctionDeclaration',
  'ClassDeclaration',
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
  'TSEnumDeclaration',
]);

/** @type {import('eslint').Rule.RuleModule} */
export default {
  meta: {
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          names: { type: 'array', items: { type: 'string' } },
          all: { type: 'boolean' },
        },
        additionalProperties: false,
      },
    ],
    messages: { missing: 'Exported "{{name}}" has no leading comment. State what it promises.' },
  },
  create(context) {
    const { names = [], all = false } = context.options[0] ?? {};
    const wanted = new Set(names);
    const check = (node, name) => {
      if (!all && !wanted.has(name)) return;
      if (context.sourceCode.getCommentsBefore(node).length === 0)
        context.report({ node, messageId: 'missing', data: { name } });
    };
    return {
      ExportNamedDeclaration(node) {
        const d = node.declaration;
        if (d && KINDS.has(d.type)) check(node, d.id.name);
        else if (d?.type === 'VariableDeclaration')
          for (const v of d.declarations) if (v.id.type === 'Identifier') check(node, v.id.name);
      },
    };
  },
};
