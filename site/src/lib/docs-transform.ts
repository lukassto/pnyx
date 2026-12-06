import { posix } from 'node:path';
import type { DocPage } from '../config/docs-map.ts';

const DESCRIPTION_MAX = 180;

/** Splits "# Title" from the body. */
export function splitTitle(markdown: string, source: string): { title: string; body: string } {
  const match = /^# (.+)\n/.exec(markdown);
  if (!match?.[1]) throw new Error(`${source}: first line must be a level 1 heading`);
  return { title: match[1].trim(), body: markdown.slice(match[0].length) };
}

const plain = (text: string): string =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** First prose paragraph, cut at a word boundary, for the page description. */
export function describe(body: string): string {
  const paragraph = body.split(/\n{2,}/).find((block) => /^[A-Za-z]/.test(block.trim()) && !block.trim().startsWith("This page is generated")) ?? '';
  const text = plain(paragraph);
  if (text.length <= DESCRIPTION_MAX) return text;
  const cut = text.slice(0, DESCRIPTION_MAX);
  return `${cut.slice(0, cut.lastIndexOf(' '))}...`;
}

/** Drops whole sections by heading text, up to the next heading of the same or a higher level. */
export function omitSections(body: string, headings: readonly string[], warn: (m: string) => void): string {
  let result = body;
  for (const heading of headings) {
    const lines = result.split('\n');
    const start = lines.findIndex(
      (line) => /^#{2,6} /.test(line) && line.replace(/^#+ /, '').trim() === heading,
    );
    if (start === -1) {
      warn(`no section "${heading}" to leave out`);
      continue;
    }
    const level = /^#+/.exec(lines[start] ?? '')?.[0].length ?? 2;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i += 1) {
      const hashes = /^(#{1,6}) /.exec(lines[i] ?? '')?.[1];
      if (hashes && hashes.length <= level) {
        end = i;
        break;
      }
    }
    lines.splice(start, end - start);
    result = lines.join('\n');
  }
  return result;
}

export interface LinkContext {
  base: string;
  repoBlobUrl: string;
  pages: readonly Pick<DocPage, 'source' | 'slug'>[];
  /** Address of a published page, without the anchor. Default: the site route below `base`. */
  route?: (slug: string) => string;
}

/** Relative links to published pages become site routes, all other repository links go to GitHub. */
export function rewriteLinks(body: string, from: string, ctx: LinkContext): string {
  const fromDir = posix.dirname(from);
  const bySource = new Map(ctx.pages.map((page) => [page.source, page]));
  return body.replace(/\]\(([^)\s]+)\)/g, (whole, target: string) => {
    if (/^(?:[a-z]+:|#|\/)/i.test(target)) return whole;
    const [path = '', hash = ''] = target.split('#');
    const resolved = posix.normalize(posix.join(fromDir, path));
    const anchor = hash ? `#${hash}` : '';
    const known = bySource.get(resolved);
    if (known) return `](${ctx.route ? ctx.route(known.slug) : `${ctx.base}/${known.slug}/`}${anchor})`;
    return `](${ctx.repoBlobUrl}/${resolved}${anchor})`;
  });
}

export function frontmatter(fields: Record<string, string>): string {
  const lines = Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return ['---', ...lines, '---', ''].join('\n');
}

/** What replaces a contact address that is still a placeholder. */
const CONTACT_FALLBACK = 'Contact: see the repository.';

/**
 * A sentence that holds the placeholder `<project-domain>` instead of a real contact address is
 * replaced by a neutral line. No address is ever invented.
 */
export function stripPlaceholderContact(body: string): string {
  return body
    .split('\n')
    .map((line) => {
      if (!line.includes('project-domain')) return line;
      const sentences = line.split(/(?<=[.!?])\s+/);
      const kept = sentences.map((sentence) => (sentence.includes('project-domain') ? CONTACT_FALLBACK : sentence));
      return kept.join(' ');
    })
    .join('\n');
}
