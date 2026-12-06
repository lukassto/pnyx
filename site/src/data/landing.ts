import { DEFAULTS, SLIDE_TYPES } from '@pnyx/core';
import { SITE } from '../config/site.ts';

/** Text of the landing page. Numbers come from the core's defaults, never typed here. */
export const LANDING = {
  headline: ['A deck is a text file.', 'Agents write it. You present it.'],
  lead: SITE.description,
  primaryAction: { label: 'Read the format', path: '/docs/reference/format/' },
  secondaryAction: { label: 'See the themes', path: '/themes/' },
} as const;

export const INSTALL = [
  { id: 'npm', command: 'npm install --save-dev @pnyx/cli' },
  { id: 'pnpm', command: 'pnpm add -D @pnyx/cli' },
  { id: 'npx', command: 'npx @pnyx/cli new my-talk' },
  { id: 'plugin', command: 'npx -y @pnyx/cli mcp' },
] as const;

export const FACTS = [
  { value: String(SLIDE_TYPES.length), label: 'Slide types, each with hard limits' },
  { value: String(DEFAULTS.theme.builtIn.length), label: 'Built-in themes, plus your own as data' },
  { value: String(DEFAULTS.deck.maxSlides), label: 'Slides at most per deck' },
  { value: '2', label: 'Static pages per deck: slides and presenter view' },
] as const;

export const PRESENTER = [
  { title: 'Timer', text: 'Elapsed time and a pacing hint per slide.' },
  { title: 'Notes', text: 'The speaker script sits beside the current slide, next to a preview of the next one.' },
  { title: 'Pointer', text: 'A laser dot on the deck window while you point.' },
  { title: 'Draw', text: 'Pen and highlighter marks per slide, with undo and clear.' },
  { title: 'Sync', text: 'Both pages follow each other through BroadcastChannel, with a storage fallback, in static files.' },
] as const;

export const SAFE = [
  { title: 'Validation', text: `One schema checks the file and the JSON of the MCP server. Titles stop at ${DEFAULTS.words.title} words, decks at ${DEFAULTS.deck.maxSlides} slides.` },
  { title: 'Escaping', text: 'All text is escaped. Markdown has raw HTML disabled.' },
  { title: 'Content security policy', text: 'The deck allows only its runtime script, by hash. No remote resources.' },
  { title: 'Lint loop', text: 'The agent sees errors and renders before a person does.' },
] as const;

export const LINKS = {
  safeRendering: `${SITE.repoBlobUrl}/docs/adr/0009-safe-rendering.md`,
  threatModel: '/docs/concepts/threat-model/',
  agents: '/docs/agents/',
} as const;
