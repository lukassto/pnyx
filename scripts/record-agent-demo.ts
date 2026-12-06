// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Records the README animation of the "Talk to your deck" scene from the built site (site/dist).
// The scene is a pure function of time and exposes `window.pnyxScene.seek(ms)`, so every frame is
// a screenshot at a scripted point in time. Nothing depends on a clock.
//
//   node scripts/record-agent-demo.ts                writes assets/agent-demo.webp and assets/agent-demo-static.png
//   options: --out <dir>  --url <site url, instead of serving site/dist>  --fps <n>  --lossy <q>  --keep <frames dir>
//
// Run `pnpm --filter pnyx-site build` first. The checks and the encoding are in assemble_demo.py.
/// <reference lib="dom" />
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, type Page, chromium } from '@playwright/test';
import { SITE } from '../site/src/config/site.ts';
import { DEMO } from './demo-config.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const OUT_DIR = resolve(option('out') ?? join(root, 'assets'));
const FPS = Number(option('fps') ?? 10);
const LOSSY = option('lossy') ?? '78';
const SIZE_BUDGET_KB = 800;
/** CSS pixels around the scene. */
const MARGIN = 24;
const SCENE_WIDTH = 1104;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
};

/** A static file server for the built site, so the recording needs no running preview. */
function serve(dist: string): Promise<{ url: string; close: () => void }> {
  const server = createServer((req, res) => {
    void (async () => {
      const path = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
      const rel = path.startsWith(SITE.base) ? path.slice(SITE.base.length) : path;
      let file = normalize(join(dist, rel));
      if (!file.startsWith(dist + sep) && file !== dist) {
        res.writeHead(403).end();
        return;
      }
      if (path.endsWith('/')) file = join(file, 'index.html');
      try {
        res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
        res.end(await readFile(file));
      } catch {
        res.writeHead(404).end('not found');
      }
    })();
  });
  return new Promise((resolveServer) => {
    server.listen(0, DEMO.host, () => {
      const { port } = server.address() as AddressInfo;
      resolveServer({
        url: `http://${DEMO.host}:${port}${SITE.base}`,
        close: () => {
          server.close();
        },
      });
    });
  });
}

/** Leaves only the scene on the page, pinned to a fixed box. */
const STAGE_CSS = `
  html, body { background: ${DEMO.pageBackground} !important; overflow: hidden !important; }
  talk-scene { position: fixed !important; left: ${MARGIN}px; top: ${MARGIN}px; width: ${SCENE_WIDTH}px; margin: 0 !important; }
  talk-scene .tk-bar { display: none !important; }
`;

interface Scene {
  loop: number;
  total: number;
  seek: (m: number) => Promise<void>;
  still: (on: boolean) => void;
}
interface Clip {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Hides everything but the scene and returns the box to shoot. */
async function prepareStage(page: Page, url: string): Promise<{ clip: Clip; gridBottom: number }> {
  await page.goto(`${url}/?t=0&loop`, { waitUntil: 'load' });
  await page.waitForSelector('talk-scene[data-ready="true"]', { timeout: 60_000 });
  await page.addStyleTag({ content: STAGE_CSS });
  await page.evaluate(() => {
    let node: HTMLElement | null = document.querySelector('talk-scene');
    while (node && node !== document.body) {
      for (const sibling of node.parentElement?.children ?? [])
        if (sibling !== node && sibling instanceof HTMLElement) sibling.style.display = 'none';
      node = node.parentElement;
    }
    document.documentElement.dataset.platform = 'mac';
  });
  await page.evaluate(() => document.fonts.ready);
  const grid = await page.locator('talk-scene .tk-grid').boundingBox();
  if (!grid) throw new Error('the scene has no box');
  const clip = {
    x: 0,
    y: 0,
    width: SCENE_WIDTH + 2 * MARGIN,
    height: Math.ceil(grid.y + grid.height + MARGIN),
  };
  await page.setViewportSize({ width: clip.width, height: clip.height });
  return { clip, gridBottom: Math.ceil(grid.y + grid.height) };
}

/** One screenshot per frame time, the scene seeked to that point so no clock is involved. */
async function shootFrames(page: Page, dir: string, clip: Clip, loop: number) {
  const times: number[] = [];
  for (let index = 0; (index * 1000) / FPS < loop; index += 1)
    times.push(Math.round((index * 1000) / FPS));
  times.push(loop);
  const frames: { file: string; at: number }[] = [];
  for (const [index, at] of times.entries()) {
    await page.evaluate((ms) => (window as unknown as { pnyxScene: Scene }).pnyxScene.seek(ms), at);
    const file = `f-${String(index).padStart(4, '0')}.png`;
    await page.screenshot({ path: join(dir, file), clip, animations: 'allow', caret: 'initial' });
    frames.push({ file, at });
  }
  return frames;
}

/** The still for reduced motion: the finished picture without a blinking caret and without the loop fade. */
async function shootPoster(page: Page, dir: string, clip: Clip, total: number): Promise<void> {
  await page.evaluate((ms) => {
    const scene = (window as unknown as { pnyxScene: Scene }).pnyxScene;
    scene.still(true);
    return scene.seek(ms);
  }, total);
  await page.screenshot({ path: join(dir, 'poster.png'), clip, animations: 'allow' });
}

/** Hands the frames to assemble_demo.py, which checks the budget and encodes. */
function assemble(manifest: string): void {
  mkdirSync(OUT_DIR, { recursive: true });
  const run = spawnSync(
    'python3',
    [
      '-I',
      join(root, 'scripts', 'assemble_demo.py'),
      manifest,
      join(OUT_DIR, 'agent-demo.webp'),
      join(OUT_DIR, 'agent-demo-static.png'),
      '--lossy',
      LOSSY,
    ],
    { encoding: 'utf8' },
  );
  process.stderr.write(run.stderr);
  if (run.status !== 0) throw new Error('assemble_demo.py rejected the recording');
  console.log((JSON.parse(run.stdout) as { log: string }).log);
}

async function record(site: { url: string }, dir: string, browser: Browser): Promise<void> {
  const context = await browser.newContext({
    viewport: { width: SCENE_WIDTH + 2 * MARGIN, height: 800 },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  const { clip, gridBottom } = await prepareStage(page, site.url);
  const scene = (): Promise<Scene> =>
    page.evaluate(() => (window as unknown as { pnyxScene: Scene }).pnyxScene);
  const { loop, total } = await scene();
  const frames = await shootFrames(page, dir, clip, loop);
  await shootPoster(page, dir, clip, total);
  await context.close();
  // The panels cast a faint shadow a few pixels outside their box.
  const union = [MARGIN - 4, MARGIN - 4, MARGIN + SCENE_WIDTH + 4, gridBottom + 4];
  const manifest = join(dir, 'manifest.json');
  writeFileSync(
    manifest,
    JSON.stringify({
      frames,
      durationMs: loop,
      union,
      poster: 'poster.png',
      budgetKb: SIZE_BUDGET_KB,
    }),
  );
  assemble(manifest);
}

async function main(): Promise<void> {
  const dist = join(root, 'site', 'dist');
  const external = option('url');
  if (!external && !existsSync(join(dist, 'index.html')))
    throw new Error('site/dist is missing: run `pnpm --filter pnyx-site build` first');
  const site = external
    ? { url: external.replace(/\/$/, ''), close: () => undefined }
    : await serve(dist);
  const dir = option('keep')
    ? resolve(option('keep')!)
    : mkdtempSync(join(tmpdir(), 'pnyx-agent-demo-'));
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  try {
    await record(site, dir, browser);
  } finally {
    await browser.close();
    site.close();
    if (!option('keep')) rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
