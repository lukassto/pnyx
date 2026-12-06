# 0026: pdf-lib for the PDF outline, notes and step pages

Status: Accepted

## Context

The browser prints a deck to PDF through `page.pdf` with the page size from the stylesheet, which gives selectable text and exact colours. It cannot produce an outline from the slide titles, speaker notes as annotations, document metadata, or one page per build step, because a step is a runtime state that needs one print per step and a merge.

The original `pdf-lib` has had no release for several years. `@cantoo/pdf-lib` is an actively released fork with the same API (version 2.11.1 was checked on 2026-12-02). Alternatives were `pdfjs` (reading only), `pdfkit` (writing from scratch, no page import) and `qpdf` (a native binary, which would break the rule that nothing is shelled out except Playwright).

## Decision

Use `@cantoo/pdf-lib`, pinned exactly, as an optional peer dependency of `@pnyx/cli`. The CLI imports it by name on first use. The plain `pnyx export pdf` works without it. `--with-steps`, `--outline` and `--notes` fail with `E_CLI_DEP_PDFLIB` and the install command when it is missing, and `doctor` reports it.

The code is one adapter, `adapters/pdf-lib.ts`, behind the `PdfPort` interface with `merge` and `annotate`. The outline is built from low-level objects (an `Outlines` dictionary and linked items with a `Fit` destination), and notes are `Text` annotations in a corner of the page. A test builds a real PDF and checks pages, title, outline and annotations.

## Consequences

- Users who only need a plain PDF install nothing extra. Users who want an outline install one package.
- The fork is a single maintainer's project. If it stops, the adapter is the only file to change, and the port keeps the services unaffected.
- Notes as annotations show in most viewers as a small note icon. They are not printed.
- The package is pure JavaScript with no install script, which fits the `strictDepBuilds` rule.

## Update, 2026-12-06: declared by `@pnyx/app`

The peer is declared and loaded by `@pnyx/app` now, which the CLI and the MCP server share, see [ADR 0057](0057-application-layer-package.md).
