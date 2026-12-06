# 0039: Presenter UX with views, marks, settings and dev editing

Status: Accepted

Related: Amended by [ADR 0048](0048-mirrored-pointer-free-marks-look.md): the speaker page has no note field and picks no block, so `text` and `ref` stay optional and are normally empty.

## Context

The speaker page gave no feedback for marks (no armed state, no preview, a large badge in the theme accent), had no way to change its view or settings, and a link to the speaker page could not open the deck. The reference is a mockup toolbar: a hint pill, a box over the hovered region, a teardrop pin with a white number, a numbered list, delete with undo. The research behind the choices: the WAI-ARIA menu button pattern (focus moves into the panel, Escape returns it to the trigger, arrow keys move through items), pointer events with capture on the surface and positions normalised against the transformed stage (not the zoomed viewport, which has letterbox), and undo toasts that pause on hover and focus and last long enough to be reached (5 seconds is the usual floor, marks use 8).

## Decision

**Views.** One switcher on both pages: Deck, Presenter, Split. `?mode=deck|presenter|split` picks the view and the file that shows it (`index.html` for deck, `notes.html` for the other two), `?view=notes|marks|slides` the tab, `?hide=ui` hides the bars. A link to the wrong file redirects and keeps hash and `?step=`. Switching inside the speaker page only rewrites the address. Switching to the other file passes the sync state through a short-lived storage entry (`pnyx:<deckId>:handoff`, 15 seconds), so the timer and drawings survive when no other window is open. Split is the speaker page with a larger current slide and a narrow right column. Its slide is the same scaled clone as the presenter preview, not a mounted deck, because mounting the deck code in the speaker bundle would cost several KB. The preview shows markup and builds, not scripted presets.

**Marks.** A mark has a number (smallest free), optional text (280 characters, no control characters), `done` and `ref` (the block it points at, so an agent can find it without the picture). Editing re-sends the mark with a newer Lamport value, so no new message kind is needed and old peers still validate it. Deleting adds to the removal set; undo adds a new mark with the same number. Clearing a slide clears drawings only. Marks are mirrored to the deck by default. The settings `Show marks on the deck` and `Show drawings on the deck` turn that off. They are read from storage by the deck page and follow `storage` events, so both windows of one browser agree without a new sync field. The pin colour is `oklch(0.6 0.26 345)`, independent of the theme. The pin and box sizes are in screen pixels (24, and at least 28 on the deck).

**The pnyx mark is not content.** The renderer's `.pnx-watermark` is part of the slide. The runtime reads only its `data-corner` and moves its own chrome away (deck controls to the left for a bottom-right mark, the hint pill to the bottom for a top mark). It never styles the mark, never lists it as a mark and ignores it when picking a block.

**Budgets.** Deck 15 KB gzip (was 12), notes 26 KB (was 18), chrome CSS 9 KB (was 6), editing bundle 6 KB.

**Dev editing is a separate bundle.** `EDIT_RUNTIME_JS` is a third IIFE that the dev server serves next to its live script. The speaker page loads it only when the page has that live script, so a static build has no write path, no `fetch` and no Authorization header (a unit test scans for them). The endpoints come from the server's `GET capabilities` answer. The contract is in the [runtime contract](../reference/runtime-contract.md).

**Cut.** The chrome language setting (the three catalogs cost about 10 KB gzip in the speaker bundle; the chrome speaks the deck language). Element-tree walking, multi-select and drag-to-move stay out, as in the spec. A theme switch and an aspect display appear only when the page carries variants (`data.variants`).

## Consequences

- The speaker bundle has no network code. Only the editing bundle may call the server, and only the same origin.
- Settings are plain keys in `localStorage`, all guarded, and every change toasts or shows inline.
- Old peers that send marks without text, number or `done` still validate: the missing fields default.
- The help overlay and `docs/reference/keyboard.md` come from one key map and a test compares them.
