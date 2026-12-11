import type { Locator, Page } from '@playwright/test';

/** Choose a view of the speaker page. The view switcher sits in the View tab of the Layout window. */
export async function showView(page: Page, view: 'Deck' | 'Presenter' | 'Split'): Promise<void> {
  const menu = page.getByRole('button', { name: 'Layout', exact: true });
  if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
  await page.locator('.pnx-layouts').getByRole('tab', { name: 'View' }).click();
  await page.locator(`.pnx-seg[data-view="${view.toLowerCase()}"]`).click();
}

/** Open a tab of the settings by the name of its section. */
export async function showTab(page: Page, name: string): Promise<void> {
  await page.locator('.pnx-settings').getByRole('tab', { name, exact: true }).click();
}

/** Turn the on and off switch of a settings row to the value given. */
export async function setSwitch(row: Locator, value: 'On' | 'Off'): Promise<void> {
  const toggle = row.getByRole('switch');
  if ((await toggle.getAttribute('aria-checked')) !== String(value === 'On')) await toggle.click();
}
