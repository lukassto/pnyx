/**
 * Which files of the repository's docs/ folder are published on the site, and where.
 * docs/ stays the single source of truth: scripts/sync-docs.ts copies these files into the
 * generated content collection and rewrites their links. A source that is missing is skipped
 * with a warning, so the site still builds.
 */
export interface DocPage {
  /** Path relative to the repository root. */
  source: string;
  /** Site slug below the base path, without slashes at the ends. */
  slug: string;
  group: DocGroup;
  /** Page title when it differs from the level 1 heading of the source. */
  title?: string;
  /** Headings whose whole section is left out of the site. */
  omitSections?: readonly string[];
  /** Listed under "Optional" in llms.txt: useful, but skippable for a short context. */
  optional?: boolean;
  /** The HTML page gets a short note about llms.txt and the Markdown copies. */
  llmsNote?: boolean;
}

export type DocGroup = 'Tutorials' | 'How-to' | 'Reference' | 'Explanation' | 'Agents' | 'Licence' | 'Project';

export const DOC_GROUPS: readonly DocGroup[] = ['Tutorials', 'How-to', 'Reference', 'Explanation', 'Agents', 'Licence'];

const page = (source: string, slug: string, group: DocGroup, extra: Partial<DocPage> = {}): DocPage => ({ source, slug, group, ...extra });
const doc = (group: DocGroup, folder: string, name: string, slugFolder = folder): DocPage =>
  page(`docs/${folder}/${name}.md`, `docs/${slugFolder}/${name}`, group);

export const DOC_PAGES: readonly DocPage[] = [
  doc('Tutorials', 'tutorials', 'first-deck'),
  doc('Tutorials', 'tutorials', 'with-an-agent'),
  doc('Tutorials', 'tutorials', 'present-it'),
  doc('How-to', 'how-to', 'install'),
  doc('How-to', 'how-to', 'use-with-agents'),
  doc('How-to', 'how-to', 'build-a-deck'),
  doc('How-to', 'how-to', 'edit-a-deck'),
  doc('How-to', 'how-to', 'prompts-for-agents'),
  doc('How-to', 'how-to', 'restyle-a-deck'),
  doc('How-to', 'how-to', 'import-a-theme'),
  doc('How-to', 'how-to', 'start-from-the-transitions-template'),
  doc('How-to', 'how-to', 'add-animations'),
  doc('How-to', 'how-to', 'add-icons'),
  doc('How-to', 'how-to', 'mark-up-slides'),
  doc('How-to', 'how-to', 'present'),
  doc('How-to', 'how-to', 'present-in-a-window'),
  doc('How-to', 'how-to', 'save-presenter-layouts'),
  doc('How-to', 'how-to', 'export'),
  doc('How-to', 'how-to', 'charts-and-diagrams'),
  doc('How-to', 'how-to', 'embed-video-and-demos'),
  doc('How-to', 'how-to', 'lint-a-deck'),
  doc('How-to', 'how-to', 'update'),
  doc('How-to', 'how-to', 'roll-back'),
  doc('How-to', 'how-to', 'migrate-a-deck'),
  doc('How-to', 'how-to', 'trust-levels'),
  doc('How-to', 'how-to', 'write-a-layout'),
  doc('How-to', 'how-to', 'fill-the-browser'),
  doc('How-to', 'how-to', 'start-from-the-3d-journey-template'),
  doc('Reference', 'reference', 'format'),
  doc('Reference', 'reference', 'slide-types'),
  doc('Reference', 'reference', 'stage'),
  doc('Reference', 'reference', 'themes'),
  doc('Reference', 'reference', 'theme-schema'),
  doc('Reference', 'reference', 'cli'),
  doc('Reference', 'reference', 'mcp-tools'),
  doc('Reference', 'reference', 'keyboard'),
  doc('Reference', 'reference', 'lint-rules'),
  doc('Reference', 'reference', 'error-codes'),
  doc('Reference', 'reference', 'dev-server'),
  doc('Reference', 'reference', 'sync-protocol'),
  doc('Explanation', 'explanation', 'why-pnyx', 'concepts'),
  doc('Explanation', 'explanation', 'comparison', 'concepts'),
  doc('Explanation', 'explanation', 'threat-model', 'concepts'),
  doc('Explanation', 'explanation', 'architecture', 'concepts'),
  doc('Explanation', 'explanation', 'design-decisions', 'concepts'),
  page('docs/agents/README.md', 'docs/agents', 'Agents', { llmsNote: true }),
  page('docs/explanation/licensing.md', 'docs/licence/licensing', 'Licence'),
  page('docs/how-to/support-pnyx.md', 'docs/licence/support', 'Licence'),
  page('CHANGELOG.md', 'changelog', 'Project', { optional: true }),
];

/** Custom pages that sit in the docs sidebar next to the synced ones. */
export const EXTRA_SIDEBAR: Readonly<Partial<Record<DocGroup, readonly { label: string; slug: string }[]>>> = {
  Explanation: [
    { label: 'Themes', slug: 'themes' },
    { label: 'About the name', slug: 'docs/about-the-name' },
  ],
};
