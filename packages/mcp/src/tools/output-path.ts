// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { problem as appProblem } from '@pnyx/app';
import { MCP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import type { Problem } from '../errors';
import { join } from '../paths';

const inside = (parent: string, child: string): boolean =>
  parent === '' || child === parent || child.startsWith(`${parent}/`);

/**
 * Whether a requested path leaves the workspace root. `join` drops a leading `/` and a `..` above
 * the root, so without this check "/tmp/out" or "../out" would quietly build somewhere else.
 */
function leavesRoot(requested: string): boolean {
  if (/^([/\\]|[A-Za-z]:)/.test(requested)) return true;
  let depth = 0;
  for (const part of requested.split(/[/\\]/)) {
    if (part === '..') depth -= 1;
    else if (part !== '' && part !== '.') depth += 1;
    if (depth < 0) return true;
  }
  return false;
}

/**
 * The folder a build may write to, or why not. Output stays inside the workspace root and goes to a dedicated subfolder of the deck
 * folder or outside the deck folder. It never goes into the folder itself, into a folder above it
 * that holds it, or into a folder of source files, where it would overwrite what the person wrote.
 */
export function checkOutput(
  folder: string,
  requested: string | undefined,
): { ok: true; output: string } | { ok: false; error: Problem[] } {
  if (requested !== undefined && leavesRoot(requested))
    // The workspace root reads "." in every MCP message, so the hint names it the same way.
    return { ok: false, error: [appProblem('E_FS_OUTSIDE_ROOT', { path: requested, root: '.' })] };
  const dir = join(folder);
  const fallback = join(dir, MCP_DEFAULTS.files.outputDir);
  const output = requested === undefined ? fallback : join(requested);
  const sources = MCP_DEFAULTS.sourceFolders.map((name) => join(dir, name));
  const refused =
    inside(output, dir) ||
    sources.some((source) => inside(source, output) || inside(output, source));
  return refused
    ? {
        ok: false,
        error: [
          problem('E_MCP_OUTPUT_IN_SOURCE', {
            output: requested ?? output,
            dir: dir === '' ? '.' : dir,
            default: MCP_DEFAULTS.files.outputDir,
          }),
        ],
      }
    : { ok: true, output };
}
