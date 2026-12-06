# 0048: Mirrored pointer, free marks and the look that travels

Status: Accepted

Related: Refines [ADR 0039](0039-presenter-ux-marks-views-settings-editing.md).

## Context

The audience page showed no mouse cursor, marks asked for a note, and the page picked blocks of a slide, which is more than a presenter needs. Presentation tools mirror a pointer as an arrow that fades when idle. Research on remote cursors (multiplayer editors, Keynote and Slides style presenters) agrees on three points: throttle the sender to 30 to 60 samples a second, ease on the receiver with a time constant instead of a fixed step so the motion does not depend on the frame rate, and fade after a pause. A macOS arrow is about 12 by 19 units with its tip at the hotspot, drawn black with a thin white outline and a soft shadow so it reads on light and dark slides.

## Decision

- **Pointer.** The Pointer tool is on when the speaker page opens, `P` toggles it. The speaker page sends `cur` messages, one per 33 ms. The deck eases with `requestAnimationFrame` and an exponential factor of the frame time (60 ms constant), fades after the `pointerFade` delay and hides at once on `on: false`. It is an element inside the stage overlay with `pointer-events: none`, sized in stage units so it scales with the slide (28 px on a 1920 stage), and the pnyx mark keeps its place above it. The arrow is a CSS mask, the outline is stacked `drop-shadow` filters.
- **Free marks.** No element picking: a click drops a pin, a drag draws a box. No note field. The mark in progress is mirrored as `draft` messages (pin at pointer-down, growing box), discarded by `on: false`, and gated by "Show marks on the deck" and "Show marks while drawing on the deck". The hide-marks key moves from `P` to `X`.
- **The look travels.** One table (`packages/runtime/src/logic/look.ts`) lists the look settings. It feeds the settings storage, the rows of the popover, the profiles, import and export, the `look` message and `docs/reference/presenter-settings.md`, which a test regenerates and compares. The deck page applies the look as `data-` attributes on `<html>` that the stylesheet reads, so presets cost no script. A typed colour must match `#rrggbb`. The speaker page sends `look` on change and with every heartbeat.
- **Files.** Settings and marks files are `.pnyx` containers (`{ "pnyx": kind, "v": 1, ... }`), written and checked by a small module in the runtime that does not import core.

## Skipped

Pin size, show numbers, auto-fade of committed marks, clearing marks on slide change, laser trail and fade, pen smoothing, density, start view, chrome auto-hide, key repeat, touch and blackout colour are not added in this round: each needs behaviour in several modules for little gain, and the look table takes them later as rows.

## Budgets

Deck 17 KB gzip (was 15.5), notes 28 KB (was 26.5). The deck grew for the arrow, the `cur`, `draft` and `look` handling and the look validation. Presets, tones and sizes sit in the stylesheet (chrome CSS stays below 9 KB) to keep script small.

## Consequences

- Old peers drop the three new kinds, so mixed versions work without the new features.
- A new look setting is one row in the table plus its message strings and stylesheet rule.
