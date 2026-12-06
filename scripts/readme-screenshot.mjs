// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Renders examples/talk-30min with the built CLI and writes assets/deck-and-speaker.webp: the deck
// page next to the speaker page. Needs `pnpm build` and Playwright with Chromium.
//   node scripts/readme-screenshot.mjs
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const work = mkdtempSync(join(tmpdir(), 'pnyx-shot-'));
try {
  cpSync(join(root, 'examples/talk-30min'), work, { recursive: true });
  const build = spawnSync(process.execPath, [join(root, 'packages/cli/dist/bin.js'), 'build'], {
    cwd: work,
    encoding: 'utf8',
  });
  if (build.status !== 0) throw new Error(build.stderr);
  const browser = await chromium.launch();
  const shoot = async (file, name, width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.goto(`file://${work}/dist/${file}#3`);
    await page.waitForTimeout(800);
    const gotIt = page.getByRole('button', { name: 'Got it' });
    if (await gotIt.count()) await gotIt.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(work, name) });
    await page.close();
  };
  await shoot('index.html', 'deck.png', 1280, 800);
  await shoot('notes.html', 'notes.png', 1280, 800);
  await browser.close();
  const py = `
from PIL import Image
a=Image.open('deck.png').convert('RGB'); b=Image.open('notes.png').convert('RGB')
k=0.75; a=a.resize((int(a.width*k),int(a.height*k)),Image.LANCZOS); b=b.resize((int(b.width*k),int(b.height*k)),Image.LANCZOS)
gap=16; w=a.width+b.width+gap
im=Image.new('RGB',(w,a.height),(14,14,17)); im.paste(a,(0,0)); im.paste(b,(a.width+gap,0))
im.save(${JSON.stringify(join(root, 'assets/deck-and-speaker.webp'))},'WEBP',quality=80,method=6)
`;
  const r = spawnSync('python3', ['-I', '-c', py], { cwd: work, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr);
} finally {
  rmSync(work, { recursive: true, force: true });
}
