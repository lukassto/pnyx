import type { Locator, Page } from '@playwright/test';

/** Dismiss the first-use timer hint of the speaker page when it shows. */
export async function dismissHint(page: Page): Promise<void> {
  await page
    .getByRole('button', { name: 'Got it' })
    .click({ timeout: 2000 })
    .catch(() => undefined);
}

/** The text of the newest toast of the speaker page. */
export function lastToast(page: Page): Locator {
  return page.locator('.pnx-ui-toast > span').last();
}

/** The button of the newest toast of the speaker page: Undo or its action. */
export function toastButton(page: Page): Locator {
  return page.locator('.pnx-ui-toast').last().locator('button').first();
}

/** Open the settings of the speaker page on a tab, by the name in its sidebar. */
export async function showTab(page: Page, name: string): Promise<void> {
  if (!(await page.locator('.pnx-ui-ovl.open .pnx-ui-modal.settings').isVisible()))
    await page.locator('.pnx-ui-bar [data-bid="settings"]').click();
  await page.locator('.pnx-ui-snav .pnx-ui-navb', { hasText: name }).first().click();
}

/** The settings row of a setting id. */
export function settingRow(page: Page, id: string): Locator {
  return page.locator(`.pnx-ui-srowset[data-id="${id}"]`);
}

/** Reset a settings row with its reset control, which shows while the pointer is on a changed row. */
export async function resetRow(row: Locator): Promise<void> {
  await row.hover();
  await row.locator('.pnx-ui-rst').click();
}

/** Turn the on and off switch of a settings row to the value given. */
export async function setSwitch(row: Locator, value: 'On' | 'Off'): Promise<void> {
  const toggle = row.getByRole('switch');
  if ((await toggle.getAttribute('aria-checked')) !== String(value === 'On')) await toggle.click();
}

/** Run a command of the palette by typing its name. */
export async function runCommand(page: Page, text: string): Promise<void> {
  await page.keyboard.press('Control+k');
  await page.locator('.pnx-ui-ovl.open input').fill(text);
  await page.keyboard.press('Enter');
}
