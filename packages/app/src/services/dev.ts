// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { EDIT_RUNTIME_JS, SYNC_RUNTIME_JS } from '@pnyx/render';
import type { Res } from '../errors';
import { appUi } from '../messages/ui';
import type { ServeDeps } from '../ports';
import { buildCore } from './build-core';
import { refuseOwnOrigin } from './own-origin';
import type { BuildRequest, BuiltDeck } from './build-core';
import { failWith } from '../errors';
import { createEditHandlers } from './edit';
import { removeSession, writeSession } from './session-file';
import { findingLine, uniqueFindings } from './dev-report';
import { withLayout } from '../present/layouts';
import { infoFor, untilAborted } from './serve';
import type { ServeInfo } from './serve';

export interface DevInput extends Omit<BuildRequest, 'singleFile' | 'liveReload'> {
  readonly port: number;
  /** The host name in the printed URLs. The server always listens on the loopback address. */
  readonly host?: string;
  /** Open the speaker page in the default browser once the server runs. */
  readonly open?: boolean;
  /** An arrangement of the speaker page for this run: `?layout=` in its address, never stored. */
  readonly layout?: string;
  /** Run the lint on every build and report its findings. */
  readonly lint?: boolean;
  readonly announce: (info: ServeInfo) => void;
  readonly signal: AbortSignal;
  readonly report: (text: string, bad: boolean) => void;
}

/** The findings of a build, as one line each. The browser lint runs only when it is installed. */
async function reportFindings(deps: ServeDeps, input: DevInput, built: BuiltDeck): Promise<number> {
  const problems = [...built.warnings];
  if (input.lint !== false) {
    const lint = await deps.lint.run({
      rendered: built.rendered,
      assets: built.assetBytes,
      trust: built.trust === 'custom' ? 'custom' : 'strict',
    });
    if (lint.ok) problems.push(...lint.value.findings);
  }
  const ids = built.deck.slides.map((s) => s.id as string);
  const list = uniqueFindings(problems);
  for (const p of list) input.report(findingLine(p, ids), true);
  return list.length;
}

async function openPresenter(deps: ServeDeps, input: DevInput, url: string): Promise<void> {
  input.report(appUi('devOpening', { url }), false);
  const opened = deps.opener
    ? await deps.opener.open(url)
    : failWith('E_CLI_OPEN_FAILED', { detail: 'no opener on this system', url });
  if (!opened.ok)
    input.report(opened.error.map((p) => `${p.message} ${p.fix ?? ''}`).join(' '), true);
}

/** Builds with live reload, serves, and rebuilds when a file changes. A failed rebuild keeps the last good build. */
export async function devService(
  deps: ServeDeps,
  input: DevInput,
): Promise<Res<{ stopped: true }>> {
  const own = refuseOwnOrigin(deps.accept, input.port);
  if (!own.ok) return own;
  const request: BuildRequest = { ...input, singleFile: false, liveReload: true };
  const first = await buildCore(deps, request);
  if (!first.ok) return first;
  const abs = await deps.fs.absolute(input.output);
  if (!abs.ok) return abs;
  // A page with unsaved text holds the reload back itself, see LIVE_JS.
  const edit = createEditHandlers(deps, { file: first.value.loaded.file });
  const started = await deps.server.start({
    dir: abs.value,
    port: input.port,
    lan: false,
    lanHosts: [],
    live: true,
    scripts: { sync: SYNC_RUNTIME_JS, edit: EDIT_RUNTIME_JS },
    edit,
  });
  if (!started.ok) return started;
  const server = started.value;
  const made = infoFor(deps, server.port, server.token, false, input.host);
  const info = { ...made, presenterUrl: withLayout(made.presenterUrl, input.layout) };
  input.announce(info);
  await writeSession(deps, { port: server.port, token: server.token, lan: false });
  const findings = (built: BuiltDeck): Promise<number> => reportFindings(deps, input, built);
  await findings(first.value);
  if (input.open === true) await openPresenter(deps, input, info.presenterUrl);
  let running = false;
  let again = false;
  const rebuild = async (): Promise<void> => {
    if (running) {
      again = true;
      return;
    }
    running = true;
    const t0 = deps.clock.now();
    const built = await buildCore(deps, request);
    const ms = deps.clock.now() - t0;
    if (built.ok) {
      const count = await findings(built.value);
      const text =
        appUi('devRebuilt', { ms }) +
        (count > 0 ? `, ${appUi('devFindingsCount', { count })}` : '');
      server.broadcast({ name: 'reload', payload: { text } });
      input.report(text, false);
    } else {
      const first = built.error[0];
      const text = first === undefined ? appUi('devFailed') : `${first.code}: ${first.message}`;
      server.broadcast({ name: 'toast', payload: { text, bad: true } });
      input.report(text, true);
    }
    running = false;
    if (again) {
      again = false;
      await rebuild();
    }
  };
  const stop = deps.watcher.watch(deps.fs.root, [input.output], () => void rebuild());
  await untilAborted(input.signal);
  stop();
  await removeSession(deps);
  await server.close();
  return ok({ stopped: true });
}
