---
schemaVersion: 1
title: Scenes that move
lang: en
duration: 9
theme: cyan-mint
brand:
  name: pnyx
  footer: Scenes that move
---

::: title
id: scenes-that-move
title: Scenes that *move*
subtitle: Diagrams, packets, sliders and transitions, written as data
kicker: Example
transition: iris
timing: 30
:::

Notes:
This deck shows the scene slide and the slide transitions. Every slide comes on with a different transition, named on the slide.

---

::: scene
id: one-round
title: One round of work
layout: row
canvas: { w: 1600, h: 560 }
nodes:
  - { id: ask, shape: circle, number: "1", label: Ask }
  - { id: look, shape: circle, number: "2", label: Look }
  - { id: act, shape: circle, number: "3", label: Act }
  - { id: check, shape: circle, number: "4", label: Check, idle: halo }
edges:
  - { from: ask, to: look, draw: true }
  - { from: look, to: act, draw: true }
  - { from: act, to: check, draw: true }
  - { id: back, from: check, to: ask, route: arc-over, flow: true, label: again }
packets:
  - { id: dot, path: [ask, look, act, check, ask], dwell: 300, trail: 4 }
steps:
  - { caption: Four steps in order. }
  - { highlight: [act], caption: The third step does the work. }
  - { highlight: [back], caption: Then back to the first. }
summary: Four steps in order, then back to the first until the work is done.
transition: wipe
timing: 60
:::

Notes:
A dot travels round the cycle and lights each step it passes. Press the arrow key three times to walk through the captions.

---

::: scene
id: when-a-check-fails
title: When a check fails
canvas: { w: 1000, h: 380 }
nodes:
  - { id: start, label: Run checks, at: [100, 190], size: [170, 90] }
  - { id: gate, shape: diamond, label: Pass?, at: [330, 190] }
  - { id: ok, label: Summarise, at: [620, 70], size: [190, 84] }
  - { id: read, label: Read error, at: [520, 310], size: [180, 84] }
  - { id: fix, label: Fix, at: [740, 310], size: [150, 84] }
  - { id: end, label: Report, at: [900, 190], size: [160, 84] }
edges:
  - { from: start, to: gate }
  - { from: gate, to: ok, route: orthogonal, label: "yes", tone: good }
  - { from: ok, to: end, route: orthogonal }
  - { from: gate, to: read, route: orthogonal, label: "no", tone: bad }
  - { from: read, to: fix }
  - { from: fix, to: end, route: orthogonal }
packets:
  - { id: run, mode: alternate, path: [start, gate, ok, end], alt: [start, gate, read, fix, end], trail: 3 }
summary: Passing checks go to the summary, failing ones are read, fixed and run again.
transition: diag
timing: 60
:::

Notes:
The packet takes the upper route on one lap and the lower route on the next, and every box lights while the packet is inside it.

---

::: scene
id: three-layers
title: One request through three layers
layout: lanes
canvas: { w: 1600, h: 600 }
lanes:
  - { id: entry, label: Entry }
  - { id: core, label: Core }
  - { id: tools, label: Tools, tone: accent-alt }
nodes:
  - { id: app, lane: entry, label: App, shape: pill }
  - { id: req, lane: entry, label: Request, style: dashed, shape: pill }
  - { id: chat, lane: entry, label: Chat, shape: pill }
  - { id: hub, lane: core, label: Loop }
  - { id: shell, lane: tools, label: Shell, tone: accent-alt }
  - { id: files, lane: tools, label: Files, tone: accent-alt }
  - { id: browser, lane: tools, label: Browser, tone: accent-alt }
edges:
  - { from: req, to: hub }
  - { from: hub, to: shell, route: orthogonal }
  - { from: hub, to: files }
  - { from: hub, to: browser, route: orthogonal }
packets:
  - { id: call, path: [req, hub, files, hub, req], dwell: 400, trail: 3 }
steps:
  - { caption: The request enters at the top. }
  - { highlight: [hub], caption: The core decides which tool acts. }
summary: A request comes in, the core picks a tool, and the result goes back up.
transition: scan
timing: 60
:::

Notes:
Lanes are horizontal bands. The packet goes down to a tool and back up, waiting a moment in each box.

---

::: scene
id: before-and-after
title: Before and after
canvas: { w: 1600, h: 760 }
nodes:
  - id: view
    shape: slider
    at: [800, 380]
    size: [1400, 700]
    before: { label: Before }
    after: { label: After, image: images/orbit.svg }
    value: 15
steps:
  - { slider: 85, caption: Most of the picture is new. }
  - { slider: 50, caption: Drag the divider to compare the two. }
summary: The new picture next to the old one.
transition: flip
timing: 60
:::

Notes:
The divider moves with each step, and on the deck page it can be dragged with the pointer.

---

::: scene
id: five-stations
title: Five stations, one stream
layout: row
canvas: { w: 1600, h: 420 }
nodes:
  - { id: plan, label: Plan, shape: pill }
  - { id: write, label: Write, shape: pill }
  - { id: test, label: Test, shape: pill }
  - { id: review, label: Review, shape: pill }
  - { id: ship, label: Ship, shape: pill, tone: good }
edges:
  - { from: plan, to: write }
  - { from: write, to: test }
  - { from: test, to: review }
  - { from: review, to: ship }
packets:
  - { id: work, path: [plan, write, test, review, ship], count: 3, dwell: 500 }
summary: Work moves through five stations, three items at a time.
transition: glitch
timing: 60
:::

Notes:
Three items move through the stations at once and wait at each one. The slide came on with the glitch transition.

---

::: scene
id: in-numbers
title: In numbers
layout: row
canvas: { w: 1500, h: 400 }
nodes:
  - { id: n1, shape: label, label: 98%, sub: of builds pass, size: [380, 220], effect: { kind: count }, morph: lead }
  - { id: n2, shape: label, label: "1,200", sub: decks a month, size: [380, 220], effect: { kind: count } }
  - { id: n3, shape: label, label: 3.5x, sub: faster review, size: [380, 220], effect: { kind: scramble } }
summary: Three numbers that tell the story.
transition: zoom
timing: 60
:::

Notes:
The first two numbers count up and the third settles from scrambled glyphs.

---

::: scene
id: the-lead-number
title: The number that matters
canvas: { w: 1500, h: 500 }
nodes:
  - { id: big, shape: label, label: 98%, sub: of builds pass, at: [750, 250], size: [700, 420], morph: lead }
summary: One number, large.
transition: morph
timing: 45
:::

Notes:
With the morph transition the first number of the slide before flies to this place and grows.

---

::: scene
id: three-commands
title: Three commands
canvas: { w: 1400, h: 620 }
nodes:
  - { id: l1, shape: label, label: npx @pnyx/cli new talk, at: [700, 150], size: [900, 80], effect: { kind: type } }
  - { id: l2, shape: label, label: npx @pnyx/cli build, at: [700, 300], size: [900, 80], effect: { kind: type } }
  - { id: l3, shape: label, label: npx @pnyx/cli present, at: [700, 450], size: [900, 80], effect: { kind: type } }
groups:
  - { id: shell, label: terminal, nodes: [l1, l2, l3], tone: muted }
steps:
  - { show: [l2] }
  - { show: [l3] }
summary: Three commands from a new deck to the talk.
transition: slide
timing: 45
:::

Notes:
Each command types itself behind a caret. Press the arrow key to bring the next one.

---

::: closing
id: thank-you
title: Thank you
text: Every slide here is data at the strict trust level
transition: rise
timing: 60
:::

Notes:
Close with the point: none of this needed a script or a grant, only fields of the deck.
