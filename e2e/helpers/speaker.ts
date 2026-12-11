import type { Locator, Page } from '@playwright/test';

/** Choose a view of the speaker page. The view switcher sits in the layout menu of the top bar. */
export async function showView(page: Page, view: 'Deck' | 'Presenter' | 'Split'): Promise<void> {
  const menu = page.getByRole('button', { name: 'Layout', exact: true });
  if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
  await page.locator(`.pnx-seg[data-view="${view.toLowerCase()}"]`).click();
}

/** Turn the on and off switch of a settings row to the value given. */
export async function setSwitch(row: Locator, value: 'On' | 'Off'): Promise<void> {
  const toggle = row.getByRole('switch');
  if ((await toggle.getAttribute('aria-checked')) !== String(value === 'On')) await toggle.click();
}
