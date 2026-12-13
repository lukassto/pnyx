import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeFixture } from './helpers/runtime-fixture';
import { dismissHint } from './helpers/speaker';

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
  await dismissHint(page);
  const card = (kind: string) => page.locator(`.pnx-ui-cue-card[data-cue="${kind}"]`);
  const colour = (kind: string) => card(kind).locator('.lab').evaluate((el) => getComputedStyle(el).color);
  await expect(card('do').locator('.lab')).toHaveText('Do');
  await expect(card('do').locator('.tx')).toHaveText('Switch to the demo.');
  await expect(card('point').locator('.lab b')).toHaveText('2');
  await expect(card('pause').locator('.lab b')).toHaveText('5s');
  const colours = [await colour('do'), await colour('ask'), await colour('point'), await colour('pause')];
  expect(new Set(colours).size).toBe(4);
  const plain = await page.locator('.pnx-ui-notes-body p').first().evaluate((el) => getComputedStyle(el).color);
  expect(colours).not.toContain(plain);
});
