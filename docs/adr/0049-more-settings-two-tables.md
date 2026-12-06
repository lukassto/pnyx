# 0049: More settings, two tables

Status: Accepted

Related: Refines [ADR 0048](0048-mirrored-pointer-free-marks-look.md) and replaces its "Skipped" and "Budgets" sections.

## Context

Presenters reasonably want more settings, such as marker colour and the pointer. Each needed behaviour in several modules until the table from ADR 0048 made them cheap.

## Decision

- **Two tables, one shape.** `logic/look.ts` lists what the audience sees. The new `logic/presenter.ts` lists what stays on the presenter's machine. Both use the row type of `logic/fields.ts`, so one builder makes the settings rows, one validator checks values, one generator writes the reference page, and one import reads both. A new setting is a row, its strings and (for a look) a stylesheet rule.
- **Look rows added.** Pin size, numbers on marks, box fill, marks fade after N seconds, clear marks on slide change, pointer trail, laser colour, size, trail and fade, pen colours 1 to 4, pen width, highlighter width and strength, progress bar and slide counter. The laser, pen and highlighter were JSON settings that the deck page read from the shared browser storage. They are look rows now, so they travel in the `look` message and a deck on another machine draws the presenter's choice.
- **Numbers live in one table.** `LOOK_NUMBERS` maps a value such as `thick` to a number. The deck page writes the number as a custom property on `<html>` (`--pnx-pen-w`, `--pnx-laser-s`, `--pnx-pin-k`, `--pnx-fill`), so the stylesheet has no rule per value. The migration reads the same table.
- **Fade and clear are deck only.** The deck page hides a mark a set time after it first showed it, or when the talk has left its slide. The marks stay in the speaker's list and export. Nothing is deleted by these two options. Trail dots are a small pool of elements that the pointer and the laser share.
- **Presenter rows.** Pen smoothing (a moving average over 0, 1 or 3 neighbours, ends fixed), keep drawings per slide (off clears the strokes of the slide the talk leaves), next slide preview, density, start view, cursor and controls hide delays, key repeat acceleration, swipe and edge taps, and the blank screen colour. The speaker page and the deck page read them from the browser storage they share.
- **Start view.** `startView` is used only when the address has no `?mode`. `auto` keeps what each page did before. The two deck-only modes `print` and `overview` are never redirected.
- **Migration.** `pnyx:laser`, `pnyx:pen`, `pnyx:hl` and `pnyx:cursor` move to the new keys once, at the first start, and are removed. A key that is already set wins. Old exports still import: any subset of the ids is valid and the rest keep their default.
- **Export.** `pnyx-settings.pnyx` holds the ids of both tables. The profile names the look only. Projector sets bolder lines, a larger pin and laser, a short laser trail and a thicker highlighter. Laptop is every default.

## Budgets

The files sit on the speaker's disk, so a few more kilobytes are fine. Deck page 20 KB gzip (was 17), speaker page 40 KB (was 28). The tables are data, one builder serves both, and the deck gained only the trail, the marks gate and the look application.

## Consequences

- A deck page that is older than the speaker page ignores look fields it does not know, because it validates by its own table: unknown ids are dropped, a bad value drops the message.
- Every new look row needs a stylesheet rule or a `LOOK_NUMBERS` entry, which the table test checks against the listed values.
