# 0052: Own PowerPoint and zip writers, and how the handout draws text

Status: Accepted

Related: Extends [0026](0026-pdf-lib-for-pdf-post-processing.md) and [0027](0027-optional-peers-and-local-server.md).

## Context

Three new exports need building blocks. `export pptx` needs an OOXML package, `export bundle` needs a zip, and `export handout` needs text with Cyrillic in a PDF.

For PowerPoint, `pptxgenjs` is the usual choice. It is MIT licensed and depends on `jszip` and `image-size` (checked on 2026-12-02 on its package manifest and project page). It is built to make editable slides from shapes and text. The export here only places one picture per slide and fills the notes field, so almost none of it would be used, and the install would grow by two more packages.

For text in the PDF, the fonts in `packages/render/fonts` are subset woff2 files. `@cantoo/pdf-lib` embeds fonts through fontkit, and fontkit cannot subset woff2 (it fails on composite glyphs) and would embed the woff2 bytes as a font stream, which PDF viewers reject. Converting woff2 to TrueType needs a decoder for the glyf transform, which is a library of its own.

## Decision

- **Own zip writer** (`export/zip.ts`, about 100 lines): flat entries, UTF-8 names, deflate or store, CRC from `node:zlib`. It serves `export bundle` and `export pptx`. There is no zip dependency. Tests read the archives back with a separate reader and check every CRC.
- **Own OOXML writer** (`export/pptx/`, about 300 lines): one blank master and layout, one picture per slide, a notes master and one notes page per slide, document properties. No optional peer and no new dependency, so `pptx` needs only Playwright. Tests unzip the file, check that every relationship target and content type resolves, and parse every part as XML. The file was not opened in PowerPoint or LibreOffice in this work, which is stated in the how-to.
- **Handout text in two ways** (`adapters/pdf-text.ts`): text that the standard Helvetica can show is real PDF text. Any other text is drawn as filled outlines of the embedded Inter, which fontkit reads correctly from woff2. That text is not selectable. `@cantoo/fontkit` (MIT, exact pin) is a new optional peer used only for such text. Without it, a handout with Cyrillic fails with `E_CLI_DEP_FONTKIT` and the install command, and Latin handouts need nothing extra.
- The layout is a pure module (`export/handout-*.ts`) over a `measure` function, so geometry and wrapping are tested without fonts or a PDF library.

## Consequences

- The size of `@pnyx/cli` grows by about 7 KB gzipped, inside the budget.
- If a decoder for woff2 to TrueType becomes available as a small dependency, the outline drawing can become real text without a change to the layout code.
- The PowerPoint writer is small because it stays narrow. Editable slides would need a different decision.
