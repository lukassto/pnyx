# Lint a deck

The browser lint renders a deck in Chromium and reports what a schema cannot see: overflow, small type, low contrast, lone words on the last line, blurry images and more. The [lint rules reference](../reference/lint-rules.md) lists every rule.

## Install the browser

The lint needs the package `@pnyx/lint` and Playwright, which are optional dependencies.

1. Run `npm install -D @pnyx/lint playwright-core`.
2. Run `npx playwright install chromium`.

To use a browser that is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its binary, or `PLAYWRIGHT_CHROMIUM_CHANNEL` to `chrome`.

## Lint from the command line

```sh
npx @pnyx/cli lint
```

`lint` runs the deck checks and, when the browser lint is installed, the browser lint. `dev` and `present` run it on every rebuild, and `--no-lint` or `PNYX_LINT=false` turns that off. See the [CLI reference](../reference/cli.md#lint). A deck on the `fill` stage is measured at three window sizes, and a finding names the sizes it came up at, see the [stage reference](../reference/stage.md#lint).

## Lint from code

```ts
import { createBrowserLint, createNodeFs, createPlaywrightPort } from '@pnyx/lint';

const browser = createPlaywrightPort({ env: process.env });
const lint = createBrowserLint({ browser, fs: createNodeFs() });

const result = await lint.lintDeck(output, { assets });
await browser.close();
if (result.ok) console.log(result.value.errors, result.value.warnings);
```

`output` is the result of `renderDeck`. `assets` holds the image files that the deck uses, so images load. The report has `findings`, each with the issue fields (`code`, `severity`, `message`, `fix`, `slide`) plus `rule`, `slideId`, `selector`, `measured` and `limit`.

## Read a finding

A finding says which slide, which element, what was measured and what the limit is. Fix errors first. Warnings are advice. Pass `skip: ['fill']` to leave a rule out for one run.

Fix the content, not the type: split the slide, shorten the text, or move detail into the notes. A finding about a short label, tag or header cell comes with a hint of its own, such as moving it inward or raising it to 22 px, because shortening a label does not help.

To exempt one element, put `aria-hidden="true"` on it or on a parent. Decoration such as a watermark or a page tag is then left out of the text rules. There is no other waiver per element. The `skip` option leaves a rule out for one run, see the [lint rules reference](../reference/lint-rules.md#waivers).

## Take screenshots

```ts
const shots = await lint.screenshotSlides(output, { slides: [1, 2], scale: 0.5, cap: 6, assets });
```

Each shot is a PNG at the stage size times `scale`. Slides beyond `cap` come back in `skipped`, so one call cannot render a whole deck by accident. `composeSheet(pngs, { columns, cellWidth })` puts the shots on a contact sheet.

## What the lint cannot do

It does not judge whether the content is true, or whether the story works. Tags in the reference mark which rules are `deterministic`, which need a `browser` and which would need an `llm`.
