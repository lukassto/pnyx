import { ENV_BASE, ENV_NPM_URL, ENV_ORIGIN, ENV_REPO_BLOB_URL, ENV_REPO_URL } from './generated.ts';

/**
 * Site-wide constants. One place for the name, the URLs and the base path.
 * The URLs and the base path come from config/defaults.yaml.
 */
export const SITE = {
  name: 'pnyx',
  title: 'pnyx',
  tagline: 'Decks that agents write and people present.',
  description:
    'pnyx lets an agent write a presentation as structured data and renders it to a self-contained HTML deck with a synced speaker-notes page.',
  origin: ENV_ORIGIN,
  base: ENV_BASE,
  repoUrl: ENV_REPO_URL,
  repoBlobUrl: ENV_REPO_BLOB_URL,
  npmUrl: ENV_NPM_URL,
  license: 'MIT',
  /** The pages of the licence group, below the base path. */
  licensePath: '/docs/licence/licensing/',
  supportPath: '/docs/licence/support/',
  llmsPath: '/llms.txt',
} as const;

/** Absolute path inside the site, with the base path. `path` starts with a slash. */
export const href = (path: string): string => `${SITE.base}${path}`;

export interface NavLink {
  label: string;
  path: string;
  /** Path prefixes that mark the link as current. */
  match: readonly string[];
  /** Prefixes that belong to another link although they start like this one. */
  except?: readonly string[];
}

const FORMAT_PATH = '/docs/reference/format/';

/** Primary navigation. Everything else lives in the docs sidebar. */
export const NAV: readonly NavLink[] = [
  { label: 'Docs', path: '/docs/', match: ['/docs/'], except: [FORMAT_PATH] },
  { label: 'Format', path: FORMAT_PATH, match: [FORMAT_PATH] },
  { label: 'Themes', path: '/themes/', match: ['/themes/'] },
  { label: 'Changelog', path: '/changelog/', match: ['/changelog/'] },
];

/** Whether `pathname` (with the base path) belongs to the link. */
export function isCurrent(link: NavLink, pathname: string): boolean {
  const within = (prefixes: readonly string[]): boolean =>
    prefixes.some((prefix) => pathname.startsWith(href(prefix)));
  return within(link.match) && !within(link.except ?? []);
}
