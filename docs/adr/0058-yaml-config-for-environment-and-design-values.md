# 0058: Environment and design values live in two YAML files

Status: Accepted

Related: Extends [0010](0010-dependency-injection.md), revises the "defaults live in one config module" rule that [0057](0057-application-layer-package.md) kept.

## Context

Defaults sat in a dozen TypeScript config modules across the packages. Hosts, ports, file names, timings and colours were typed there next to limits and algorithm constants. Several values existed twice: the stage size and safe area in render and lint, the `/__pnyx/*` paths in the runtime and the servers, the page names `index.html` and `notes.html` in four packages, the colours of the built-in themes again in the wizard preview, and the folder names of a deck project in app and mcp.

## Decision

Values of one kind move to YAML: hosts and IP addresses, ports, URLs and link targets, file and folder names, timeouts and delays, and all colours and design tokens that code uses. There are two files, because no other cluster of values fits neither:

- `config/defaults.yaml`: hosts, ports, URLs, file and folder names, timeouts and delays.
- `config/theme.yaml`: colours and design tokens (themes, stage, type scale, motion, mark, terminal, clicker and site colours).

`config/schema.ts` holds the one Zod schema. Every object is strict, so a misspelled key fails. The top-level key of a YAML file names the package that reads a section, and `shared` holds values that two packages must agree on. `SHARED_TARGETS` in `config/targets.ts` says which packages receive each shared key, so a value exists once.

`scripts/generate-config.mjs` validates the files and writes `src/config/generated.ts` per package with plain constants (`ENV` from `defaults.yaml`, `LOOK` from `theme.yaml`), formatted with Prettier, plus a JSON Schema per file (`config/*.schema.json`) from `z.toJSONSchema` for editors. The generated files are committed. `pnpm config:generate` writes them, `pnpm config:check` fails when any differs and runs in `pnpm check` and in CI. Core and runtime import only constants, so they stay free of file system access and run in the browser.

The typed `*_DEFAULTS` objects stay the API of each package. They take their environment and design values from the generated module and keep the rest.

## What is not config

- Limits that define the format: schema limits, word limits, item counts. The schema is the grammar.
- Algorithm constants: SHA-256, QR tables, PNG and ZIP structure, colour maths, chart geometry.
- Regexes, protocol grammar (message kinds, field names, protocol revisions) and status codes.
- Message texts, which stay in the message catalogs. Messages that quote a default build the text from the config value.
- Tolerances and ratios that tune an algorithm, such as the key repeat ratio or the pace tolerance.
- Component rules of the stylesheets in `packages/runtime/css`: they hold no colour, only `var(--pnx-chrome-*)`, and the colours are config (next section).

## Colours of the stylesheets

A stylesheet holds no literal colour. A colour is a custom property declared once in a token file, and every rule reads it with `var()`.

- **Runtime chrome.** The `css.chrome` section of `theme.yaml` is the source. The generator writes it to `packages/runtime/css/tokens.css`, which is committed and covered by `pnpm config:check`. The stylesheets next to it (`00-derived-tokens.css` and the numbered files, split by concern and kept in cascade order) use only `--pnx-chrome-*` tokens. `emit-strings.mjs` puts the tokens first and minifies everything into `CHROME_CSS`.
- **Why generated.** `CHROME_CSS` is its own string and not part of a JavaScript bundle, so emitting it from YAML costs nothing in the deck bundle (19 996 bytes gzip before and after, limit 20 000). The tokens cost the same whether a person or the generator writes them, so one source wins. The chrome stylesheet went from 8 391 to 8 805 bytes gzip (limit 9 000), because the tokens have longer names and a layer for the fixed roles. The generated file replaces the colours that `chrome.css` held and that no YAML knew.
- **Token groups.** `tone-*` are palette steps and only fixed roles refer to them. Fixed roles look the same in every scheme: `blackout`, `whiteout`, `neutral`, `on-danger`, `mark-*`, `on-mark-*`, `pointer-*`. Scheme tokens have one value per scheme: `bg`, `bg-alt`, `surface`, `text`, `muted`, `dim`, `border`, `success`, `danger`, `accent`, `accent-alt`, `shadow`, `overlay`. A component names a role such as `surface` or `danger`, never a palette step. Alpha variants are `color-mix(in srgb, var(--pnx-chrome-shadow) 28%, transparent)`, which all three browsers of the Playwright matrix support.
- **Schemes.** The presenter's appearance setting (`auto`, `light`, `dark`) sets `data-pnx-chrome` on `<html>`. `auto` has no attribute: each token reads the deck's own variable (`--pnx-bg` and so on) and falls back to the `fallback` values, so the chrome matches the deck. In a light colour preference a page without deck colours falls back to the `light` values instead, through a `prefers-color-scheme` media block that a deck's own colours always override. `light` and `dark` set their values and `color-scheme`, so native controls and scrollbars follow. `auto` sets no `color-scheme`, because the deck decides how dark it is. The accent tokens follow the deck in every scheme (`followAlways`).
- **Add a scheme.** Add a block under `css.chrome.schemes` with all thirteen scheme tokens, then a selector for it in `scripts/chrome-tokens.mjs`. The schema rejects a scheme with a missing token, and no component rule changes.
- **Render.** The fixed colours of slides (paper, QR ink, the shadow tints) are `render.colour` values that `tokenCss()` declares as `--pnx-paper`, `--pnx-paper-ink`, `--pnx-shade` and `--pnx-shade-cool`. Layout and signature CSS use them through `color-mix()`. The CLI's clicker page declares its colours as `--pnx-clicker-*` on the root.
- **Site.** `site/src/styles/palette.css` stays the one token file of the site. The shadow and overlay colours that `starlight.css` wrote as `oklch()` literals are channel tokens (`--shadow-ink: 0 0 0`) used as `oklch(var(--shadow-ink) / 0.05)`. The substitution is textual, so the computed values are the same.
- **Check.** `pnpm colours:check` (`scripts/check-colours.mjs`) fails on a hex colour, a colour function or a named colour in any stylesheet or Astro `<style>` block outside `tokens.css` and `palette.css`. `pnyx/no-hardcoded-literals` fails on colour functions and named colours in strings, next to hex colours. The highlighter placeholders in `packages/render/src/shiki` and the config modules stay exempt, because the first never reach a page and the second are the generated colours.

## Consequences

- A value changes in one line of YAML, and the type checker finds every reader of a removed key.
- A new value is three edits: the YAML, the schema and the reader. The drift check makes a forgotten generation impossible to merge.
- `no-hardcoded-literals` exempts only `**/config/generated.ts`, the message catalogs and the highlighter placeholders. The other config modules, and the stylesheet modules of `render`, no longer need an exemption.
- The generator needs `zod` and `yaml` as root devDependencies, at the versions of core. It runs with `node --experimental-strip-types`, because the schema is TypeScript and the supported Node range starts below the version that strips types by default.
