import type { Page } from '@playwright/test';

/** Resolves after two paints, so queued events and the next frame have run. An event, not a delay. */
export const settle = (page: Page): Promise<void> =>
  page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );

/** Resolves when every running animation and view transition of the page has finished. */
export const idle = (page: Page): Promise<void> =>
  page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)));
  });
