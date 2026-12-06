// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FsPort } from '@pnyx/app';
import { APP_DEFAULTS } from '@pnyx/app';

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
};

export interface Served {
  readonly status: number;
  readonly type: string;
  readonly body: Uint8Array;
}

const notFound: Served = {
  status: 404,
  type: 'text/plain; charset=utf-8',
  body: new TextEncoder().encode('Not found'),
};

/** Maps a URL path to a file below the served folder. Link escapes are refused by the confined fs. */
export async function serveStatic(fs: FsPort, urlPath: string): Promise<Served> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return { ...notFound, status: 400 };
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return { ...notFound, status: 400 };
  const parts = decoded.split('/').filter((p) => p !== '');
  if (parts.some((p) => p === '..' || p === '.')) return { ...notFound, status: 400 };
  const rel = parts.length === 0 ? APP_DEFAULTS.files.page : parts.join('/');
  const ext = /\.[a-z0-9]+$/i.exec(rel)?.[0]?.toLowerCase() ?? '';
  const type = TYPES[ext];
  if (type === undefined) return notFound;
  const bytes = await fs.readBytes(rel);
  if (!bytes.ok) {
    const outside = bytes.error.some(
      (p) => p.code === 'E_FS_OUTSIDE_ROOT' || p.code === 'E_FS_SYMLINK_ESCAPE',
    );
    return outside ? { ...notFound, status: 403 } : notFound;
  }
  return { status: 200, type, body: bytes.value };
}

const CSP_META = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/;

/**
 * Lets the page load scripts from this server and connect to it. A build made for files only has
 * `connect-src 'none'` and hash-only scripts, which the server transport and the live script need
 * to be allowed. The change is made on the way out, the files on disk stay as built.
 */
export function allowServerScripts(html: string): string {
  return html.replace(CSP_META, (_all, open: string, policy: string, close: string) => {
    // The renderer writes the quotes of the source keywords as &#39;, which contains a semicolon.
    const rules = policy
      .replaceAll('&#39;', "'")
      .split(';')
      .map((r) => r.trim());
    const next = rules.map((rule) => {
      if (rule.startsWith('script-src') && !rule.includes("'self'")) return `${rule} 'self'`;
      return rule === "connect-src 'none'" ? "connect-src 'self'" : rule;
    });
    return `${open}${next.join('; ').replaceAll("'", '&#39;')}${close}`;
  });
}

/** Adds the scripts of the server (live reload, presenter sync, editing) to a page. */
export function injectScripts(
  body: Uint8Array,
  paths: readonly string[],
  early: readonly string[] = [],
): Uint8Array {
  const tag = (path: string): string => `<script src="${path}"></script>`;
  let html = allowServerScripts(new TextDecoder().decode(body));
  // The early scripts sit at the end of <head>: they run before the page replaces the address
  // fragment, which holds the token, and the CSP meta tag before them already applies to them.
  const head = early.map(tag).join('');
  if (head !== '' && html.includes('</head>'))
    html = html.replace('</head>', () => `${head}</head>`);
  const tags = paths.map(tag).join('');
  return new TextEncoder().encode(
    html.includes('</body>') ? html.replace('</body>', () => `${tags}</body>`) : html + tags,
  );
}
