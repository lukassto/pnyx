// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import {
  APP_DEFAULTS,
  BROWSER_CHOICES,
  PRESENT_LAYOUTS,
  devService,
  presentService,
  refuseInAgentSession,
  serveService,
} from '@pnyx/app';
import type { BuildEvent, DevInput, Res, ServeInfo, WindowRequest } from '@pnyx/app';
import { CLI_DEFAULTS } from '../../config/defaults';
import {
  choiceFlag,
  deckPath,
  outputDir,
  pairFlag,
  pathFlag,
  portFlag,
  say,
  stageFlags,
} from '../common';
import { createDevScreen } from '../../screen/dev-screen';
import type { DevScreen } from '../../screen/dev-screen';
import type { Key } from '../../wizard/types';
import type { CommandContext, Handler, Output } from '../types';

function infoOutput(info: ServeInfo): Output {
  const lines = [
    say('serveDeck', { url: info.deckUrl }),
    say('servePresenter', { url: info.presenterUrl }),
  ];
  if (info.clickerUrl !== undefined) {
    lines.push(say('serveClicker', { url: info.clickerUrl }), ...info.qr);
  }
  if (info.lan) lines.push(say('serveLanWarning'));
  return { data: { ...info }, lines };
}

/**
 * The live screen when a person watches: stdout and stderr are a terminal and no JSON is asked
 * for. Keys are read only where a question could be asked too, so scripts and agents never block.
 */
function screenFor(ctx: CommandContext, detail: string): DevScreen | undefined {
  const { caps } = ctx.term;
  if (ctx.json || !caps.out.tty || !caps.err.tty) return undefined;
  const io = ctx.deps.wizard?.io;
  const keys =
    io !== undefined && caps.keys && ctx.deps.system.interactive() && !ctx.flag('no-input')
      ? (onKey: (k: Key) => void) => io.readKeys(onKey, () => undefined)
      : undefined;
  const opener = ctx.deps.opener;
  return createDevScreen({
    term: ctx.term,
    title: `${APP_DEFAULTS.bin} ${ctx.command}`,
    detail,
    open: opener === undefined ? undefined : (url) => opener.open(url),
    keys,
    quit: () => ctx.term.host.tty?.quit(),
  });
}

/** The callbacks of a served deck: the screen on a terminal, the plain lines otherwise. */
function callbacks(ctx: CommandContext, screen: DevScreen | undefined) {
  if (screen === undefined)
    return {
      announce: (info: ServeInfo) => {
        ctx.announce(infoOutput(info));
      },
      report: (text: string, bad: boolean) => {
        ctx.deps.log[bad ? 'warn' : 'step'](text);
      },
    };
  return {
    announce: (info: ServeInfo) => {
      screen.announce(info);
    },
    report: (text: string, bad: boolean) => {
      screen.report(text, bad);
    },
    built: (event: BuildEvent) => {
      screen.built(event);
    },
  };
}

/** The input that `dev` and `present` share: the deck, the folders, the port and the callbacks. */
function devInput(ctx: CommandContext, open: boolean, screen?: DevScreen): Res<DevInput> {
  const deck = deckPath(ctx);
  const port = portFlag(ctx);
  if (!deck.ok) return deck;
  const output = pathFlag(ctx, 'output', outputDir(ctx, deck.value));
  if (!output.ok) return output;
  if (!port.ok) return port;
  const host = choiceFlag(ctx, 'host', CLI_DEFAULTS.hosts, APP_DEFAULTS.server.host);
  if (!host.ok) return host;
  const stage = stageFlags(ctx);
  if (!stage.ok) return stage;
  return ok({
    deck: deck.value,
    output: output.value,
    theme: ctx.str('theme') ?? ctx.settings.theme,
    ...stage.value,
    port: port.value,
    host: host.value,
    open,
    lint: !ctx.flag('no-lint') && ctx.settings.lint,
    signal: ctx.signal,
    ...callbacks(ctx, screen),
  });
}

/** Runs a served command with its screen, and always gives the terminal back. */
async function withScreen<T>(screen: DevScreen | undefined, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } finally {
    screen?.close();
  }
}

export const dev: Handler = async (ctx) => {
  const deck = deckPath(ctx);
  const screen = screenFor(ctx, deck.ok ? deck.value : '');
  const input = devInput(ctx, ctx.flag('open'), screen);
  if (!input.ok) return input;
  const result = await withScreen(screen, () => devService(ctx.deps, input.value));
  return result.ok ? ok({ data: { stopped: true }, lines: [] }) : result;
};

/** The window options of `present`. The host of the deck window is always the loopback address. */
function windowRequest(ctx: CommandContext): Res<WindowRequest> {
  const browser = choiceFlag(ctx, 'browser', BROWSER_CHOICES, 'auto');
  const profile = choiceFlag(ctx, 'profile', ['temp', 'none'] as const, 'temp');
  const position = pairFlag(ctx, 'position', { min: -32_768, max: 32_768 });
  const size = pairFlag(ctx, 'size', { min: 1, max: 32_768 });
  if (!browser.ok) return browser;
  if (!profile.ok) return profile;
  if (!position.ok) return position;
  if (!size.ok) return size;
  return ok({
    browser: browser.value,
    browserPath: ctx.str('browser-path'),
    profile: profile.value,
    fullscreen: ctx.flag('fullscreen'),
    position:
      position.value === undefined ? undefined : { x: position.value[0], y: position.value[1] },
    size: size.value === undefined ? undefined : { width: size.value[0], height: size.value[1] },
  });
}

/** The `--layout` choice, or nothing when the flag is absent. */
function presentLayout(ctx: CommandContext): Res<string | undefined> {
  if (ctx.str('layout') === undefined) return ok(undefined);
  return choiceFlag(ctx, 'layout', PRESENT_LAYOUTS, PRESENT_LAYOUTS[0]);
}

export const present: Handler = async (ctx) => {
  // A window opens on the person's screen, so an agent must ask the person to run it.
  const guard = refuseInAgentSession((n) => ctx.deps.system.env(n), 'present');
  if (!guard.ok) return guard;
  const deck = deckPath(ctx);
  const screen = screenFor(ctx, deck.ok ? deck.value : '');
  const input = devInput(ctx, !ctx.flag('no-speaker'), screen);
  const window = windowRequest(ctx);
  const layout = presentLayout(ctx);
  if (!input.ok) return input;
  if (!window.ok) return window;
  if (!layout.ok) return layout;
  const result = await withScreen(screen, () =>
    presentService(ctx.deps, {
      ...input.value,
      ...(layout.value === undefined ? {} : { layout: layout.value }),
      window: window.value,
    }),
  );
  return result.ok ? ok({ data: { stopped: true }, lines: [] }) : result;
};

export const serve: Handler = async (ctx) => {
  const rel = ctx.rel(ctx.arg(0));
  const port = portFlag(ctx);
  if (!rel.ok) return rel;
  if (!port.ok) return port;
  const dir = rel.value ?? ctx.settings.output;
  const screen = screenFor(ctx, dir);
  const result = await withScreen(screen, () =>
    serveService(ctx.deps, {
      dir,
      port: port.value,
      lan: ctx.flag('lan') || ctx.settings.lan,
      signal: ctx.signal,
      announce: callbacks(ctx, screen).announce,
    }),
  );
  return result.ok ? ok({ data: { stopped: true }, lines: [] }) : result;
};
