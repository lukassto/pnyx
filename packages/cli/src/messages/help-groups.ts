// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { UiKey } from './ui';

/** Three commands to start with, shown at the top of `pnyx --help`. */
export const HELP_EXAMPLES: readonly string[] = [
  'pnyx init',
  'pnyx new my-talk',
  'pnyx dev --open',
];

/**
 * The groups of the top-level help. Each command appears in exactly one group, by the first word of
 * its name; a test checks that none is missing or listed twice.
 */
export const HELP_GROUPS: readonly { readonly title: UiKey; readonly heads: readonly string[] }[] =
  [
    {
      title: 'groupCreate',
      heads: ['new', 'template', 'theme', 'layout', 'component', 'icons', 'recipes'],
    },
    { title: 'groupPresent', heads: ['dev', 'present', 'build', 'serve', 'render'] },
    { title: 'groupCheck', heads: ['validate', 'lint', 'scene', 'doctor', 'diff'] },
    { title: 'groupExport', heads: ['export'] },
    { title: 'groupAgents', heads: ['init', 'skill', 'mcp', 'apply', 'schema'] },
    { title: 'groupMaintain', heads: ['update', 'migrate', 'completion'] },
  ];
