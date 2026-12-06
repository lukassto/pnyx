/**
 * Extracts the deck.md snippets of a documentation page so a test can validate them with the
 * core. Only fences tagged `markdown` or `diff` count: they are the ones that show deck source.
 */
export interface Snippet {
  lang: 'markdown' | 'diff';
  code: string;
  /** Line of the opening fence, counted from 1. */
  line: number;
}

const FENCE = /^```(\w*)\s*$/;

export function extractSnippets(markdown: string): Snippet[] {
  const found: Snippet[] = [];
  const lines = markdown.split('\n');
  let open: { lang: string; start: number; body: string[] } | undefined;
  lines.forEach((text, index) => {
    const match = FENCE.exec(text);
    if (!open) {
      if (match) open = { lang: match[1] ?? '', start: index + 1, body: [] };
      return;
    }
    if (match?.[1] === '') {
      if (open.lang === 'markdown' || open.lang === 'diff') {
        found.push({ lang: open.lang, code: open.body.join('\n'), line: open.start });
      }
      open = undefined;
      return;
    }
    open.body.push(text);
  });
  return found;
}

const FRONTMATTER = '---\nschemaVersion: 1\ntitle: Snippet\n---\n\n';

/** A snippet that starts with frontmatter is a whole deck, anything else is slides. */
export function asDeck(code: string): string {
  return code.startsWith('---\n') ? `${code}\n` : `${FRONTMATTER}${code}\n`;
}

/** The decks a snippet stands for: one for markdown, the before and after of a diff. */
export function toDecks(snippet: Snippet): string[] {
  if (snippet.lang === 'markdown') return [asDeck(snippet.code)];
  const side = (keep: string): string =>
    snippet.code
      .split('\n')
      .filter((line) => line === '' || line.startsWith(' ') || line.startsWith(keep))
      .map((line) => line.slice(1))
      .join('\n');
  return [asDeck(side('-')), asDeck(side('+'))];
}
