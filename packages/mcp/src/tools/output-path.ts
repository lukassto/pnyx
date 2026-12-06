// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MCP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import type { Problem } from '../errors';
import { join } from '../paths';

const inside = (parent: string, child: string): boolean =>
  parent === '' || child === parent || child.startsWith(`${parent}/`);

/**
 * The folder a build may write to, or why not. Output goes to a dedicated subfolder of the deck
 * folder or outside the deck folder. It never goes into the folder itself, into a folder above it
 * that holds it, or into a folder of source files, where it would overwrite what the person wrote.
 */
export function checkOutput(
  folder: string,
  requested: string | undefined,
): { ok: true; output: string } | { ok: false; error: Problem[] } {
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
