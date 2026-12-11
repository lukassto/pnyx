# Export a deck

Get a PDF, a handout, a PowerPoint file, a shareable zip, images or the speaker script out of a deck.

## What you need

`export notes` and `export script` need only Node. The other exports use Chromium through Playwright:

```sh
npm install playwright-core
npx playwright install chromium
```

`pnyx doctor` shows what is installed. PDF outline, notes, one page per step and handouts also need one small package:

```sh
npm install @cantoo/pdf-lib
```

A handout with Cyrillic or other non-Latin text also needs the font library:

```sh
npm install @cantoo/fontkit
```

## Export a PDF

```sh
pnyx export pdf
```

The file is `dist/deck.pdf`, with the page size of the deck, backgrounds on and selectable text. Fonts and images are loaded before the page is printed.

| Option | Effect |
| --- | --- |
| `--range 2-4` | Only these slides. Numbers are slide positions. |
| `--with-steps` | One page for each build step, so a slide that reveals three points becomes four pages. |
| `--outline` | A PDF outline with one entry per slide title. Slides after a `section` slide nest below it. |
| `--notes` | Speaker notes as note annotations on each page. |
| `-o file` | Another file name, inside the project folder. |

With `pdf-lib` installed the file also gets its metadata: the deck title, the language from `lang`, the producer and the creation time. Set `author` and `keywords` in `pnyx.config.yaml` to add them:

```yaml
author: Ada Lovelace
keywords: [review, engineering]
```

## Export a handout

```sh
pnyx export handout
pnyx export handout --layout grid --per-page 6 --date today
pnyx export handout --layout notes-only --paper letter -o dist/notes.pdf
```

A printable PDF with the deck title, page numbers and, with `--date`, a date. The default file is `dist/handout.pdf`.

| Layout | What it shows |
| --- | --- |
| `slides-notes` (default) | Each slide as a thumbnail with its speaker notes beside it. A slide without notes gets lines to write on. |
| `grid` | Thumbnails in a grid with lines below each for your own notes. |
| `notes-only` | The notes as text that runs over as many pages as it needs. It needs no browser. |

`--per-page` takes 2, 3, 4 or 6. The default is 3 for `slides-notes` and 6 for `grid`. `--paper` is `a4` (default) or `letter`. `--date today` prints the date of the day, any other text is printed as it is. Notes that are too long for their place shrink to 7 points and then end with an ellipsis, with a warning that counts the cut slides. Use `notes-only` for the full text. Latin text is selectable in the PDF. Text outside Latin is drawn as outlines of the embedded font and is not selectable.

## Export PowerPoint

```sh
pnyx export pptx
pnyx export pptx --quality 85 -o dist/venue.pptx
```

One full-slide image per slide, the speaker notes in the PowerPoint notes field and the slide titles as slide names. The images are PNG, or JPEG with `--quality`. The slides are pictures and cannot be edited in PowerPoint. Use it for venues that insist on a PowerPoint file. It needs Playwright and nothing else.

## Export a bundle to share

```sh
pnyx export bundle -o share.zip
```

A zip, `dist/deck.zip` by default, with `index.html`, `notes.html` and the files they use. After unzipping, open `index.html` from the folder: no server and no browser tool is needed. It differs from `pnyx build --single-file`:

| | `export bundle` | `build --single-file` |
| --- | --- | --- |
| Result | A zip of several files | One `.html` file |
| Images | Separate files | Inlined |
| Notes page | `notes.html` in the zip | Not included |
| Best for | Sending a deck with the speaker page | A single file to attach or host |

## Compare two decks

```sh
pnyx diff HEAD:deck.md deck.md
pnyx diff old/deck.md deck.md --json
pnyx diff HEAD~3:deck.md deck.md --visual
```

Each side is a deck file or a git revision. The report goes by slide id and lists added, removed, moved and changed slides with the changed fields (notes included), plus changes of the theme and the meta. Output has no colour unless the terminal supports it. `--visual` renders the changed slides before and after into `dist/diff.png` and needs Playwright. Images that a revision refers to are read from the working folder.

## Export images

```sh
pnyx export png -o slides
pnyx render --contact-sheet
```

`export png` writes one PNG per slide into `dist/png`, or one slide with `--slide <id>`. `render` does the same into `shots/` and can add a contact sheet. `export png` takes `--size <w,h>` for a deck on the `fill` stage, and `render` takes its own `--size WxH`, the browser window of each image. Both show build step 0, before any build step. Pass `--step <n>` to `render` to show step n of every slide, or `--step last` for the final state, for example `pnyx render --step last -o shots-final`. A step past the last one of a slide shows the last. The folder of `-o` must be inside the project folder: a path outside it, such as `../shots`, is refused with `E_FS_OUTSIDE_ROOT`, and the fix names the project folder.

## Export the speaker script

```sh
pnyx export notes
pnyx export script
```

`dist/notes.md` holds the notes of each slide. `dist/script.md` also lists each slide's type and planned time. Both come from `deck.md`, so they need no browser.

## If something fails

- `E_CLI_DEP_PLAYWRIGHT`: install `playwright-core`.
- `E_CLI_DEP_BROWSER`: run `npx playwright install chromium`.
- `E_CLI_DEP_PDFLIB`: install `@cantoo/pdf-lib` or drop `--with-steps`, `--outline` and `--notes`.
- `E_CLI_DEP_FONTKIT`: install `@cantoo/fontkit` for a handout with non-Latin text, or use the layout `grid`.

Every code is listed in the [CLI reference](../reference/cli.md#error-codes-of-the-cli).
