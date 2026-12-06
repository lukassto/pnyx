// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { problem } from '../errors';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import { describe } from './limits';
import { checkOutput } from './output-path';
import { deckArg, listProblems, pathText, problemSchema } from './shared';
import { defineTool, done, failed } from './types';

const input = z.strictObject({
  deck: deckArg,
  output: pathText(200).optional().describe(FIELD_TEXT.output),
  singleFile: z.boolean().default(true).describe(FIELD_TEXT.singleFile),
  noLint: z.boolean().default(false).describe(FIELD_TEXT.noLint),
});

const output = z.object({
  output: z.string(),
  files: z.array(z.object({ path: z.string(), bytes: z.number().int() })),
  lint: z.enum(['passed', 'unavailable', 'off']),
  warnings: z.array(problemSchema),
});

export const deckBuild = defineTool({
  name: 'deck_build',
  title: TOOL_TEXT.deck_build.title,
  description: describe(TOOL_TEXT.deck_build.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  async run({ services }, args) {
    const loaded = await services.load(args.deck);
    if (!loaded.ok) return failed(loaded.error);
    const target = checkOutput(loaded.value.dir, args.output);
    if (!target.ok) return failed(target.error);
    // A deck that still says "Your name" is not finished. noLint passes it, like any lint error.
    const placeholder = loaded.value.warnings.find((w) => w.code === 'E_LINT_PLACEHOLDER_TEXT');
    if (placeholder !== undefined && !args.noLint)
      return failed([
        problem('E_MCP_PLACEHOLDER_BUILD', {
          slide: placeholder.slide ?? 0,
          phrase: /: "(.*)"\./.exec(placeholder.message)?.[1] ?? placeholder.path,
        }),
      ]);
    const built = await services.build({
      deck: args.deck,
      output: target.output,
      singleFile: args.singleFile,
      noLint: args.noLint,
    });
    if (!built.ok) {
      // The lint gate runs after the files are written, so a refused build leaves no output behind.
      if (built.error.some((p) => p.code === 'E_CLI_LINT_FAILED'))
        await services.remove(target.output);
      return failed(built.error);
    }
    const { output, files, lint, warnings } = built.value;
    return done(
      { output, files: [...files], lint, warnings: listProblems(warnings).problems },
      `Built ${files.length} files in ${output}, lint ${lint}.`,
    );
  },
});
