# Runtime contract

The contract between `@pnyx/render` and `@pnyx/runtime`: what the renderer writes into the two pages and what the browser code reads from them. The [render API](render-api.md) describes the renderer side, the [sync protocol](sync-protocol.md) the messages between the pages and the [keyboard reference](keyboard.md) the keys.

## Packages

- `@pnyx/runtime` is browser code only: vanilla TypeScript, no framework, no runtime dependencies. It is built into self-contained IIFE strings that the package exports as constants: `DECK_RUNTIME_JS`, `NOTES_RUNTIME_JS`, `EDIT_RUNTIME_JS` and `SYNC_RUNTIME_JS` (both for the dev server and `pnyx serve` only), `CHROME_CSS` and `SPEAKER_CSS`. It imports nothing of ours except types from `@pnyx/core`.
- `@pnyx/render` imports the constants and nothing else of the runtime. It reads no file and no DOM global, so the same input gives the same bytes.
- The layer rules are in [the architecture](../explanation/architecture.md#which-package-does-what) and enforced by `eslint.config.js`.

## The pages

Both pages are static HTML. The head holds the charset, the viewport, the title, `<html lang data-theme data-aspect>`, the theme CSS (`--pnx-*` custom properties) and the chrome CSS. The speaker page also inlines the stylesheet of its interface, `SPEAKER_CSS`, so the deck page does not carry it. Both pages carry one data element, `<script type="application/json" id="pnx-data">`, with the fields listed in the [render API](render-api.md#output). The catalogs for English, German and Russian live in `packages/runtime/src/messages`, an unknown language falls back to English, and the runtime holds no visible text of its own.

- **Deck page** (`index.html`): `<main class="pnx-viewport">` holds `<div class="pnx-stage">` with one `<section class="pnx-slide" id="s-<id>" data-index data-type>` per slide. The runtime scales the stage with a CSS variable and letterboxes it, shows the current slide and builds the chrome: progress bar, counter, toasts, help and overview grid.
- **Speaker page** (`notes.html`): the same data element, a `<template id="pnx-slides">` with the same slide sections, so the runtime can clone the current and the next slide as previews, and `<main id="pnx-notes-root">`, where the runtime builds the speaker UI.

Each page includes its runtime inline in single-file mode and as `assets/*.js` otherwise, and the script is covered by the Content-Security-Policy.

## What the runtime does

The deck page handles navigation, clicker keys, blackout and whiteout, fullscreen, the overview grid, the help overlay, hash links, the last slide in `localStorage`, touch swipes and edge taps, the corner reveal of the controls, idle hiding of the cursor, toasts, view transitions where they are safe, reduced motion, `?print` and `?static`, wake lock and the button that opens the speaker window. The speaker page shows the current and the next slide, the notes with a size setting, the timer against the planned duration with a pacing hint, the slide list, the laser, pen, highlighter and eraser, marks, key help and the connection chip. Pure logic (navigation, timer and pacing maths, protocol encoding and validation, stroke simplification) has no DOM and is unit tested. The DOM code is thin and takes the window, document, clock and storage as arguments.

## The audience page stays clean

The deck page carries no chrome text except what the deck itself shows, the watermark, and the progress bar and counter when enabled. Toasts such as "Black screen" or "Back at slide 4" never appear while a speaker page is connected, in fullscreen, or over a blank screen, and the notes connecting is not announced there; the speaker page shows its own feedback. A standalone deck keeps minimal toasts (blank screen, a blocked speaker window, the way back to slide 1). The badge for a typed slide number is small and low contrast on the deck page and hidden under a blank screen. The deck takes pointer, click and key input only from the viewport, and never draws over the blank screen.

## The speaker page layout

The speaker page draws the panels of the chosen layout (current slide with the toolbar, notes, next slide, slide list, marks) as a tree of splits and tabs under a bar with the timer and the connection chip, see [speaker page design](../explanation/speaker-page-design.md). From 700 px to 1000 px it uses a fixed arrangement of the current slide across the top and the other panels below, and under 700 px it shows one panel at a time with a bottom bar. A blank deck is announced in a toast, and the toolbar menu and `B` or `W` bring the slides back. `?mode=split` on the speaker page shows the presenter view.

## Content safety

All text is escaped by one function. Inline markup becomes HTML only through an allowlist (strong, em, code, links, line breaks), and links are https, mailto or relative. Images come only from the assets map and need alt text. Theme values are checked again before they reach CSS. A `</style>` or `</script>` cannot be produced, and the JSON in `pnx-data` escapes `<`, `>`, `&` and the two line separator characters.

## Package exports

`@pnyx/runtime` exports `DECK_RUNTIME_JS`, `NOTES_RUNTIME_JS`, `EDIT_RUNTIME_JS`, `SYNC_RUNTIME_JS`, `CHROME_CSS`, `SPEAKER_CSS` (strings), `uiMessages(lang)` (the full catalog for a language, English for unknown codes), `fill`, `DEFAULTS` and the pure helpers (`navReduce`, `decode`, `encode`, `validateMessage`, `mergeState`, `pacing`, `newLedger`, `ledgerMove`, `finishStroke`, `mapKey`, `fitStage`, `gridLayout`, `parseLocation`, `formatLocation` and their types).

The renderer fills `ui` in `pnx-data` with `uiMessages(deck.lang)`. A key missing from `ui` shows as the key itself, so a gap is visible.

## Markup the runtime relies on

- Deck page: `<main class="pnx-viewport">` containing one `<div class="pnx-stage">`, which contains the `section.pnx-slide` elements. The viewport may carry `data-transition` as the deck default and a slide its own, see [slide attributes](#slide-attributes).
- Notes page: `<main id="pnx-notes-root">` and `<template id="pnx-slides">` holding the same slide sections.
- Both pages: `<script type="application/json" id="pnx-data">` before the runtime script. The runtime sets `data-pnx-scheme` on `<html>` from `theme.scheme`.
- The runtime adds `is-active` to the current slide and `inert` to the others, and adds `pnx-print` and `pnx-static` classes to `<html>`.
- A page without the data element does nothing.

## Slide attributes

| Attribute | On | Meaning |
| --- | --- | --- |
| `data-build="n"` | any element in a slide | Revealed at build step n. The highest n is the slide's step count. |
| `data-anim="fade-in\|fade-up\|slide-left\|zoom\|blur-in"` | any element | Entrance animation preset. Unknown names show the element without animation. |
| `data-trigger="enter\|build\|hover"` | an animated element | `enter` (default) runs when the slide appears, `build` when its build step is reached, `hover` on pointer hover (zoom preset only). |
| `data-delay`, `data-duration`, `data-stagger` | an animated element | Milliseconds. Stagger multiplies by the element's index among the slide's entering elements. |
| `data-prevent-swipe` | any element | Swipes and taps that start inside it do not change slides. |
| `data-transition` | slide, or the viewport for the deck default | Transition into this slide: `fade`, `slide`, `rise`, `slide-left`, `slide-right`, `slide-up`, `slide-down`, `zoom`, `wipe`, `iris`, `diag`, `scan`, `flip`, `glitch`, `morph` or `none`. With `morph` the runtime gives the elements with `data-pnx-morph` of the leaving slide and then of the coming slide a `view-transition-name`, one slide at a time, and clears it when the transition ends. A slide without one takes the value on `.pnx-viewport`, which the renderer writes from the theme's `motion.transition`. |
| `data-pnx-step="n"` | slide, written by the runtime | The build step on show. Layouts light a part per step with CSS, such as the flows of `steps` and the scenes. |
| `data-pnx-dir="forward\|back"` | slide, written by the runtime | The direction of the last change: `forward` when the slide or the step went up or stayed, `back` otherwise. The root carries the same attribute for the view transition. |
| `data-pnx-paused` | `<html>` of the deck page, written by the runtime | The motion is paused: by Shift+P or the Pause key on either page, or because the talk timer ran and stands still. The stylesheet holds every animation in the stage with `animation-play-state: paused`, timed steps hold, and author CSS can key on it. |
| `data-drive="auto"`, `data-interval`, `data-repeat`, `data-count` | `.pnx-wrap` of a `steps` slide, `.pnx-sc` of a `scene` slide | A part whose light moves by itself. The runtime writes `data-tick="n"` on it every `data-interval` ms (clamped to 800 to 8000) while the slide is on show, for `data-count` steps (1 to 24, else the cards of the flow), holds it while the motion is paused or the tab is hidden, and starts again at 1 when the slide comes back. It never runs in print, `?static` or with reduced motion. |
| `.pnx-layers`, `.pnx-slide-num`, `.pnx-slide-progress` | slide | Layer pictures, the slide number and the progress bar the renderer draws. The runtime hides its own progress bar when the slides carry `.pnx-slide-progress`, and keeps its controls clear of the corner of `.pnx-slide-num` (`data-corner`) when the pnyx mark is off. |
| `data-no-advance` | any element | A click that starts inside it does not advance the slide. Video and player areas carry it. |
| `data-pnx-embed="url"` | `.pnx-facade`, `a[data-pnx-demo]` | The address of a frame the runtime may create. It is set only for a host that the owner accepted. The runtime still creates the frame only when the origin is in `network.hosts` of `pnx-data`, and never on a page opened from `file:`. |
| `data-pnx-embed-title` | the same element | The title of the frame. |
| `data-pnx-play` | a button in a facade | A click creates the frame of the player. Key `K` does the same. |
| `data-pnx-demo="window\|embed"` | the link of a demo slide | Key `U` clicks the link in a window demo and toggles the overlay in an embed demo. |
| `data-pnx-autoplay` | `video` | The runtime plays the video when its slide comes on show. Muted videos start, others may be blocked by the browser. |
| `data-pnx-live` | `video` | Marks a part that the speaker page copy of the slides must not hold. The renderer leaves such parts out of the speaker page. |

## Cue markup in notes

A cue line of the notes becomes `<p class="pnx-cue pnx-cue-KIND">` with `KIND` one of `do`, `demo`, `ask`, `point`, `pause`, `time`. It holds `<span class="pnx-cue-label">` with the argument only (the item number or the duration, empty without one) and `<span class="pnx-cue-text">` with the inline text. The speaker page writes the label word in front of the argument from the `cue.*` strings of `ui`, and colours the line with `--pnx-chrome-cue-do`, `-ask`, `-point`, `-pause` and `-demo` (`pause` and `time` share one colour, `demo` has its own).

## Custom properties the stylesheet reads

`--pnx-bg`, `--pnx-bg-alt`, `--pnx-surface`, `--pnx-ink`, `--pnx-muted`, `--pnx-dim`, `--pnx-accent`, `--pnx-accent-alt`, `--pnx-good`, `--pnx-bad`, `--pnx-line`, `--pnx-font-body`, `--pnx-font-mono` and `--pnx-radius-card`. Each has a fallback, so the chrome renders without a theme. The runtime writes `--pnx-w`, `--pnx-h`, `--pnx-scale`, `--pnx-x`, `--pnx-y` on the viewport (the chrome stylesheet derives `--pnx-hair`, the width of a 1px rule that stays visible at the current scale and pixel ratio, from them; slide CSS uses `var(--pnx-hair, 1px)`) and `--pnx-anim-delay`, `--pnx-anim-duration`, `--pnx-vt-ms` where needed.

The runtime also publishes the position for author CSS. On the slide on show: `--pnx-step` (the build step), `--pnx-steps` (the step count) and `--pnx-progress` (step divided by count, 0 to 1, and 1 on a slide without steps). On `.pnx-stage`: `--pnx-index` (the slide number from 0) and `--pnx-deck-progress` (0 on the first slide, 1 on the last). They are plain numbers, so `calc(var(--pnx-deck-progress) * 40px)` moves a layer with the talk.

## Address

The runtime keeps the address in step with the position: the hash is the slide id (`#intro`) and `?step=2` is the build step, left out at zero. Other parameters are kept. On load it reads `#<slide-id>`, a 1-based `#3`, `#3.2` and `?step=`. Unknown values are ignored.

`?mode=print` (or `?print`) shows all slides in a column with no chrome and no sync. `?mode=overview` opens the overview grid. `?static` turns off animations and transitions. Reduced motion has the same effect.

## Build steps

The renderer writes `steps` (the number of build steps) on every slide in `pnx-data`. The runtime trusts it, so sync, print and the speaker page know the count before any slide is mounted. Without it the runtime counts `data-build` values.

## Touch and idle

Elements marked `data-prevent-swipe` do not start swipes or edge taps, for example a scrollable code block. The cursor hides after 2 seconds without movement (1, 2 or 5 seconds, or never, in the presenter settings). The controls are hidden at rest: `<html>` carries `data-pnx-controls` (`corner`, `idle` or `always`, from the `chromeHide` setting) and `data-pnx-reveal` (`hidden`, `handle` or `open`, set by the corner logic). The corner zone is `runtime.controls.zonePct` percent of the window and the controls hide `runtime.controls.hideMs` after the pointer left, both in `config/defaults.yaml`.

## Storage keys

See [storage keys](#storage-keys-of-the-presenter-ux) below. Every access is in try and catch.

## Network record

`pnx-data` carries `network: { hosts }`, the origins that the deck page may frame, which is empty unless the owner accepted a host. The speaker page data always has an empty list. A slide of type `demo` has `demo` (`window` or `embed`) and, when its address is a valid demo address, `demoUrl`, so the speaker page knows what `U` does and can open a window demo. The slide copies of the speaker page hold posters and labels where the deck page has players. A frame gets `sandbox`, `allow` and a referrer policy from `DEFAULTS.frames`: a video player `allow-scripts allow-same-origin` with `strict-origin-when-cross-origin`, a demo `allow-scripts allow-same-origin allow-forms` with no referrer. The owner accepts hosts with `--accept-network`, see [format](format.md#network).

## Hooks

`window.pnyx.onSlideActivate(fn)` on the deck page registers `fn({ index, id, step, element })`, called when a slide or step becomes active. It returns an unsubscribe function. Throwing hooks are ignored.

The deck page also fires DOM events that a script at the trust level `custom` can listen to. On the slide element: `pnx:enter` when it comes on show, `pnx:step` when its step changes and `pnx:leave` on the slide that was on show, each with `detail: { index, step, steps, dir }`. On the document: `pnx:pause` and `pnx:resume` when the motion pause changes.

## Policy notes

The runtime never sets a `style` attribute and never builds markup from strings except the notes HTML, which goes through an element allowlist. It sets custom properties through the CSSOM, which `style-src` hashes permit. The theme CSS, `CHROME_CSS` and on the speaker page `SPEAKER_CSS` sit in `<style>` elements that the renderer hashes. The chrome stylesheet holds no literal colour: it reads `--pnx-chrome-*` tokens, which follow the deck's colours in `auto` and have their own values for the presenter's `light` and `dark` appearance (`data-pnx-chrome` on `<html>`). The deck and speaker pages open no connection of their own, use no `eval`, and create one `BroadcastChannel`. The deck page creates a frame only after a click on a player or for an open demo, only for an origin listed in `network.hosts`, and removes it when the slide is left or the demo closes. The speaker page creates no frame. Size budgets (gzip): deck runtime 25.8 KB, notes runtime 90 KB, editing bundle 6 KB, server transport 2.1 KB (loaded by the servers only), chrome CSS 11.4 KB, speaker interface CSS 16 KB, checked by `.size-limit.json` and `packages/runtime/tests/size.test.ts`.

## View transitions in frames

The deck uses `document.startViewTransition` for slide changes only when the page is the top-level window, is visible, and the browser has the API. Inside an iframe, which is how a website embeds a live deck, Chromium can crash the tab when a view transition snapshots the scaled stage, so a framed deck switches slides with the CSS cross-fade of `.pnx-slide` instead. The decision is the pure function `viewTransitionAllowed` in `packages/runtime/src/logic/transition.ts`. `e2e/runtime-embed.spec.ts` embeds a deck in an iframe, changes slides ten times and fails when the page crashes.

## Presets driven by the runtime

`data-anim` values handled in script: `typewriter` (types out the text of the element), `count-up` (counts the first number in the text up, keeping the text around it, from 0 or from `data-from`, with the easing of `data-ease`: `linear`, `ease-in`, `ease-out` by default or `ease-in-out`), `draw-svg` (sets `pathLength` on the shapes inside, the stroke draws in), `stagger` (numbers the children with `--pnx-i` so CSS can delay each one) and `spotlight` (writes `--pnx-mx` and `--pnx-my` while the pointer moves). Duration comes from `data-duration` (default 1200 ms). All of them are skipped with `?static`, `?print` and reduced motion. The other presets are keyframes in the page CSS, see the [animation how-to](../how-to/add-animations.md).

## Views and the address

| Parameter | Values | Effect |
| --- | --- | --- |
| `mode` | `deck`, `presenter`, `split` | The view. `deck` is shown by `index.html`, the other two by `notes.html`. A link to the other file redirects and keeps the hash and `?step=`. Without `mode`, `index.html` is the deck and `notes.html` the last chosen of presenter or split (presenter on a first visit). `print` and `overview` stay deck modes. |
| `view` | `notes`, `marks`, `slides` | The tab of the right column. |
| `hide` | `ui` | Hides the top bar (speaker page) or the controls (deck page), for recording. |
| `follow` | `1` | Set on the deck window opened from the speaker menu. |

The switcher writes `mode` with `history.replaceState`, so copying the address reproduces the view. Going to the other file stores the sync state under `pnyx:<deckId>:handoff` for 15 seconds, which the next page takes over and removes.

## Marks, the mark of pnyx and the stage

A mark is `{ id, slide, kind: pin | box, x, y, x2, y2, n, text, done, ref, l }`. Marks are free: a click drops a pin, a drag draws a box, and the page never picks a block of the slide. `text` and `ref` are optional and unused by the speaker page, which asks for no note, but marks from other writers may carry them, so they stay in the structure. Coordinates are 0 to 1 of the stage after its scale transform. The overlay inside the stage draws marks with CSS custom properties `--pnx-anno` (`oklch(0.6 0.26 345)`), `--pnx-anno-soft` and `--pnx-on-anno`, and sizes in screen pixels through `--u` (one screen pixel in stage units). `window.pnyx.exportMarks()` on the speaker page returns `{ markdown, file }`, where `file` is the payload the dev server takes and `<deck>.marks.pnyx` holds. The Download button of the Marks tab saves the same payload as `<deck>.marks.pnyx`, a `.pnyx` container of kind `marks` (`{ "pnyx": "marks", "v": 1, ...payload }`, see [pnyx files](pnyx-files.md)):

```json
{
  "v": 1,
  "deck": "<deckId>",
  "title": "...",
  "marks": [
    {
      "id": "...",
      "n": 3,
      "kind": "pin|box",
      "slideId": "chart",
      "x": 0.3,
      "y": 0.4,
      "x2": 0.3,
      "y2": 0.4,
      "text": "fix chart",
      "done": false,
      "ref": "Heading: The chart"
    }
  ]
}
```

A pin has equal `x`/`x2` and `y`/`y2`. The renderer's mark (`.pnx-watermark[data-pnx-watermark]`) is read for `data-corner` only. The runtime writes `data-pnx-mark="<corner>"` on `<html>` and keeps its own chrome clear of that corner. It never styles the mark and ignores it for hit testing and marks.

## Storage keys of the presenter UX

| Key | Meaning | Default |
| --- | --- | --- |
| `pnyx:<deckId>:last` | Last slide (deck page) | none |
| `pnyx:<deckId>:state` | Sync fallback, see the [sync protocol](sync-protocol.md) | none |
| `pnyx:<deckId>:marks` | Marks by slide id | none |
| `pnyx:<deckId>:handoff` | State for the next page, 15 s | none |
| `pnyx:<deckId>:draft:<slideId>` | Unsaved notes edit (dev) | none |
| `pnyx:<deckId>:duration` | Planned minutes, 0 means the deck value | 0 |
| `pnyx:<deckId>:mirror-draw`, `pnyx:<deckId>:mirror-marks`, `pnyx:<deckId>:mirror-live`, `pnyx:<deckId>:mirror-pointer` | `on` or `off`: show drawings, marks, marks while drawing and the mouse pointer on the deck | `on` |
| `pnyx:mark-color`, `pnyx:box-width`, `pnyx:pin-size`, `pnyx:pointer-style`, `pnyx:laser-color`, `pnyx:pen-width`, and the other look keys | The look settings (marks, pointer, laser, pen, highlighter, progress bar, counter), see [presenter settings](presenter-settings.md). The speaker page sends them to the deck page. | as listed there |
| `pnyx:smoothing`, `pnyx:density`, `pnyx:start-view`, `pnyx:cursor-hide`, and the other presenter keys | The presenter settings, kept on this machine, see [presenter settings](presenter-settings.md). | as listed there |
| `pnyx:font` | Notes text size in rem, 0.9 to 3.5 (14 px to 56 px), per browser | 1.5 (24 px) |
| `pnyx:remember-slide` | `on` or `off`: reopen at the last slide | `on` |
| `pnyx:click-advance` | `off`, `deck`, `both`: click to advance | `off` |
| `pnyx:chrome-scheme` | `auto`, `light`, `dark` | `auto` |
| `pnyx:theme` | Theme variant id (only with `data.variants`) | none |
| `pnyx:timer-mode` | `both`, `elapsed`, `remaining` | `both` |
| `pnyx:pacing` | `on`, `off` | `on` |
| `pnyx:motion` | `auto`, `on`, `off` | `auto` |
| `pnyx:view` | Last speaker view, `presenter` or `split` | none |
| `pnyx:hints` | Dismissed hints, comma list (`intro`, `mark`) | none |
| `pnyx:speaker-prefs-v<version>`, `pnyx:speaker-prefs-version` | The preferences of the speaker page interface: theme, accent, density, display size, bar, timer mode, layout tree, toolbar place and the other keys of `speaker/logic/prefs.ts`. A lower version keeps the look and drops the arrangement | none |
| `pnyx:speaker-last-dark` | The dark theme Auto uses on a dark system, `graphite` or `midnight` | none |
| `pnyx:speaker-hint-timer` | The first-use timer hint was answered | none |
| `pnyx:speaker-recent-<picker>` | The recent colours of a colour picker | none |
| `pnyx:layout-files-v1` | With layout files: the default layout and the time each was last used, `{ "default": id, "used": { id: time } }` | none |

Colour names are `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta`. Invalid stored values fall back to the default. Settings apply at once, in every open window through the `storage` event. `data.variants` (optional, `[{ "id", "label" }]`) adds the theme switch to the settings and sets `html[data-theme]`.

## Dev server contract (editing)

The speaker page detects `pnyx dev` by the live-reload script that the dev server injects (`<script src=".../__pnyx/live.js">`). Only then it loads `edit.js` from the same folder, which the dev server serves with the content of `EDIT_RUNTIME_JS`. A static build has neither, so the page makes no request.

`GET <base>/capabilities` (same origin) returns JSON: `{ "edit": "/__pnyx/edit", "marks": "/__pnyx/marks" | null, "layouts": "/__pnyx/layouts" | null }`. Paths must start with `/`. The answer never contains the token. The page reads the bearer token only from `#token=<token>` in its own address fragment, which the terminal printed with the link.

All other calls carry `Authorization: Bearer <token>` and `Content-Type: application/json`.

| Call | Body or query | Answer |
| --- | --- | --- |
| `GET <edit>?slideId=<id>&field=notes` | none | `200 { "text": "<notes markdown>", "baseHash": "<hash>" }` |
| `POST <edit>` | `{ "slideId", "field": "notes", "baseHash": "<hash or null>", "patch": { "text": "..." } }` | `200 { "baseHash": "<new hash>" }` |
| `POST <edit>` | `{ "slideId", "field": "text", "baseHash": null, "patch": { "before": "...", "after": "..." } }` | `200 { "baseHash" }`, or `422` when `before` is not found exactly once in the slide |
| `POST <edit>` | `{ "slideId": "<id after which to insert>", "field": "new-slide", "baseHash": null, "patch": { "title": "..." } }` | `200 { "baseHash" }` |
| `POST <marks>` | the marks file above | `200` |
| `GET <layouts>` | none | `200 { "dirs": { "user": "<folder>" \| null, "project": "<folder>" }, "items": [{ "scope", "file", "layout" }], "invalid": [{ "scope", "file", "code" }] }` |
| `POST <layouts>` | one change, see [presenter layouts](dev-server.md#presenter-layouts) | `200 { "scope", "file" }` |

`baseHash` is the hash of the field the client last saw. A stale one gets `409` and the page shows "deck.md changed on disk. Reload to merge." and keeps the text. A missing or wrong token gets `401`, which the page reports as a refused edit. The page sets `data-pnx-dirty` on `<html>` while a field is focused or has unsaved text. The dev server's live script should wait with a reload while that attribute is present, and may show "Updated from disk" with a Reload button instead.

With a `layouts` endpoint the Layout window keeps the saved layouts in files: it reads the list once, applies every change at once and writes it behind, one call after the other. A failed call shows a message and reads the list again, so the page never shows a layout that is not on disk. A layout keeps its `id` in the file, so pins and the recent list survive a rename. Without the endpoint (a static build, `pnyx serve`) the layouts stay in the browser storage under `pnyx:my-layouts-v1`. Layouts of that storage that belong to the user or to this deck are offered for saving as files; each one leaves the browser storage only after its file was written.
