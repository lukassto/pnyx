# 0006: An agent lint loop

Status: Accepted

## Context

A schema cannot see overflow, because it depends on fonts and the browser. Agents need feedback they can act on without a person looking at every slide.

## Decision

A lint step renders the deck in headless Chromium and checks overflow (`scrollHeight` against `clientHeight`), boxes outside the frame, minimum font size, missing alt text and notes, and the sum of slide timings against the planned duration. A render step produces a PNG per slide and a contact sheet. `build` is gated by lint unless `--no-lint` (formerly `--force`) is given. Playwright is an optional peer dependency, and a missing install gives a message with the command to run.

## Consequences

- Agents get deterministic findings with slide numbers and can fix them in a loop.
- Core install stays small. Lint, render and export need Playwright.
- `--no-lint` exists for emergencies and agents must say when they use it.
