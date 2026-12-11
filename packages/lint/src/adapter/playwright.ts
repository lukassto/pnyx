// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Browser, BrowserType, Page } from 'playwright-core';
import { THRESHOLDS } from '../config/thresholds';
import { BrowserUnavailableError } from './ports';
import type { BrowserPort, OpenOptions, PageSession } from './ports';

interface PlaywrightModule {
  readonly chromium: BrowserType;
}

export interface PlaywrightOptions {
  /** Loads the Playwright module. Default: a dynamic import of `playwright-core`. */
  readonly load?: () => Promise<PlaywrightModule>;
  /** Variables of the environment, for `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` and `PLAYWRIGHT_CHROMIUM_CHANNEL`. */
  readonly env?: Readonly<Record<string, string | undefined>>;
}

// The caret of a typing label is a border, but it belongs to the text, not to the background.
const HIDE_TEXT = `*,*::before,*::after{color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:none !important;caret-color:transparent !important}svg text,svg tspan{fill:transparent !important;stroke:transparent !important}.pnx-sc-type{border-right-color:transparent !important}`;
// The slide visibility fades in after 0.38 s. Measuring before that sees hidden text, so every
// transition and animation ends at once.
const NO_MOTION = `*,*::before,*::after{transition:none !important;animation:none !important}`;
const CSP_BLOCK = /Content Security Policy|Refused to/i;

async function loadDefault(): Promise<PlaywrightModule> {
  try {
    return await import('playwright-core');
  } catch {
    throw new BrowserUnavailableError(
      'Playwright is not installed. Run "npm install -D playwright-core" and "npx playwright install chromium".',
    );
  }
}

function session(page: Page): PageSession {
  const failures: string[] = [];
  page.on('requestfailed', (request) => {
    if (request.resourceType() !== 'image') failures.push(request.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && CSP_BLOCK.test(message.text())) failures.push(message.text());
  });
  return {
    evaluate: <T>(source: string) => page.evaluate<T>(source),
    async screenshot(slideId, { hideText }) {
      const handle = hideText ? await page.addStyleTag({ content: HIDE_TEXT }) : undefined;
      try {
        return await page.locator(`[id="s-${slideId}"]`).screenshot({
          animations: 'disabled',
          caret: 'hide',
          scale: 'css',
        });
      } finally {
        await handle?.evaluate((node) => {
          (node as Element).remove();
        });
      }
    },
    failures: () => failures,
    close: () => page.close(),
  };
}

/** Chromium through Playwright, started on first use. Playwright stays an optional peer dependency. */
export function createPlaywrightPort(options: PlaywrightOptions = {}): BrowserPort {
  const env = options.env ?? {};
  // One launch, shared by pages that open at the same time: the lint measures several windows at once.
  let launching: Promise<Browser> | undefined;
  const launch = async (): Promise<Browser> => {
    const { chromium } = await (options.load ?? loadDefault)();
    const executablePath = env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    const channel = env.PLAYWRIGHT_CHROMIUM_CHANNEL;
    try {
      return await chromium.launch({
        ...(executablePath === undefined || executablePath === '' ? {} : { executablePath }),
        ...(channel === undefined || channel === '' ? {} : { channel }),
      });
    } catch (error) {
      throw new BrowserUnavailableError(
        `${error instanceof Error ? (error.message.split('\n')[0] ?? '') : 'launch failed'}. Run "npx playwright install chromium".`,
      );
    }
  };
  const start = (): Promise<Browser> => {
    launching ??= launch().catch((error: unknown) => {
      launching = undefined;
      throw error;
    });
    return launching;
  };
  return {
    async open(url: string, open: OpenOptions): Promise<PageSession> {
      const context = await (
        await start()
      ).newContext({
        viewport: open.viewport,
        deviceScaleFactor: THRESHOLDS.stage.deviceScaleFactor,
        reducedMotion: open.reducedMotion ? 'reduce' : 'no-preference',
        colorScheme: 'light',
        locale: 'en-US',
        timezoneId: 'UTC',
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      await page.goto(url, { waitUntil: 'load' });
      if (open.freeze) await page.addStyleTag({ content: NO_MOTION });
      return { ...session(page), close: () => context.close() };
    },
    async close() {
      const running = launching;
      launching = undefined;
      if (running !== undefined) await (await running.catch(() => undefined))?.close();
    },
  };
}
