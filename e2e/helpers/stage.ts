import type { Page } from '@playwright/test';

/** A point inside the current slide's preview stage, given as fractions of its width and height. */
export const stagePoint = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};
