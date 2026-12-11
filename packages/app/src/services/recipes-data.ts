// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** One recipe: a slide block to copy into deck.md and adapt. */
export interface Recipe {
  readonly name: string;
  readonly type: string;
  readonly summary: string;
  /** The slide block, from `::: type` to the closing `:::`. */
  readonly source: string;
}

/**
 * Small, generic slides that show what the scene and the look fields can do. Each one builds
 * without a geometry warning, which a test checks, so an agent can copy it and change the words.
 */
export const RECIPES: readonly Recipe[] = [
  {
    name: 'cycle',
    type: 'scene',
    summary: 'A cycle of four steps with a dot that travels round and lights each step.',
    source: `::: scene
id: cycle
title: How one round works
layout: row
canvas: { w: 1600, h: 560 }
nodes:
  - { id: ask, shape: circle, number: "1", label: Ask }
  - { id: look, shape: circle, number: "2", label: Look }
  - { id: act, shape: circle, number: "3", label: Act }
  - { id: check, shape: circle, number: "4", label: Check }
edges:
  - { from: ask, to: look, draw: true }
  - { from: look, to: act, draw: true }
  - { from: act, to: check, draw: true }
  - { id: back, from: check, to: ask, route: arc-over, flow: true, label: again }
packets:
  - { id: dot, path: [ask, look, act, check, ask], dwell: 300, trail: 4 }
steps:
  - { caption: Four steps in order. }
  - { highlight: [back], caption: Then back to the first. }
summary: Four steps in order, then back to the first until done.
:::
`,
  },
  {
    name: 'branch',
    type: 'scene',
    summary: 'A decision with two routes and a packet that takes them in turn.',
    source: `::: scene
id: branch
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
:::
`,
  },
  {
    name: 'layers',
    type: 'scene',
    summary: 'A layered flow in lanes: a request goes down to a tool and back.',
    source: `::: scene
id: layers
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
:::
`,
  },
  {
    name: 'pipeline',
    type: 'scene',
    summary: 'Five stations in a row with three items moving through, waiting at each.',
    source: `::: scene
id: pipeline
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
:::
`,
  },
  {
    name: 'compare',
    type: 'scene',
    summary: 'A before and after slider that steps move and the presenter can drag.',
    source: `::: scene
id: compare
title: Before and after
canvas: { w: 1600, h: 760 }
nodes:
  - id: view
    shape: slider
    at: [800, 380]
    size: [1400, 700]
    before: { label: Before }
    after: { label: After }
    value: 15
steps:
  - { slider: 50, caption: Drag the divider or press the arrow key. }
  - { slider: 85, caption: Most of the page is new. }
summary: The new page next to the old one.
:::
`,
  },
  {
    name: 'checklist',
    type: 'scene',
    summary: 'Ticks that appear one per step and a total that counts up.',
    source: `::: scene
id: checklist
title: Ready to ship
canvas: { w: 1200, h: 600 }
nodes:
  - { id: c1, shape: label, label: Tests pass, at: [420, 90], size: [520, 70] }
  - { id: c2, shape: label, label: Docs updated, at: [420, 210], size: [520, 70] }
  - { id: c3, shape: label, label: Changelog written, at: [420, 330], size: [520, 70] }
  - { id: c4, shape: label, label: Release tagged, at: [420, 450], size: [520, 70] }
  - { id: k1, shape: circle, label: OK, at: [110, 90], size: [96, 96], tone: good, enter: pop }
  - { id: k2, shape: circle, label: OK, at: [110, 210], size: [96, 96], tone: good, enter: pop }
  - { id: k3, shape: circle, label: OK, at: [110, 330], size: [96, 96], tone: good, enter: pop }
  - { id: k4, shape: circle, label: OK, at: [110, 450], size: [96, 96], tone: good, enter: pop }
  - { id: total, shape: label, label: 4 of 4, at: [960, 270], size: [300, 120], effect: { kind: count } }
steps:
  - { show: [k1] }
  - { show: [k2] }
  - { show: [k3] }
  - { show: [k4, total], highlight: [total] }
summary: Four checks, all done.
:::
`,
  },
  {
    name: 'terminal',
    type: 'scene',
    summary: 'Commands that type themselves, one per step, in a terminal frame.',
    source: `::: scene
id: terminal
title: Three commands
canvas: { w: 1400, h: 620 }
nodes:
  - { id: l1, shape: label, label: npx @pnyx/cli new talk, at: [480, 150], size: [800, 70], effect: { kind: type } }
  - { id: l2, shape: label, label: npx @pnyx/cli build, at: [480, 300], size: [800, 70], effect: { kind: type } }
  - { id: l3, shape: label, label: npx @pnyx/cli present, at: [480, 450], size: [800, 70], effect: { kind: type } }
groups:
  - { id: shell, label: terminal, nodes: [l1, l2, l3], tone: muted }
steps:
  - { show: [l2] }
  - { show: [l3] }
summary: Three commands from a new deck to the talk.
:::
`,
  },
  {
    name: 'counters',
    type: 'scene',
    summary: 'Big numbers that count up or settle from scrambled glyphs.',
    source: `::: scene
id: counters
title: In numbers
layout: row
canvas: { w: 1500, h: 400 }
nodes:
  - { id: n1, shape: label, label: 98%, sub: of builds pass, size: [380, 220], effect: { kind: count } }
  - { id: n2, shape: label, label: "1,200", sub: decks a month, size: [380, 220], effect: { kind: count } }
  - { id: n3, shape: label, label: 3.5x, sub: faster review, size: [380, 220], effect: { kind: scramble } }
summary: Three numbers that tell the story.
:::
`,
  },
  {
    name: 'glow',
    type: 'statement',
    summary: 'One statement on a slowly moving glow background.',
    source: `::: statement
id: glow
text: One idea, on a breathing light.
background: aurora
anim: blur-in
:::
`,
  },
];
