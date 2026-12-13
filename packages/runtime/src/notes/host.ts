// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { NOTES } from '../config/notes';
import type { Env } from '../dom/env';
import type { LayoutFiles } from '../logic/layout-files';
import type { MarksFile } from '../logic/marks-export';
import type { Ctx } from './ctx';
import type { Preview } from './preview';

/** What the dev editing bundle may use. The speaker page hands it over as `window.pnyx.host`. */
export interface DevHost {
  readonly ctx: Ctx;
  readonly preview: Preview;
  readonly notes: HTMLElement;
  /** The token in the address fragment (`#token=`) when the page was opened from the dev link. */
  readonly hashToken: string | null;
  renderNotes(slide: number): void;
  /** Called by the editing bundle once the dev server answered. */
  attach(api: DevApi): void;
}

/** What the editing bundle gives back to the speaker page once the dev server answered. */
export interface DevApi {
  readonly hasMarks: boolean;
  /** The presenter layout files of the dev server; absent or null when it has none. */
  readonly layouts?: LayoutFiles | null;
  postMarks(file: MarksFile): Promise<boolean>;
  toggleEdit(): void;
  editing(): boolean;
  slideChanged(): void;
  stopTextEdit(): void;
}

/** The `<script>` of the live reload that `pnyx dev` injects. Static builds have none. */
export function findDevScript(env: Env): string | null {
  const live = Array.from(env.doc.scripts).find((s) =>
    s.getAttribute('src')?.endsWith(NOTES.dev.liveSuffix),
  );
  return live?.getAttribute('src')?.replace(/live\.js$/, NOTES.dev.script) ?? null;
}

/**
 * Load the editing bundle next to the live script. Nothing happens without one. The live script is
 * injected after this runtime in the document, so the page must have been parsed first.
 */
export function loadEditBundle(env: Env): void {
  const load = (): void => {
    const src = findDevScript(env);
    if (src === null) return;
    const el = env.doc.createElement('script');
    el.src = src;
    el.async = true;
    env.doc.body.append(el);
  };
  if (env.doc.readyState === 'loading')
    env.doc.addEventListener('DOMContentLoaded', load, { once: true });
  else load();
}

/** Publish `window.pnyx` with the marks export and, for the editing bundle, the host. */
export function exposeHost(
  ctx: Ctx,
  parts: Omit<DevHost, 'ctx'> & { exportMarks(): { markdown: string; file: MarksFile } },
): void {
  const { exportMarks, ...host } = parts;
  (ctx.env.win as unknown as { pnyx?: Record<string, unknown> }).pnyx = {
    exportMarks,
    host: { ctx, ...host },
  };
}

/** The `token=` value of an address fragment such as `#token=abc`, read before the fragment is replaced by the slide id. */
const tokenFromHash = (hash: string): string | null =>
  new URLSearchParams(hash.replace(/^#/, '')).get('token');

/**
 * The token of `pnyx dev` for this page: the address fragment of the printed link, else what the
 * sync script kept in the tab's session storage, so a page reloaded by a rebuild, whose address
 * holds the slide instead of the fragment, can still save notes and marks.
 */
export function pageToken(env: Env): string | null {
  const own = tokenFromHash(env.win.location.hash);
  if (own !== null && own !== '') return own;
  try {
    return env.win.sessionStorage.getItem(DEFAULTS.server.tokenKey);
  } catch {
    return null;
  }
}
