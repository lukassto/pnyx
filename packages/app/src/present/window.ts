// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Problem } from '../errors';
import { appUi } from '../messages/ui';
import type { BrowserProcess, ClockPort, OpenerPort, WindowLauncherPort } from '../ports';
import { windowArgv } from './argv';
import type { WindowPlan } from './plan';
import { isLocalDeckUrl } from './url';

const P = APP_DEFAULTS.present;

/** What a window needs from its surroundings. */
export interface WindowDeps {
  readonly launcher: WindowLauncherPort | undefined;
  readonly opener: OpenerPort | undefined;
  readonly clock: ClockPort;
  /** Prints a line. `bad` marks a problem. */
  readonly report: (text: string, bad: boolean) => void;
  /** Called when the person closes the deck window, so the server can stop. */
  readonly onClosed: () => void;
}

/** The deck window of one `pnyx present` run. */
export interface DeckWindow {
  /** Opens the window on a local deck URL. A failure is reported and never throws. */
  open(url: string): Promise<void>;
  /** Ends the browser we started and removes its profile folder. Safe to call twice. */
  close(): Promise<void>;
}

const problemText = (list: readonly Problem[]): string =>
  list.map((p) => `${p.message} ${p.fix ?? ''}`.trim()).join(' ');
// The port does not know the deck URL, so its own hint to open the page by hand is left out.
const messageText = (list: readonly Problem[]): string => list.map((p) => p.message).join(' ');

/**
 * Opens the deck window with the browser of the plan. With a profile of our own the browser is a
 * process that we own: its end means the window was closed, and it is ended again on the way out.
 * Without one the process may be the person's running browser, which is never stopped.
 */
export function createDeckWindow(deps: WindowDeps, plan: WindowPlan): DeckWindow {
  let process: BrowserProcess | undefined;
  let profile: string | undefined;
  let closing = false;
  const fail = (text: string): void => {
    deps.report(text, true);
  };

  const watch = (started: BrowserProcess, label: string): void => {
    const t0 = deps.clock.now();
    void started.exited.then((code) => {
      if (closing || !plan.ownProfile) return;
      const ms = deps.clock.now() - t0;
      if (ms >= P.mergedMs) {
        deps.report(appUi('presentClosed'), false);
        deps.onClosed();
      } else {
        deps.report(appUi('presentEarlyExit', { browser: label, ms, code: code ?? 'none' }), true);
      }
    });
  };

  const openSystem = async (url: string): Promise<void> => {
    const opened = deps.opener
      ? await deps.opener.open(url)
      : failWith('E_CLI_OPEN_FAILED', { detail: appUi('presentNoLauncher'), url });
    if (!opened.ok) fail(problemText(opened.error));
  };

  const openBrowser = async (url: string): Promise<void> => {
    const { browser, request } = plan;
    const launcher = deps.launcher;
    if (browser === undefined || launcher === undefined) return;
    if (plan.ownProfile) {
      const made = await launcher.createProfile(P.profilePrefix);
      if (!made.ok) {
        fail(problemText(made.error));
        return;
      }
      profile = made.value;
    }
    const args = windowArgv({
      kind: browser.kind,
      url,
      fullscreen: request.fullscreen,
      size: request.size ?? P.window,
      position: request.position,
      profileDir: profile,
      appName: browser.label,
    });
    // Without a profile of our own the browser may be the person's, so it must outlive this command.
    const started = await launcher.start(browser.file, args, { outlive: !plan.ownProfile });
    if (!started.ok) {
      await close();
      fail(`${messageText(started.error)} ${appUi('presentByHand', { url })}`);
      return;
    }
    process = started.value;
    watch(process, browser.label);
  };

  const open = async (url: string): Promise<void> => {
    // The URL comes from the server we started, but a browser is only ever given a local one.
    if (!isLocalDeckUrl(url)) {
      fail(`${appUi('presentNotLocal')}: ${url}`);
      return;
    }
    await (plan.browser === undefined ? openSystem(url) : openBrowser(url));
  };

  async function close(): Promise<void> {
    closing = true;
    const owned = process;
    process = undefined;
    if (owned !== undefined && plan.ownProfile) await owned.stop(P.stopGraceMs);
    const folder = profile;
    profile = undefined;
    if (folder !== undefined && deps.launcher !== undefined)
      await deps.launcher.removeProfile(folder);
  }

  return { open, close };
}
