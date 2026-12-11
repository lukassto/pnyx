# Slide types reference

pnyx renders every slide type with a layout: markup with slots, its own CSS scoped to `.pnx-<type>` and the list of fields it uses. This page describes what each layout shows and which limits keep it from overflowing. The fields and their exact rules are in the [deck format reference](format.md#slide-types), and both pages take their numbers from the same configuration (`DEFAULTS` in `@pnyx/core`).

## Shared rules

- The stage is 1920 px wide. The height is 1080 px (16:9), 1200 px (16:10) or 1440 px (4:3), set by the theme or by the render option `aspect`.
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

A title and two to six cards. Each card has an optional icon or glyph, a heading and a text. Cards have equal height. Four cards form a two by two grid with compact cards, five and six a three by two grid with compact cards and a smaller heading. The tone sets the colour of the top mark and the icon.

Fields: `title`, `cards`. A card may carry an `image` that shows above its heading, and an `animate` preset of its own.

Limits: 2 to 6 cards, heading 5 words, text 20 words or 8 with four to six cards.

## `compare`

Two panels side by side with a small "vs" between them. Items get a check mark for the tone `good`, a cross for `bad` and a dot otherwise. With four or five items the text is smaller.

Fields: `title`, `left`, `right`.

Limits: Heading 5 words, 1 to 5 items of 10 words per side.

## `steps`

Three to five numbered cards in a row with arrows between them. With `loop: true` a dashed return line runs under the row. With `flow: cycle` the cards sit on a ring at fixed places (a triangle, a square or a pentagon) with a numbered badge each, and curved or straight arcs lead from each step to the next and from the last back to the first.

`animate: sequence` shows each step and then its arrow in turn. `pulse` lights one step at a time with an accent border and a glow and dims the others, `travel` adds a dot that runs along the arrow to the next step (CSS motion path, `pulse` where the browser has none). The light moves with each key press (`drive: click`, through build steps) or by itself (`drive: auto`, every `interval` ms). The runtime sets `data-pnx-step` on the slide and `data-tick` on the flow, the stylesheet does the rest. Print, `?static` and reduced motion show every step lit and every arrow drawn.

Fields: `title`, `steps`, `loop`, `flow`, `arrows`, `animate`, `drive`, `interval`, `repeat`.

Limits: 3 to 5 steps, title 4 words, text 14 words. On a ring more than 10 words is a warning.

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

A code panel with a title bar that shows the language, line numbers and optional highlighted lines. Colours come from the theme. The optional caption sits under the panel.

Fields: `title`, `language`, `code`, `caption`, `highlight`.

Limits: 14 lines, 60 characters per line, caption 20 words. A `highlight` step spec (`1-3|5|7-9`) adds one build step per group and dims the other lines to 40 percent. Print shows all lines and marks every highlighted one.

## `image`

One to three pictures side by side with captions. Pictures keep their aspect ratio and sit inside rounded frames.

Fields: `title`, `images`, `frame`, `effect`. The frame is `none`, `browser` (a window bar), `device` (a bezel), `shadow` or `round`, the effect `duotone` maps the picture to the theme background and accent. Both are CSS only.

Limits: 1 to 3 images, alt text required, caption 20 words. Images narrower than 1600 px get a warning, files over 8 MB are refused.

## `chart`

A bar, line or donut chart in SVG with a zero baseline, direct labels instead of a legend, tabular numerals and one accent: the highlighted point or series is accent, the rest is muted. Several series use distinct theme colours and are named at the end of their line. Bars switch to horizontal rows for a single series with more than six labels. The picture has a `<title>` and a `<desc>` that list every value, enters with a draw animation and is static in print.

Fields: `kind`, `title`, `labels`, `series`, `highlight`, `unit`, `caption`.

Limits: 12 labels, 5 series, 8 donut segments, 24 bars. Label text is 26 to 32 px on the 1920 px stage, and lint measures it like any other text.

## `diagram`

A Mermaid diagram in theme colours and fonts. The build draws it in a headless browser, so decks with diagrams need Playwright and `mermaid`, and a built deck needs nothing. Without them the slide shows a placeholder and the build reports `E_RENDER_DIAGRAM_NO_RENDERER`. The SVG is sanitized, its ids are prefixed per slide, and a small diagram is not scaled up past 1.25 times.

Fields: `title`, `source`, `caption`.

Limits: 1500 characters, about 40 nodes, eleven diagram kinds, see the [format reference](format.md#diagram).

## `links`

Link cards in one or two columns. Each card shows the label, the address without its scheme and an optional note, and links to the target.

Fields: `title`, `links`.

Limits: 2 to 8 links, label 6 words, note 14 words.

## `qr`

The title and caption on the left, the address in code type and a large QR code on a white card on the right.

Fields: `title`, `url`, `caption`.

Limits: Addresses up to 271 bytes. Longer ones get the warning `E_RENDER_QR_TOO_LONG` and no code.

## `video`

One video in a frame with an optional caption. A local mp4 or webm file plays in a `video` element with controls and no download button. A video of YouTube or Vimeo shows the poster, a play button and a plain link. The page asks the site for nothing until the presenter clicks play, and only when the owner accepted the host, see [network](format.md#network). Without that accept, the slide stays a card with the poster and the link. The speaker page shows the poster and a label, never a player. In print and PDF only the poster appears.

Fields: `title`, `src`, `youtube`, `vimeo`, `hash`, `poster`, `start`, `end`, `autoplay`, `muted`, `loop`, `caption`, `frame`.

Limits: exactly one source, caption 20 words, `start` and `end` up to 36000 seconds. A single-file build takes a video up to 16 MB, a folder build warns above 200 MB. Key `K` plays or pauses the video of the slide on show. Leaving the slide pauses a local video and removes the frame of a site player.

## `demo`

A slide for something done live: the title, a line of text, the address, a large Open demo button and the hint to press `U`. The button opens the address in a new window without the opener and the referrer. With `mode: embed` and an accepted host (see [network](format.md#network)), `U` shows the page inside the deck above the slides, with a Back bar of the deck, and `U` or `Esc` returns to the same slide. With `app` the slide shows the cue "Switch to" and the program name: pnyx never starts a program. With `qr: true` and an https address, a QR code lets the audience follow along.

Fields: `title`, `kicker`, `url`, `mode`, `app`, `text`, `qr`.

Limits: `url` or `app` is required, text 18 words, address up to 300 characters. `url` is https, or http for `localhost`, `127.0.0.1` and `[::1]` only, never with a user name.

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
