import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';

const CUES = [
  '<p>Say the first point.</p>',
  '<p class="pnx-cue pnx-cue-do"><span class="pnx-cue-label"></span><span class="pnx-cue-text">Switch to the demo.</span></p>',
  '<p class="pnx-cue pnx-cue-ask"><span class="pnx-cue-label"></span><span class="pnx-cue-text">Who has tried it?</span></p>',
  '<p class="pnx-cue pnx-cue-point"><span class="pnx-cue-label">2</span><span class="pnx-cue-text">Show the second item.</span></p>',
  '<p class="pnx-cue pnx-cue-pause"><span class="pnx-cue-label">5s</span></p>',
].join('');

test('the speaker page shows each cue kind in its own colour with a label', async ({ browser }) => {
  const urls = writeFixture(mkdtempSync(join(tmpdir(), 'pnx-cues-')), {
    notesHtml: (i) => (i === 0 ? CUES : '<p>Plain.</p>'),
  });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(urls.notes);
  await page.getByRole('button', { name: 'Got it' }).click();
  const colour = (kind: string) =>
    page.locator(`.pnx-cue-${kind} .pnx-cue-text, .pnx-cue-${kind} .pnx-cue-label`).first().evaluate((el) => getComputedStyle(el).color);
  await expect(page.locator('.pnx-cue-do .pnx-cue-label')).toHaveText('Do');
  await expect(page.locator('.pnx-cue-point .pnx-cue-label')).toHaveText('Point 2');
  await expect(page.locator('.pnx-cue-pause .pnx-cue-label')).toHaveText('Pause 5s');
  const colours = [await colour('do'), await colour('ask'), await colour('point'), await colour('pause')];
  expect(new Set(colours).size).toBe(4);
  const plain = await page.locator('.pnx-notes-body p:not(.pnx-cue)').first().evaluate((el) => getComputedStyle(el).color);
  expect(colours).not.toContain(plain);
});
