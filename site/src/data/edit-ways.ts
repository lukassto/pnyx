import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { extractSnippets } from '../lib/doc-snippets.ts';
import { parsePrompts } from '../lib/prompt-gallery.ts';

const docs = (file: string): string => readFileSync(resolve(process.cwd(), '..', 'docs', 'how-to', file), 'utf8');

/** The ten prompts of docs/how-to/prompts-for-agents.md. */
export const PROMPTS = parsePrompts(docs('prompts-for-agents.md'));

/** The diff example of docs/how-to/edit-a-deck.md, which the docs test validates. */
export const DIFF_EXAMPLE = extractSnippets(docs('edit-a-deck.md')).find((s) => s.lang === 'diff')?.code ?? '';

export const LOOK_COMMANDS = `pnyx theme apply warm-editorial
pnyx theme new brand --from clean-light
pnyx layout new big-number`;

export const WAYS = [
  { id: 'agent', title: 'Ask your agent', text: 'Say what you want. The agent changes the deck in one batch, validates it and shows you the render. Ten prompts to start from are below.' },
  { id: 'hand', title: 'Edit deck.md by hand', text: 'Run pnyx dev and save. The page reloads on the slide you were on, and a failed build keeps the last good one on screen.' },
  { id: 'look', title: 'Change the look', text: 'Edit a theme live, apply another one without touching the text, or add a layout or a theme pack to the project folder.' },
] as const;

export const EDIT_LINKS = {
  edit: '/docs/how-to/edit-a-deck/',
  prompts: '/docs/how-to/prompts-for-agents/',
} as const;
