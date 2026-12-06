import { CATALOG, DEFAULTS } from '@pnyx/core';

/** The agent workflow shown on the landing page. Commands are the ones in docs/agents/README.md. */
export interface Line {
  kind: 'prompt' | 'out' | 'error' | 'fix' | 'ok';
  text: string;
}

const fill = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));

const entry = CATALOG.E_SCHEMA_TOO_MANY_WORDS;
const values = { field: 'title', count: 14, max: DEFAULTS.words.title };

/** The error an agent sees for a too long title: text from the real message catalog. */
export const SAMPLE_ISSUE = {
  code: 'E_SCHEMA_TOO_MANY_WORDS',
  slide: 3,
  path: 'title',
  message: fill(entry.message, values),
  fix: fill(entry.fix ?? '', values),
} as const;

export const CLI_TRANSCRIPT: readonly Line[] = [
  { kind: 'prompt', text: 'pnyx validate deck.md --json' },
  { kind: 'error', text: `${SAMPLE_ISSUE.code}  slide ${SAMPLE_ISSUE.slide}  ${SAMPLE_ISSUE.path}` },
  { kind: 'out', text: SAMPLE_ISSUE.message },
  { kind: 'fix', text: `fix: ${SAMPLE_ISSUE.fix}` },
  { kind: 'prompt', text: 'pnyx validate deck.md --json' },
  { kind: 'ok', text: 'valid' },
  { kind: 'prompt', text: 'pnyx lint deck.md' },
  { kind: 'prompt', text: 'pnyx render deck.md' },
  { kind: 'prompt', text: 'pnyx build deck.md' },
];

export const STEPS = [
  { title: 'Validate', text: 'Errors name the slide, the field path and a fix.' },
  { title: 'Lint', text: 'Headless Chromium measures overflow, small fonts and missing notes.' },
  { title: 'Render', text: 'A PNG per slide and a contact sheet, so the agent sees the deck.' },
  { title: 'Build', text: 'A static folder or one HTML file with the presenter page.' },
] as const;

export const MCP_CONFIG = `{
  "mcpServers": {
    "pnyx": { "command": "npx", "args": ["-y", "@pnyx/cli", "mcp"] }
  }
}`;
