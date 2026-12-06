# 0024: Measure in the browser, judge in Node

Status: Accepted

## Context

[ADR 0006](0006-agent-lint-loop.md) decided that a lint step renders the deck in headless Chromium. Overflow, line counts, contrast over gradients and image sizes exist only in a rendered page. The rules about them still need to be tested, documented and changed without a browser, and the browser code must stay small because it runs from a string.

## Decision

`@pnyx/lint` has two halves.

- **Measure.** A self-contained `collect()` runs in the page through `page.evaluate`. It reads the geometry of text (one rectangle per word from `Range.getClientRects`), computed styles, image sizes and the theme colours, and returns plain JSON. It judges nothing. A function that runs in the page uses only its arguments and browser globals, and the functions reach each other through one helper object, so bundlers cannot rename a dependency. A test lints every such function with `no-undef` against the browser globals.
- **Judge.** Every rule is `{ id, code, severity, tags, check(measurements) }` and runs in Node on the JSON. Line counts, orphans, contrast and overlap are computed there. Contrast is measured on pixels: the slide is photographed with transparent text, the PNG is decoded in Node and the pixels behind each text block are sampled, so gradients and photos count at their worst point.

Slides are measured in the runtime's print mode (`?mode=print`), where all slides are stacked, visible and static. A second page load with `prefers-reduced-motion` counts the animations that keep running. The viewport is the stage size, the device scale factor is 1, fonts and images are awaited, and screenshots disable animations. Scaling, the contact sheet and the PNG codec are pure Node code, so equal pixels give equal bytes.

The browser is behind a `BrowserPort` and the scratch folder behind an `FsPort`. Playwright is an optional peer dependency (`playwright-core`) loaded on first use. A missing install returns `E_LINT_BROWSER_UNAVAILABLE` with the install command. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` and `PLAYWRIGHT_CHROMIUM_CHANNEL` select an installed browser.

All thresholds live in one module, which takes limits that the schema already has from core's `DEFAULTS`. The reference page is generated from the rule table and checked for drift.

## Consequences

- Rules are unit-tested with measurement fixtures and need no browser. One integration test covers the page code.
- A new rule is a table entry, a message in the core catalog and a test.
- The page code cannot import helpers freely. The cost is a little repetition, paid once.
- Pixel sampling needs a second screenshot per slide. Lint speed comes from one page that holds all slides.
