# 0037: The pnyx mark in render

Status: Accepted

Related: Amended by [ADR 0047](0047-free-watermark-switch.md): the mark is on by default and `watermark: false` switches it off.

## Context

A deck is static HTML. Anyone with the source can delete an element, and no cryptography prevents that because the code runs on the user's machine. The mark is therefore a default, not a lock.

## Decision

- The mark is drawn by `packages/render` inside every slide section, so it is in `index.html`, `notes.html`, single-file and multi-file output, print, PNG and PDF. The logo mark paths are inlined, the wordmark is text, the colour is the theme text colour at 60 percent opacity. It has no link, a `title` and an `aria-label`, and it uses the class `pnx-watermark` (`pnx-mark` is taken by presenter marks). It is last in the section and sits in the bottom right corner, inside the safe margin.
- Hardening keeps author CSS from hiding it by accident: critical declarations are inline and `!important`, with the highest z-index. Author CSS rules that name the mark or pick classes by substring are refused by the scoper. The HTML sanitizer reserves the `pnx-` prefix and `data-` attributes.
- `pnx-data` records `watermark` and the generator identity ([0038](0038-identification-and-evidence.md)).
- The runtime control pill overlaps the default corner while it is visible. It fades when idle.

## Consequences

- Anyone switches the mark off with `watermark: false`. Nothing is monitored.
- Not built: obfuscation, anti-debug, integrity guards, phone-home, machine ids, secrets in the client, output signatures.
