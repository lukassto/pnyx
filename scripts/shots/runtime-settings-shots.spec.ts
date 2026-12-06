// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Page, test } from '@playwright/test';
import { type Scheme, writeFixture } from '../../e2e/helpers/runtime-fixture';

const OUT = process.env.PNYX_SHOTS ?? join(tmpdir(), 'pnyx-shots');

// Screenshots of the settings popover and of the deck under several looks. Set PNYX_SHOTS to run it.
const at = async (page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> => {
  const box = (await page.locator('.pnx-preview-current .pnx-stage').boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
};

const open = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('.pnx-settings').waitFor();
  await page.waitForTimeout(250);
};

for (const scheme of ['light', 'dark'] as Scheme[]) {
  test(`settings popover ${scheme}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-set-${scheme}-`)), { scheme });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const notes = await ctx.newPage();
    await notes.goto(urls.notes);
    await notes.getByRole('button', { name: 'Got it' }).click();
    await open(notes);
    await notes.screenshot({ path: join(OUT, `popover-${scheme}.png`) });
    // Every More open and no height limit, in a tall window, to see the whole list.
    await notes.setViewportSize({ width: 1440, height: 2300 });
    await notes
      .locator('.pnx-settings details')
      .evaluateAll((all) => all.forEach((d) => d.setAttribute('open', '')));
    await notes.locator('.pnx-settings').evaluate((el) => (el.style.maxHeight = 'none'));
    await notes.waitForTimeout(150);
    await notes
      .locator('.pnx-settings')
      .screenshot({ path: join(OUT, `popover-more-${scheme}.png`) });
    const phone = await ctx.newPage();
    await phone.setViewportSize({ width: 390, height: 800 });
    await phone.goto(urls.notes);
    await open(phone);
    await phone.screenshot({ path: join(OUT, `popover-mobile-${scheme}.png`) });
    await ctx.close();
  });
}

const looks: Record<string, () => Record<string, string>> = {
  a: () => ({
    markColor: 'blue',
    pinSize: 'large',
    boxFill: 'medium',
    laserColor: 'bad',
    laserSize: 'xl',
    laserTrail: 'long',
  }),
  b: () => ({
    markColor: '#16a34a',
    pinSize: 'small',
    markNumbers: 'off',
    boxWidth: 'bold',
    progressBar: 'off',
    slideCounter: 'off',
    penColor1: 'blue',
    penWidth: 'thick',
  }),
  c: () => ({
    markColor: 'orange',
    boxFill: 'none',
    pointerStyle: 'ring',
    pointerTone: 'magenta',
    pointerSize: 'xl',
    pointerTrail: 'on',
    hlWidth: 'thick',
    hlOpacity: 'strong',
  }),
};

for (const [name, look] of Object.entries(looks)) {
  test(`deck look ${name}`, async ({ browser }) => {
    test.skip(!process.env.PNYX_SHOTS, 'set PNYX_SHOTS to take screenshots');
    const urls = writeFixture(mkdtempSync(join(tmpdir(), `pnx-look-${name}-`)), {
      scheme: 'light',
    });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } });
    const deck = await ctx.newPage();
    const notes = await ctx.newPage();
    await deck.goto(urls.deck);
    await notes.goto(urls.notes);
    await notes.getByRole('button', { name: 'Got it' }).click();
    await notes.keyboard.press('ArrowRight');
    await notes.keyboard.press('ArrowRight');
    for (const [k, v] of Object.entries(look())) {
      const key = `pnyx:${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
      await notes.evaluate(([a, b]) => localStorage.setItem(a!, b!), [key, v]);
    }
    await notes.reload();
    await notes.keyboard.press('m');
    const a = await at(notes, 0.2, 0.3);
    await notes.mouse.move(a.x, a.y);
    await notes.mouse.down();
    await notes.mouse.up();
    const b = await at(notes, 0.45, 0.45);
    const c = await at(notes, 0.8, 0.8);
    await notes.mouse.move(b.x, b.y);
    await notes.mouse.down();
    await notes.mouse.move(c.x, c.y, { steps: 6 });
    await notes.mouse.up();
    await notes.keyboard.press('d');
    await notes.mouse.move(b.x, a.y);
    await notes.mouse.down();
    await notes.mouse.move(c.x, a.y + 30, { steps: 10 });
    await notes.mouse.up();
    if (name === 'a') {
      await notes.keyboard.press('l');
      for (const f of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) {
        const p = await at(notes, f, 0.6);
        await notes.mouse.move(p.x, p.y);
        await notes.waitForTimeout(40);
      }
    }
    if (name === 'c') {
      await notes.keyboard.press('h');
      await notes.mouse.move(b.x, c.y);
      await notes.mouse.down();
      await notes.mouse.move(c.x, c.y, { steps: 8 });
      await notes.mouse.up();
      await notes.keyboard.press('p');
      for (const f of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7]) {
        const p = await at(notes, f, 0.2);
        await notes.mouse.move(p.x, p.y);
        await notes.waitForTimeout(40);
      }
    }
    await notes.waitForTimeout(200);
    await deck.screenshot({ path: join(OUT, `look-${name}-deck.png`) });
    await ctx.close();
  });
}
