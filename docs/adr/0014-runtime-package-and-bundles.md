# 0014: The runtime ships as strings built from vanilla TypeScript

Status: Accepted

## Context

The deck page and the speaker page need browser code that works from `file://`, under a strict content security policy, with no network and no framework. The renderer must be able to inline that code into a single file and hash it for the policy. The renderer itself must not touch the DOM or the file system.

## Decision

`@pnyx/runtime` is vanilla TypeScript without runtime dependencies. tsdown builds two self-contained IIFE bundles, one per page, and a small script (`scripts/emit-strings.mjs`) writes them, together with the minified chrome stylesheet, into `src/generated/bundles.ts` as string constants. The package entry exports `DECK_RUNTIME_JS`, `NOTES_RUNTIME_JS` and `CHROME_CSS` plus the pure helpers and `uiMessages`. The renderer imports only those strings.

The code is layered. Pure logic (`src/logic`) has no DOM. The glue (`src/dom`, `src/deck`, `src/notes`) is thin, takes a window, document, clock and storage through an `Env` object, and stays in small files. Every visible string comes from `data.ui`, which the renderer fills from the catalogs in `src/messages` (en, de, ru). Every number lives in `src/config/defaults.ts`.

The runtime never calls `eval`, `fetch`, `Function` or a string timer, and never sets the `style` attribute. It sets CSS custom properties through the style object, which a policy with `style-src` hashes allows. Notes HTML passes a second allowlist before it enters the DOM.

Tests use Vitest. Pure logic runs in Node. The glue runs in happy-dom, which is much faster than jsdom and covers the APIs this code uses (events, templates, `createElementNS`). Layout, pointer capture, `file://` behaviour, storage and channel delivery are checked in real browsers by Playwright, because no DOM emulation reproduces them.

## Consequences

- Budgets are enforced twice: size-limit on the bundles and a unit test that also covers the stylesheet and scans for forbidden calls and URLs.
- The generated module is not committed. A Vitest global setup and the `build` and `typecheck` scripts regenerate it.
- Adding a language means one new catalog file, and a test fails until it has every key.
- happy-dom does not compute layout, so tests that need geometry stub `getBoundingClientRect` or move to Playwright.
