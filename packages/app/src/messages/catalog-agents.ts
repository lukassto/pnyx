// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';

/** Errors of writing an agent's config file and of installing the skill. */
export const AGENT_CATALOG = {
  E_CONNECT_WRITE_PARSE: {
    message: 'The config file {file} was not changed: {detail}.',
    fix: 'Fix the file by hand, or add the entry yourself: `pnyx mcp config {id}` prints it.',
  },
  E_CONNECT_WRITE_DENIED: {
    message: 'The config file of {label} cannot be written: {detail}.',
    fix: 'Add the entry by hand: `pnyx mcp config {id}` prints it.',
  },
  E_SKILL_EXISTS: {
    message: 'The skill folder {path} exists and was not installed by pnyx, or was changed since.',
    fix: 'Run the command again with --force to replace it, or keep your copy.',
  },
  E_SKILL_UNSUPPORTED: {
    message: '{label} has no {scope} skill folder that pnyx knows.',
    fix: '{fix}',
  },
  E_SKILL_SOURCE: {
    message: 'The skill files are not part of this installation: {detail}.',
    fix: 'Install the package `@pnyx/cli` from npm, which carries the skill, or copy skills/pnyx from the repository.',
  },
} as const satisfies Record<string, MessageEntry>;
