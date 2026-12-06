/** One copy-paste prompt of docs/how-to/prompts-for-agents.md. */
export interface PromptEntry {
  title: string;
  prompt: string;
  /** The "Leads to" line, inline code kept as plain text between backticks. */
  leadsTo: string;
}

/** Reads the prompt gallery from the how-to page, so the page stays the only place for the text. */
export function parsePrompts(markdown: string): PromptEntry[] {
  const entries: PromptEntry[] = [];
  for (const block of markdown.split(/^## /m).slice(1)) {
    const title = block.split('\n')[0]?.trim() ?? '';
    const prompt = /```text\n([\s\S]*?)\n```/.exec(block)?.[1]?.trim();
    const leads = /^Leads to: (.+)$/m.exec(block)?.[1]?.trim();
    if (title && prompt && leads) entries.push({ title, prompt, leadsTo: leads });
  }
  return entries;
}

/** Splits a "Leads to" line into plain text and code pieces for rendering without HTML injection. */
export function pieces(line: string): { code: boolean; text: string }[] {
  return line
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .split(/(`[^`]+`)/)
    .filter(Boolean)
    .map((part) => (part.startsWith('`') ? { code: true, text: part.slice(1, -1) } : { code: false, text: part }));
}
