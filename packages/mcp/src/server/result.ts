// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MCP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import type { Problem } from '../errors';
import { fill } from '@pnyx/app';
import { MCP_MESSAGES } from '../messages/errors';
import type { AnyTool, ToolContext } from '../tools/index';
import type { Outcome } from '../tools/index';

type ContentBlock =
  { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };

export interface ToolResult {
  [key: string]: unknown;
  content: ContentBlock[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

const MAX_LISTED = 20;

/** One problem as text an agent can act on: `[CODE] message`, where it is and the fix. */
export function formatProblem(p: Problem): string {
  const where = [p.slide === undefined ? '' : `slide ${p.slide}`, p.path].filter((x) => x !== '');
  return [
    `[${p.code}] ${p.message}`,
    where.length > 0 ? `  at ${where.join(', ')}` : '',
    p.fix === undefined ? '' : `  fix: ${p.fix}`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

/**
 * Replaces absolute folders of the machine by what a path means to the agent: the workspace root
 * by nothing, so a file reads `talk/deck.md`, and the home folder by `~`. The agent never needs
 * the layout of the disk, and a log of the conversation should not carry it.
 */
function hidePaths(text: string, folders: readonly string[] = []): string {
  const sorted = [...folders].filter((f) => f.length > 1).sort((a, b) => b.length - a.length);
  return sorted.reduce(
    (out, folder, index) =>
      out
        .split(`${folder}/`)
        .join(index === 0 ? '' : '~/')
        .split(folder)
        .join(index === 0 ? '.' : '~'),
    text,
  );
}

function errorResult(problems: readonly Problem[], hide: readonly string[]): ToolResult {
  const lines = problems.slice(0, MAX_LISTED).map((p) => hidePaths(formatProblem(p), hide));
  if (problems.length > MAX_LISTED) lines.push(`and ${problems.length - MAX_LISTED} more`);
  return { content: [{ type: 'text', text: lines.join('\n') }], isError: true };
}

const cut = (text: string): string => {
  const max = MCP_DEFAULTS.limits.maxResultChars;
  if (text.length <= max) return text;
  const note = fill(MCP_MESSAGES.E_MCP_RESULT_CUT.message, { max });
  return `${text.slice(0, max)}\n[E_MCP_RESULT_CUT] ${note}`;
};

/** The notice about data comes first in the text and as the first key, not as the last. */
function successResult(
  outcome: Extract<Outcome<object>, { ok: true }>,
  hide: readonly string[],
): ToolResult {
  const { dataNotice, ...rest } = outcome.data as { dataNotice?: string };
  const lines = [
    dataNotice === undefined ? '' : `Note: ${dataNotice}`,
    outcome.summary,
    JSON.stringify(rest),
  ];
  const text = hidePaths(lines.filter((line) => line !== '').join('\n'), hide);
  const content: ContentBlock[] = [{ type: 'text', text: cut(text) }];
  for (const image of outcome.images ?? []) {
    content.push({ type: 'text', text: image.label });
    content.push({ type: 'image', data: image.base64, mimeType: 'image/png' });
  }
  const structured = dataNotice === undefined ? rest : { dataNotice, ...rest };
  return { content, structuredContent: structured };
}

/** Runs a tool. A thrown error is a bug: it becomes `E_MCP_INTERNAL`, without a stack. */
export async function runTool(
  tool: AnyTool,
  ctx: ToolContext,
  input: unknown,
): Promise<ToolResult> {
  try {
    const outcome = await tool.run(ctx, input);
    const hide = ctx.options.hidePaths ?? [];
    return outcome.ok ? successResult(outcome, hide) : errorResult(outcome.problems, hide);
  } catch (error) {
    const detail = (error instanceof Error ? error.message : String(error)).slice(0, 200);
    return errorResult([problem('E_MCP_INTERNAL', { detail })], ctx.options.hidePaths ?? []);
  }
}
