// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/mcp/docs`: the generated pages and skill files. The script `generate-docs.mjs` writes them.
import { agentsFile } from './agents-file';
import { useWithAgentsMd } from './agents-doc';
import { antiPatternsMd, layoutsMd, themeMd, themeNames } from './skill-reference';
import type { RuleData } from './skill-reference';
import { toolsMd } from './tool-reference';

export interface GeneratedDoc {
  readonly path: string;
  readonly content: string;
}

/** Pages relative to the repository root. `rules` come from `@pnyx/lint`, which this package does not import. */
export function generatedDocs(input: { rules: readonly RuleData[] }): GeneratedDoc[] {
  return [
    { path: 'docs/reference/mcp-tools.md', content: toolsMd() },
    { path: 'docs/how-to/use-with-agents.md', content: useWithAgentsMd() },
    { path: 'skills/pnyx/reference/layouts.md', content: layoutsMd() },
    { path: 'skills/pnyx/reference/anti-patterns.md', content: antiPatternsMd(input.rules) },
    ...themeNames().map((name) => ({
      path: `skills/pnyx/reference/themes/${name}.md`,
      content: themeMd(name),
    })),
    { path: 'skills/pnyx/reference/agents-template.md', content: agentsFile() },
  ];
}

export type { RuleData } from './skill-reference';
