// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { pathToFileURL } from 'node:url';
import { fail, ok } from '@pnyx/core';
import { problem } from '../errors';
import type { Res } from '../errors';
import { join } from '../paths';
import type { BrowserSession, ServiceDeps } from '../ports';
import { buildCore } from './build-core';
import type { BuildRequest, BuiltDeck } from './build-core';
import { readPageData } from './page-data';
import type { PageData } from './page-data';
import { APP_DEFAULTS } from '../config/defaults';

export interface Browsing {
  readonly built: BuiltDeck;
  readonly data: PageData;
  readonly session: BrowserSession;
  /** The page URL for a slide, with optional query parameters. */
  url(slideId?: string, query?: string): string;
}

type Deps = Pick<ServiceDeps, 'fs' | 'renderer' | 'clock' | 'browser'>;

/** Builds the deck (multi-file, static) and reads the page data, without a browser. */
export async function buildForData(
  deps: Pick<Deps, 'fs' | 'renderer' | 'clock'>,
  request: Omit<BuildRequest, 'singleFile'>,
): Promise<Res<Prepared>> {
  const built = await buildCore(deps, { ...request, singleFile: false });
  if (!built.ok) return built;
  const page = await deps.fs.readText(join(built.value.output, APP_DEFAULTS.files.page));
  if (!page.ok) return page;
  const data = readPageData(page.value);
  if (!data.ok) return data;
  const abs = await deps.fs.absolute(join(built.value.output, APP_DEFAULTS.files.page));
  if (!abs.ok) return abs;
  return ok({ built: built.value, data: data.value, base: pathToFileURL(abs.value).href });
}

export interface Prepared {
  readonly built: BuiltDeck;
  readonly data: PageData;
  readonly base: string;
}

/** Opens a browser on a prepared deck. The caller closes the session. */
export async function attachBrowser(
  deps: Pick<Deps, 'browser'>,
  prepared: Prepared,
): Promise<Res<Browsing>> {
  const launched = await deps.browser.launch();
  if (!launched.ok) return launched;
  const { built, data, base } = prepared;
  return ok({
    built,
    data,
    session: launched.value,
    url: (slideId, query) =>
      `${base}${query === undefined ? '' : `?${query}`}${slideId === undefined ? '' : `#${slideId}`}`,
  });
}

/** Builds the deck (multi-file, static) and opens a browser. The caller closes the session. */
export async function openBrowsing(
  deps: Deps,
  request: Omit<BuildRequest, 'singleFile'>,
): Promise<Res<Browsing>> {
  const prepared = await buildForData(deps, request);
  return prepared.ok ? attachBrowser(deps, prepared.value) : prepared;
}

export const exportFailed = (error: unknown) =>
  fail([
    problem('E_CLI_EXPORT_FAILED', {
      detail: error instanceof Error ? error.message : String(error),
    }),
  ]);
