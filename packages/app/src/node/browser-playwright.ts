// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { existsSync } from 'node:fs';
import { fail, ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith, problem } from '../errors';
import type { BrowserPort, BrowserSession, PageHandle } from '../ports';
import { defaultImporter, tryImport } from './module-loader';
import type { Importer } from './module-loader';

interface PwPage {
  goto(url: string, options: { waitUntil: 'load'; timeout: number }): Promise<unknown>;
  evaluate(expression: string): Promise<unknown>;
  waitForTimeout(ms: number): Promise<void>;
  screenshot(options: { type: 'png' | 'jpeg'; quality?: number }): Promise<Uint8Array>;
  emulateMedia(options: { media: 'screen' | 'print' }): Promise<void>;
  pdf(options: {
    preferCSSPageSize: boolean;
    printBackground: boolean;
    pageRanges?: string;
  }): Promise<Uint8Array>;
  close(): Promise<void>;
}
interface PwContext {
  newPage(): Promise<PwPage>;
}
interface PwBrowser {
  newContext(options: {
    viewport: { width: number; height: number };
    deviceScaleFactor: number;
    acceptDownloads: boolean;
  }): Promise<PwContext>;
  close(): Promise<void>;
}
interface PwModule {
  chromium: { launch(): Promise<PwBrowser>; executablePath(): string };
}

const SETTLE =
  'document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)))).then(() => true)';

function wrap(page: PwPage): PageHandle {
  return {
    goto: async (url) => {
      await page.goto(url, {
        waitUntil: 'load',
        timeout: APP_DEFAULTS.browser.navigationTimeoutMs,
      });
    },
    settle: async () => {
      await page.evaluate(SETTLE);
      await page.waitForTimeout(APP_DEFAULTS.browser.settleMs);
    },
    screenshot: (options) =>
      page.screenshot({
        type: options?.format ?? 'png',
        ...(options?.format === 'jpeg' && options.quality !== undefined
          ? { quality: options.quality }
          : {}),
      }),
    pdf: async ({ screen, pages }) => {
      await page.emulateMedia({ media: screen ? 'screen' : 'print' });
      return page.pdf({
        preferCSSPageSize: true,
        printBackground: true,
        ...(pages === undefined ? {} : { pageRanges: pages }),
      });
    },
    evaluate: async <T>(expression: string) => (await page.evaluate(expression)) as T,
    close: () => page.close(),
  };
}

/** Browser port over Playwright. The package is loaded on first use, so the CLI works without it. */
export function createPlaywrightBrowser(importer: Importer = defaultImporter): BrowserPort {
  return {
    async launch() {
      const pw = await tryImport<PwModule>(importer, 'playwright-core');
      if (pw === undefined) return failWith('E_CLI_DEP_PLAYWRIGHT');
      try {
        const browser = await pw.chromium.launch();
        const session: BrowserSession = {
          async newPage(size) {
            const context = await browser.newContext({
              viewport: { width: size.width, height: size.height },
              deviceScaleFactor: 1,
              acceptDownloads: false,
            });
            return wrap(await context.newPage());
          },
          close: () => browser.close(),
        };
        return ok(session);
      } catch (error) {
        const detail =
          error instanceof Error ? (error.message.split('\n')[0] ?? '') : String(error);
        return fail([problem('E_CLI_DEP_BROWSER', { detail })]);
      }
    },
    async probe() {
      const pw = await tryImport<PwModule>(importer, 'playwright-core');
      if (pw === undefined) return { playwright: false, chromium: false, detail: '' };
      try {
        const path = pw.chromium.executablePath();
        return { playwright: true, chromium: existsSync(path), detail: path };
      } catch (error) {
        return { playwright: true, chromium: false, detail: String(error) };
      }
    },
  };
}
