# Slide types reference

pnyx renders every slide type with a layout: markup with slots, its own CSS scoped to `.pnx-<type>` and the list of fields it uses. This page describes what each layout shows and which limits keep it from overflowing. The fields and their exact rules are in the [deck format reference](format.md#slide-types), and both pages take their numbers from the same configuration (`DEFAULTS` in `@pnyx/core`).

## Shared rules

- The stage is the browser window (`fill`, the default), see the [stage reference](stage.md). Sizes on this page are design units. A fixed frame for older projectors or fixed-format exports is 1920 units wide and 1080 (16:9), 1200 (16:10) or 1440 (4:3) high.
- The safe area is 96 px at the sides and 80 px at the top and bottom. The footer sits in the bottom margin.
- The type scale and the rhythm of a content slide are in the [themes reference](themes.md#type-scale-and-vertical-rhythm). A theme scales titles and body with `scale`.
- Headings use balanced line breaks, body text uses pretty line breaks and numbers in tables use tabular figures.
- Text of one slide uses at most three sizes and two weights.
- Long titles, statements and quotes step down one size class at build time (the `data-fit` attribute). No script runs for this.
- Every element enters with a short fade and slide, spaced by 70 ms. A theme's `motion` changes the preset, the spacing and the length for the whole deck, and a slide's `anim` and `transition` change them for that slide, see [add animations](../how-to/add-animations.md). Reduced motion and `?static` turn it off.
- Pictures behind the content (`layers` of the theme or the slide) sit between the background and the frame, see [layers](format.md#layers). A slide number and a progress bar are opt-in (`brand.slideNumber`, `brand.progress`, see [deck settings](format.md#deck-settings-frontmatter)): the number sits in the footer row beside the pnyx mark and is hidden on `title` and `closing`, like the footer. The progress bar is part of the slide.
- A theme can set `align`, `density` and `accent` per slide type. They become `data-align`, `data-density` and `data-accent` on the slide.
- A project or a theme can replace the layout of any type, or add new layout names, see the [render API](render-api.md#layouts).

The [theme reference](themes.md) shows how the six themes restyle these layouts.

## `title`

The opening slide. A large title on the left of the safe area, a subtitle, a small line with the author and date, and a kicker above the title. The footer is hidden.

Fields: `title`, `subtitle`, `kicker`, `author`, `date`.

Limits: Title 10 words, subtitle 18 words, kicker 40 characters. Titles longer than 36 characters step down in size at build time.

## `agenda`

A title on the left and a numbered list on the right. Numbers use the code font. With five or six items the text is smaller.

Fields: `title`, `items`.

Limits: 3 to 6 items of 8 words.

## `section`

A divider: a short accent rule, an optional kicker, a very large title and one line of text.

Fields: `title`, `kicker`, `text`.

Limits: Title 10 words, text 18 words.

## `statement`

One sentence in very large type. Emphasised words (`*word*`) take the accent colour.

Fields: `text`, `kicker`.

Limits: 18 words. Sentences longer than 80 characters step down in size at build time.

## `stat`

One huge number in the accent colour with a label below it. Numbers use tabular figures.

Fields: `value`, `label`, `kicker`.

Limits: Value 6 characters, label 8 words.

## `cards`

A title and two to six cards. Each card has an optional chip, a heading, a text and an optional line of code at its foot. The grid is centred in the space under the title and fills at least two thirds of it. Every card is a subgrid of the same rows (picture, heading, text, code), so headings and texts start at the same height in all cards of a row, whatever wraps. Two and three cards put the chip above the heading. Four cards form a two by two grid, five and six a three by two grid with a smaller heading, and from four cards on the chip sits beside the heading.

The chip shows the card's icon or glyph, its position with `numbered: true`, or the sign of its tone when the card has no icon: a warning sign for `bad` and a check for `good`. Chips use the accent colour for every tone, so a slide keeps one accent and the meaning rests on the sign. `accent` tints the card border. The code line sits in an inset panel in the code font, wraps by characters and is never interpreted.

Fields: `title`, `cards`, `numbered`. A card may carry an `image` that shows above its heading, a `code` line, and an `animate` preset of its own.

Limits: 2 to 6 cards, heading 5 words, text 20 words or 8 with four to six cards, code 48 characters on one line.

## `compare`

Two panels side by side with a small "vs" between them. Items get a check mark for the tone `good`, a cross for `bad` and a dot otherwise. With four or five items the text is smaller.

Fields: `title`, `left`, `right`.

Limits: Heading 5 words, 1 to 5 items of 10 words per side.

## `steps`

Three to five numbered cards in a row with accent arrows between them, level with the number badges. Each card is a subgrid of the same rows, so titles and texts start at the same height in every card. The row is centred in the space under the title and fills at least 62 percent of it. A step's `command` sits in an inset panel at the foot of its card: one line per line of the command, each with a `$` prompt, and a line that starts with a space as a continuation without one. With a command on any step the badge moves beside the title to leave room. Long lines wrap inside the panel. `caption` adds one line under the row. With `loop: true` a dashed return line runs under the row. With `flow: cycle` the cards sit on a ring at fixed places (a triangle, a square or a pentagon) with a numbered badge each, and curved or straight arcs lead from each step to the next and from the last back to the first.

`animate: sequence` shows each step and then its arrow in turn. `pulse` lights one step at a time with an accent border and a glow and dims the others, `travel` adds a dot that runs along the arrow to the next step (CSS motion path, `pulse` where the browser has none). The light moves with each key press (`drive: click`, through build steps) or by itself (`drive: auto`, every `interval` ms). The runtime sets `data-pnx-step` on the slide and `data-tick` on the flow, the stylesheet does the rest. Print, `?static` and reduced motion show every step lit and every arrow drawn.

Fields: `title`, `steps`, `caption`, `loop`, `flow`, `arrows`, `animate`, `drive`, `interval`, `repeat`.

Limits: 3 to 5 steps, title 4 words, text 14 words, caption 20 words. On a ring more than 10 words is a warning. A command has up to 3 lines of 44 characters with three steps, 2 lines with four and 1 line with five, and no command fits on a ring. Lines of about 30 characters (three steps) or 20 (four and five) do not wrap.

## `table`

A table with a header row. The first column is bold, the highlighted columns (one, or a list of two) have an accent tint. With five or six rows the text is smaller.

Fields: `title`, `columns`, `rows`, `highlight`.

Limits: 2 to 5 columns, 1 to 6 rows, 6 words per cell.

## `timeline`

A line with one node per event. Above each node sits a label, below it the title and the text.

Fields: `title`, `events`.

Limits: 4 to 6 events, label 24 characters, title 5 words, text 14 words.

## `quote`

A large quotation mark, the quote in large type and the author and source under a short rule.

Fields: `text`, `author`, `source`.

Limits: 30 words. Quotes longer than 90 characters step down in size at build time.

## `code`

A code panel with line numbers, syntax colours from the theme and a bar that shows the optional file name and the language. Keys are in the accent, values in ink, numbers bold, comments and punctuation muted, all at text contrast on the panel. Highlighted lines get an accent bar and tint, the other lines dim and stay readable. Optional callout cards on the right explain single lines or ranges and light up their lines. The optional caption sits under the panel.

Fields: `title`, `language`, `filename`, `code`, `caption`, `highlight`, `callouts`.

Limits: 28 lines, 80 characters per line, 5 callouts of 4 and 12 words, caption 20 words. The code size shrinks from 30 px to 22 px to fit; code that does not fit at 22 px is an error with a fix, never a cut. A `highlight` step spec (`1-3|5|7-9`) adds one build step per group and lights the callouts that share its lines. Print shows all lines and marks every highlighted one. See [format](format.md#code) for every rule.

## `image`

One to three pictures side by side with captions. Pictures keep their aspect ratio and sit inside rounded frames.

Fields: `title`, `images`, `frame`, `effect`. The frame is `none`, `browser` (a window bar), `device` (a bezel), `shadow` or `round`, the effect `duotone` maps the picture to the theme background and accent. Both are CSS only.

Limits: 1 to 3 images, alt text required, caption 20 words. Images narrower than 1600 px get a warning, files over 8 MB are refused.

## `chart`

A bar, line or donut chart in SVG with a zero baseline, direct labels instead of a legend, tabular numerals and one accent: the highlighted point or series is accent, the rest is muted. Several series use distinct theme colours and are named at the end of their line. Bars switch to horizontal rows for a single series with more than six labels. The picture has a `<title>` and a `<desc>` that list every value, enters with a draw animation and is static in print.

Fields: `kind`, `title`, `labels`, `series`, `highlight`, `unit`, `caption`.

Limits: 12 labels, 5 series, 8 donut segments, 24 bars. Label text is 26 to 32 px on the 1920 px stage, and lint measures it like any other text.

## `diagram`

A Mermaid diagram in theme colours and fonts. pnyx draws a `flowchart` itself, with no browser: nodes in layers, subgraphs as padded frames with a label and their own `direction`, and edges routed at right angles around the boxes, so no line runs through a box and edges into one box meet in one arrow head. The node with the most links, when one stands out, gets the accent. Every other kind, and a flowchart that uses syntax outside that subset, is drawn by Mermaid in a headless browser, so those decks need Playwright and `mermaid`. Without them the slide shows a placeholder and the build reports `E_RENDER_DIAGRAM_NO_RENDERER`. A built deck needs nothing. The SVG is sanitized, its ids are prefixed per slide, and a small diagram is not scaled up past 1.25 times.

Fields: `title`, `source`, `caption`.

Limits: 1500 characters, about 40 nodes, eleven diagram kinds, see the [format reference](format.md#diagram).

## `links`

Link cards in one or two columns. Each card shows the label, the address without its scheme and an optional note, and links to the target.

Fields: `title`, `links`.

Limits: 2 to 8 links, label 6 words, note 14 words.

## `list`

Three to eight points in a vertical rhythm that fills the slide: rows of equal height split by hairlines, one column up to five items and two columns from six on. Each row has a mark, the point in heading type and an optional description in quieter body type. The mark is the item's icon or glyph, the sign of its tone (a check for `good`, a warning sign for `bad`), or a short accent bar. `tone: accent` sets the point in the accent colour on a faint accent band. The type steps down with the number of rows.

Fields: `title`, `items`.

Limits: 3 to 8 items, text 8 words, description 14 words.

## `qr`

The title and caption on the left, the address in code type and a large QR code on a white card on the right.

Fields: `title`, `url`, `caption`.

Limits: Addresses up to 271 bytes. Longer ones get the warning `E_RENDER_QR_TOO_LONG` and no code.

## `video`

One video in a frame with an optional caption. A local mp4 or webm file plays in a `video` element with controls and no download button. A video of YouTube or Vimeo shows the poster, a play button and a plain link. The page asks the site for nothing until the presenter clicks play, and only when the owner accepted the host, see [network](format.md#network). Without that accept, the slide stays a card with the poster and the link. The speaker page shows the poster and a label, never a player. In print and PDF only the poster appears.

Fields: `title`, `src`, `youtube`, `vimeo`, `hash`, `poster`, `start`, `end`, `autoplay`, `muted`, `loop`, `caption`, `frame`.

Limits: exactly one source, caption 20 words, `start` and `end` up to 36000 seconds. A single-file build takes a video up to 16 MB, a folder build warns above 200 MB. Key `K` plays or pauses the video of the slide on show. Leaving the slide pauses a local video and removes the frame of a site player.

## `demo`

A slide for something done live, set as a stage moment: a kicker with a breathing live dot ("Live demo" when the slide has none), the title in hero size, a line of text, then the address and the `command` calm in the code font. The Open demo link and the hint to press `U` stay small and outlined below. The button opens the address in a new window without the opener and the referrer. With `mode: embed` and an accepted host (see [network](format.md#network)), `U` shows the page inside the deck above the slides, with a Back bar of the deck, and `U` or `Esc` returns to the same slide. With `app` the slide shows the cue "Switch to" and the program name: pnyx never starts a program. With `qr: true` and an https address, a QR code lets the audience follow along.

Fields: `title`, `kicker`, `url`, `mode`, `app`, `text`, `command`, `qr`.

Limits: `url` or `app` is required, text 18 words, command up to 3 lines of 44 characters, address up to 300 characters. `url` is https, or http for `localhost`, `127.0.0.1` and `[::1]` only, never with a user name.

## `scene`

A free canvas for diagrams that move: nodes on their own places or in a row, ring, grid or lanes, edges that route themselves as lines, right angles, curves or loops, groups, packets that travel along the edges and light the nodes they pass, text effects, a before and after slider, and a timeline of steps driven by the keys, the speaker page or a timer. It is data, so it works at `strict`. Reduced motion shows the export state and the summary line.

Fields: `title`, `caption`, `canvas`, `layout`, `lanes`, `nodes`, `edges`, `groups`, `packets`, `steps`, `drive`, `interval`, `repeat`, `summary`, `export`. See the [format reference](format.md#scene).

Limits: 24 nodes, 32 edges, 6 groups, 5 lanes, 4 packets, 12 steps, labels of 6 words.

## `closing`

A short headline, one line of text, the address as a link and, with `qr: true`, a QR code. The footer is hidden.

Fields: `title`, `text`, `url`, `qr`.

Limits: Headline 6 words, text 18 words.

## `html`

Needs `trust: extended`. A title and a block of sanitized author HTML. Elements inside can use the public classes (`pnx-heading`, `pnx-kicker`, `pnx-lead`, `pnx-icon-chip`) and the animation attributes `data-anim`, `data-delay`, `data-duration`, `data-stagger`, `data-trigger` and `data-build`.

Fields: `title`, `html`.

Limits: 6000 characters. What is removed is reported as `E_TRUST_HTML_TAG`, `E_TRUST_HTML_ATTR` and `E_TRUST_HTML_STYLE` warnings, and a refused style declaration is the only part of its `style` that is dropped. The lists are in the [HTML sanitizer reference](html-sanitizer.md), the practical limits and the rule for absolute positioning in [trust levels](../how-to/trust-levels.md#known-limits-of-html-slides). A `[point N]` cue in the notes of an `html` or `custom` slide is not range-checked, because the slide has no countable items.

## `custom`

Needs `trust: extended`. Rendered by a layout template of the project or the theme pack, found by the field `layout`. Its markup is sanitized and its CSS scoped to `.pnx-slide[data-layout="<name>"]`.

Fields: `layout`, `data`.

Limits: set by the `layout.pnyx` of the layout, never above 24 fields, 12 items per list and 400 characters per text.
