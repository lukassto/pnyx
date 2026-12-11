# Add charts, diagrams and framed screenshots

## How do I add a chart?

Use a `chart` slide. Labels and values line up by position:

```markdown
::: chart
id: revenue-by-quarter
kind: bar
title: Revenue grew every quarter but one
labels:
  - Q1
  - Q2
  - Q3
  - Q4
series:
  - values:
      - 12
      - 18
      - 15
      - 24
highlight: 4
unit: M
:::
```

`kind` is `bar`, `line` or `donut`. Give one series for one measure, up to five named series for lines or grouped bars, up to 12 labels. `highlight` picks a point (a number from 1, or a label) or a series (its name). That one gets the accent colour and everything else is muted, so the slide has one message. Write numbers as numbers. YAML 1.2 keeps `2024` a number and `"2024"` text, both work as labels. Put units into `unit` instead of into the values.

Charts are drawn as SVG inside the deck. Nothing is needed at build time, the values are listed in the `<desc>` for screen readers, and print shows the finished chart.

A few rules are built in because they are what good slides do: bars start at zero, labels sit on the marks instead of in a legend, numerals are tabular, and no text is smaller than 26 px. Lint measures chart text like all other text.

## How do I add a diagram?

Use a `diagram` slide with a [Mermaid](https://mermaid.js.org) definition:

```markdown
::: diagram
id: build-loop
title: From text to a deck
source: |
  flowchart LR
    A[deck.md] --> B{Valid?}
    B -->|yes| C[Render]
    B -->|no| D[Fix]
    D --> A
:::
```

Allowed kinds: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `erDiagram`, `classDiagram`, `gantt`, `journey`, `pie`, `quadrantChart`, `timeline` and `mindmap`. Up to 1500 characters and about 40 nodes: a diagram on a slide has to be read from the back of a room, so split a big one. The theme decides colours and fonts, so `%%{init}` directives, front matter, `style`, `classDef`, `click` and links are errors.

pnyx draws a `flowchart` itself, without a browser, when it keeps to this subset:

- Nodes with a label in one of the common shapes: `[box]`, `(round)`, `([stadium])`, `[(cylinder)]`, `((circle))`, `{diamond}`, `{{hexagon}}`, `[[subroutine]]`.
- Edges `-->`, `---`, `-.->`, `==>` and `<-->`, with a label as `-->|text|` or `-- text -->`, chains such as `a --> b --> c` and lists such as `a & b --> c`.
- `subgraph id[Label]` ... `end`, nested, each with its own `direction TB` or `direction LR`. An edge may end at a subgraph.

The picture is laid out in layers in the reading direction, groups get padded frames with their label in a strip at the top, and edges are routed at right angles around every box and label strip. Edges that share an end share a trunk and meet in one arrow head. When the picture is narrower than the slide, the gaps between the layers grow, so a short chain uses the width. The colours are theme tokens, so a diagram follows the theme and its other scheme.

```markdown
::: diagram
id: pipeline
source: |
  flowchart LR
    commit[Commit] --> checks
    subgraph build[Build]
      direction TB
      lint[Lint] --> checks[Checks]
      checks --> image[(Image)]
    end
    image --> deploy[Deploy]
:::
```

Every other kind, and a flowchart with syntax outside the subset, is drawn by Mermaid at build time, in a headless browser. Those decks need Playwright and Mermaid at build time, and built decks need neither. Mermaid is optional and loaded only when a deck needs it. Install the two optional tools once:

```
npm install --save-dev playwright-core mermaid
npx playwright install chromium
```

`npx @pnyx/cli build` then draws each diagram, sanitizes the SVG and caches it in `.pnyx/cache/diagrams/` by a hash of the source, the theme colours and the Mermaid version. An unchanged diagram costs no browser. The built deck is plain HTML and needs neither tool. Without them the build stops with `E_RENDER_DIAGRAM_NO_RENDERER`, and a preview shows a placeholder.

The picture is scaled to the slide. A wide or tall diagram shrinks its text, and lint reports text under 22 px. Shorten labels, turn a group with `direction TB` or `direction LR`, or split the diagram.

## How do I frame a screenshot?

Set `frame` and `effect` on an `image` slide, or on one entry of `images`:

```markdown
::: image
title: The dashboard
images:
  - src: images/dashboard.png
    alt: The dashboard with four panels
    frame: browser
:::
```

Frames are `none`, `browser`, `device`, `shadow` and `round`. The effect `duotone` maps the picture to the theme background and accent. Both are CSS, so the image file stays as it is.

## How do I step through code?

Write the steps into `highlight` of a `code` slide: `highlight: 1-3|5|7-9`. Each group is one build step, the right arrow moves on, and the other lines dim to 40 percent. Print and PDF show every line with the highlighted ones marked.

## How do I set the language of one slide?

Add `lang: de` to the slide. The deck language stays the default.
