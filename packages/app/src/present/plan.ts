// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { Res } from '../errors';
import { appUi } from '../messages/ui';
import type { WindowLauncherPort } from '../ports';
import { browserAt, findBrowser, installedBrowsers } from './browsers';
import type { BrowserChoice, BrowserId, BrowserKind, InstalledBrowser } from './browsers';

/** What the person asked for with the options of `pnyx present`. */
export interface WindowRequest {
  readonly browser: BrowserChoice;
  /** A browser program of the person's own choice. Needs a named browser. */
  readonly browserPath?: string | undefined;
  /** `temp`: a throw-away profile, `none`: join the running browser. */
  readonly profile: 'temp' | 'none';
  readonly fullscreen: boolean;
  readonly position?: { readonly x: number; readonly y: number } | undefined;
  readonly size?: { readonly width: number; readonly height: number } | undefined;
}

/** The decision: which browser opens the deck window, how, and what to tell the person. */
export interface WindowPlan {
  /** Undefined means the OS opener, for `default` and when no known browser is installed. */
  readonly browser: InstalledBrowser | undefined;
  readonly request: WindowRequest;
  /** Whether the browser gets a profile folder of its own, which is what makes close detectable. */
  readonly ownProfile: boolean;
  /** The first line is the choice, the rest are options that could not be honoured. */
  readonly lines: readonly string[];
}

type Kind = BrowserKind | 'default';

const absolute = (path: string): boolean => /^(\/|[A-Za-z]:[\\/]|\\\\)/.test(path);

function chosenLine(kind: Kind, label: string, fullscreen: boolean, why: string): string {
  if (kind === 'chromium') return appUi('presentApp', { browser: label });
  if (kind === 'firefox') return appUi(fullscreen ? 'presentKiosk' : 'presentFirefox', { why });
  return appUi(kind === 'safari' ? 'presentSafari' : 'presentDefault', { why });
}

/** The options that the chosen browser cannot honour, as one line. */
function ignoredFlags(kind: Kind, label: string, r: WindowRequest): string | undefined {
  const flags: string[] = [];
  if (kind !== 'chromium' && r.position !== undefined) flags.push('--position');
  if (kind !== 'chromium' && r.size !== undefined) flags.push('--size');
  if (kind !== 'chromium' && kind !== 'firefox' && r.fullscreen) flags.push('--fullscreen');
  return flags.length === 0
    ? undefined
    : appUi('presentIgnored', { flags: flags.join(', '), browser: label });
}

function describe(
  browser: InstalledBrowser | undefined,
  r: WindowRequest,
  why: string,
  platform: string,
): string[] {
  const kind: Kind = browser?.kind ?? 'default';
  const label = browser?.label ?? '';
  const lines = [chosenLine(kind, label, r.fullscreen, why)];
  const ignored = ignoredFlags(kind, label, r);
  if (ignored !== undefined) lines.push(ignored);
  const own = ownProfileOf(browser, r);
  if (kind === 'safari' && r.fullscreen) lines.push(appUi('presentFullscreenKeys'));
  if (!own && (kind === 'chromium' || kind === 'firefox'))
    lines.push(appUi('presentSharedProfile'));
  // On macOS a browser stays running after its last window is closed, so only quitting it ends it.
  if (own && platform === 'darwin') lines.push(appUi('presentMacStays'));
  if (!own) lines.push(appUi('presentNoClose'));
  return lines;
}

/** Only a browser that starts a process of its own, in a profile of its own, tells when it is closed. */
const ownProfileOf = (browser: InstalledBrowser | undefined, r: WindowRequest): boolean =>
  browser !== undefined && browser.kind !== 'safari' && r.profile === 'temp';

function named(
  launcher: WindowLauncherPort,
  request: WindowRequest,
  id: BrowserId,
): Res<InstalledBrowser> {
  const path = request.browserPath;
  if (path === undefined) {
    const found = findBrowser(id, launcher);
    return found === undefined ? failWith('E_CLI_PRESENT_NO_BROWSER', { browser: id }) : ok(found);
  }
  if (id === 'safari')
    return failWith('E_CLI_PRESENT_BROWSER_PATH', { path, detail: 'Safari is opened by name' });
  if (!absolute(path))
    return failWith('E_CLI_PRESENT_BROWSER_PATH', { path, detail: 'use a full path' });
  if (launcher.find([path]) === undefined)
    return failWith('E_CLI_PRESENT_BROWSER_PATH', {
      path,
      detail: 'it is not a file that can be started',
    });
  return ok(browserAt(id, path));
}

/**
 * Decides which browser shows the deck window. A named browser must exist. `auto` takes the first
 * installed one in the order of the config and ends at the system default browser. The lines tell
 * the person what was chosen, and why when the window is no app window.
 */
export function planWindow(
  launcher: WindowLauncherPort | undefined,
  request: WindowRequest,
  hasOpener: boolean,
): Res<WindowPlan> {
  const choice = request.browser;
  const platform = launcher?.platform ?? '';
  const system = (why: string): Res<WindowPlan> =>
    hasOpener
      ? ok({
          browser: undefined,
          request,
          ownProfile: false,
          lines: describe(undefined, request, why, platform),
        })
      : failWith('E_CLI_OPEN_FAILED', { detail: appUi('presentNoLauncher'), url: '' });
  const use = (browser: InstalledBrowser, why: string): Res<WindowPlan> =>
    ok({
      browser,
      request,
      ownProfile: ownProfileOf(browser, request),
      lines: describe(browser, request, why, platform),
    });
  if (request.browserPath !== undefined && (choice === 'auto' || choice === 'default'))
    return failWith('E_CLI_PRESENT_BROWSER_PATH', {
      path: request.browserPath,
      detail: 'name the browser with --browser chrome, edge, brave or firefox',
    });
  if (choice === 'default' || launcher === undefined) return system('');
  if (choice !== 'auto') {
    const picked = named(launcher, request, choice);
    return picked.ok ? use(picked.value, '') : picked;
  }
  const first = installedBrowsers(launcher)[0];
  if (first === undefined) return system(appUi('presentWhyNone'));
  // The three app mode browsers come first in the order, so a later one means they are all missing.
  return use(first, first.kind === 'chromium' ? '' : appUi('presentWhyApp'));
}
