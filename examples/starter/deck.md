---
schemaVersion: 1
title: Introduction to pnyx
lang: en
duration: 10
theme: cyan-mint
brand:
  name: pnyx
  footer: pnyx, decks as text
---

::: title
id: introduction-to-pnyx
title: Introduction to **pnyx**
subtitle: Write a deck as text, present it from one file
kicker: Getting started
author: The pnyx team
:::

Notes:
Welcome everyone. In ten minutes you will see how a deck becomes one text file that agents and people can both edit.

---

::: agenda
id: what-we-cover
title: What we cover
items:
  - Why decks work better as plain text
  - The deck.md format and its one schema
  - Slide types, each with hard limits
  - Presenting with notes, timing and marks
  - Looks, themes and animation in one file
  - What to try on your own next
:::

Notes:
Six short parts.
[point 1] Start with the first line.
The slide types are the longest.
[point 3] Name this line when you get there.

---

::: section
id: why-text-decks
title: Why text decks
kicker: Part one
:::

Notes:
Set up the problem before the solution.
[ask] Who here has tried to review a slide file in a pull request?
[pause 5s]

---

::: statement
id: a-deck-you-can-diff
text: A deck you can *diff*, review and generate is a deck you can trust.
:::

Notes:
Slides in binary files cannot be reviewed. Text can.
[do] Open deck.md next to the deck and show one changed line.

---

::: cards
id: three-ideas
title: Three ideas
cards:
  - title: One file
    text: Slides and speaker notes live together in deck.md.
    tone: accent
  - title: Validated
    text: Every field is checked, with line numbers in errors.
    tone: good
  - title: Safe
    text: Text is escaped and links are limited to safe targets.
:::

Notes:
Each idea answers a problem with slide tools you may know.
[point 1] One file, then the other two in order.
[point 3] Pause on safety, it raises questions.

---

::: stat
id: slide-types-each-with-hard
value: "16"
label: slide types, each with hard limits
kicker: Built in
:::

Notes:
Limits keep every slide readable at presentation distance.

---

::: compare
id: binary-slides-or-deck-md
title: Binary slides or deck.md
left:
  title: Binary slides
  items:
    - Hard to review
    - Notes drift away
    - Merge conflicts
  tone: bad
right:
  title: deck.md
  items:
    - Plain text diffs
    - Notes beside the slide
    - Merges like code
  tone: good
:::

Notes:
This is the core of the argument.

---

::: steps
id: from-idea-to-talk
title: From idea to talk
steps:
  - title: Draft
    text: Write deck.md
  - title: Validate
    text: Fix all problems
  - title: Build
    text: Create the HTML deck
  - title: Present
    text: Open the notes page
loop: true
:::

Notes:
The loop repeats until the talk feels right.

---

::: table
id: fields-at-a-glance
title: Fields at a glance
columns:
  - Slide
  - Needs
  - Limit
rows:
  - - title
    - title
    - 10 words
  - - cards
    - 2 to 4 cards
    - 20 words each
  - - steps
    - 3 to 5 steps
    - 4 word labels
highlight: 3
:::

Notes:
The full list is in the format reference.

---

::: chart
id: slides-per-minute
kind: bar
title: Talks that fit the plan
labels:
  - Text
  - Binary
  - Web
series:
  - values:
      - 9
      - 4
      - 6
highlight: 1
unit: "%"
caption: Share of reviewed decks that finished on time
:::

Notes:
A chart slide draws bars from plain numbers. The highlight picks the one to look at.

---

::: timeline
id: roadmap
title: Roadmap
events:
  - label: Step 1
    title: Core
    text: Schema and parser
  - label: Step 2
    title: Render
    text: Themes and HTML
  - label: Step 3
    title: CLI
    text: Build and serve
  - label: Step 4
    title: Agents
    text: MCP and skill
:::

Notes:
Each step ships on its own.

---

::: quote
id: make-the-right-thing-the
text: Make the right thing the easy thing.
author: A product principle
:::

Notes:
This is what the limits are for.

---

::: code
id: a-minimal-slide
title: A minimal slide
language: markdown
code: |
  ::: statement
  text: Keep it short.
  :::

  Notes:
  Say the rest out loud.
caption: A slide block followed by its speaker notes
highlight:
  - 2
:::

Notes:
Blocks are YAML, notes are free text.

---

::: image
id: the-overview-page
title: The overview page
images:
  - src: images/overview.png
    alt: A grid of slide thumbnails with the current slide highlighted
    caption: Press G to open the overview
:::

Notes:
Images stay inside the deck folder.

---

::: video
id: a-short-clip
title: A clip on a slide
src: media/clip.mp4
poster: images/overview.png
muted: true
loop: true
caption: A local file plays on the slide, nothing is loaded from a network
:::

Notes:
Local video works offline. A video from YouTube or Vimeo shows a link until you accept that site.

---

::: links
id: learn-more
title: Learn more
links:
  - label: Format reference
    url: docs/reference/format.md
    note: Every slide type
  - label: Repository
    url: https://github.com/lukassto/pnyx
    note: Source and issues
:::

Notes:
Links may be https, mailto or relative.

---

::: list
id: before-you-present
title: Before you present
items:
  - text: Validate the deck
    description: Every problem comes with a fix hint.
    icon: check
  - text: Rehearse with the notes page
    description: The timer shows how far ahead or behind you are.
    icon: timer
  - text: Keep one idea per slide
    tone: accent
  - text: Check the room
    description: Test the projector and the clicker early.
    icon: monitor
:::

Notes:
A list slide fills the frame with three to eight points.

---

::: qr
id: try-it
title: Try it
url: https://github.com/lukassto/pnyx
caption: Scan to open the repository
:::

Notes:
Hold this one a little longer.

---

::: demo
id: live-demo
title: Live demo
kicker: Step 3
url: https://example.org
text: Open the page, then press U to come back to this slide.
:::

Notes:
This slide is only an example: replace the address with your own demo, or delete the slide. The Open demo button opens a new window. Press U to open it from the keyboard.

---

::: scene
id: how-a-build-flows
title: How a build flows
canvas:
  w: 1600
  h: 520
layout: row
nodes:
  - id: write
    shape: pill
    label: deck.md
  - id: check
    shape: pill
    label: Validate
  - id: draw
    shape: pill
    label: Render
  - id: show
    shape: pill
    label: Present
edges:
  - from: write
    to: check
  - from: check
    to: draw
  - from: draw
    to: show
  - id: back
    from: show
    to: write
    route: arc-under
    label: edit
    dashed: true
packets:
  - id: change
    path:
      - write
      - check
      - draw
      - show
    trail: 3
steps:
  - caption: A change starts as text.
  - highlight:
      - draw
    caption: The renderer draws the slides.
summary: Text goes in, a checked and rendered deck comes out, and edits loop back.
:::

Notes:
A scene draws boxes, lines and a moving dot from data, at the strict trust level. Press the arrow key to walk through its two steps.

---

::: closing
id: thank-you
title: Thank you
text: Questions are welcome
url: https://github.com/lukassto/pnyx
qr: true
:::

Notes:
Leave the closing slide up during questions.
