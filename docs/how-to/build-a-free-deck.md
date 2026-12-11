# Build a free, creative deck

pnyx is open in steps. Each step keeps the safety checks of the one below it where it can, and the build says what it gives up. Use the lowest step that does the job, and move up per slide, not per deck.

| Step | What it is | Trust level | What you get |
| --- | --- | --- | --- |
| 1 | Typed slides with look fields and presets | `strict` | Cards, steps, charts, layers, motion presets, `steps` flows |
| 2 | The `scene` slide | `strict` | A free canvas: nodes, edges, packets, steps, text effects, a slider |
| 3 | Your own layouts, components and `custom.css` | `extended` | Anything CSS can draw, following the runtime state of the slide |
| 4 | `html` slides | `extended` | Sanitized markup with the same attributes as layouts |
| 5 | Local scripts | `custom` | Anything in the page, without network access |

## How do I turn on free mode?

Free mode lets every deck use a higher trust level without asking per deck, and turns the findings about fit, density and word counts into warnings. It is a setting of the person who owns the machine: `pnyx build --trust extended`, `PNYX_TRUST=extended` or `trust.default` in `pnyx.config.yaml`. An agent cannot set it for itself. The rules are in [trust levels](trust-levels.md#how-do-i-turn-on-free-mode).

## How do I draw a diagram that moves?

Use a `scene`. It is data, so it works at `strict`, and the renderer computes every position, line and keyframe when the deck is built. A cycle with a dot that travels round and lights each step:

```markdown
::: scene
id: one-round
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
```

- Nodes without `at` are placed by `layout`: `row`, `ring`, `grid` or `lanes`. A node with `at: [x, y]` sits there, in canvas units. Free coordinates are fine at `strict`, and the build warns when a node leaves the canvas or covers another.
- Edges route themselves: `line`, `orthogonal`, `curve`, `arc-over` and `arc-under`. Add `via` points when a line needs to go round something.
- A packet runs along its `path` and lights every node it passes. `mode: alternate` with `alt` plays two routes in turn, `count` sends several, `dwell` makes it wait inside each node.
- Steps show, hide and light parts, start packets and change the caption. `drive: auto` moves them by a timer, `drive: click` (the default) by the keys and the speaker page.
- `effect: { kind: type }`, `scramble` or `count` on a node animates its label. A node with `shape: slider` compares two panes, and the presenter can drag its divider.

Every field is in the [format reference](../reference/format.md#scene). The `examples/scenes` deck shows each kind of scene and each slide transition.

## How do I start quickly and check as I go?

Start from a recipe. `pnyx recipes` lists them (cycle, branch, layers, pipeline, compare, checklist, terminal, counters, glow), and `pnyx recipes branch` prints one slide block to paste into `deck.md` and adapt. Every recipe builds without a geometry warning.

Then loop: change the scene, check its geometry without a browser, render it and look at the picture.

```sh
pnyx scene check --slide one-round
pnyx render --slide one-round
```

`pnyx scene check` reports nodes outside the canvas, nodes on top of each other, edges through a node, labels wider than their node and too much motion, as warnings.

## What happens with reduced motion, print and export?

A scene shows its export state: every part of the last step (or the step in `export`), no packets and no loops, and the `summary` line in place of the step captions. PDF and PNG show the same state. `pnyx export pdf --with-steps` writes one page per step. Shift+P or the Pause key pauses every loop, packet and timed step on both pages, and pausing the talk timer does the same.

## When do I need a layout of my own?

When a scene has no primitive for what you want to draw. A layout at `extended` is HTML and CSS, and it can follow the talk without a script. The runtime writes `data-pnx-step`, `data-pnx-dir`, `--pnx-step`, `--pnx-steps` and `--pnx-progress` on the slide, `--pnx-index` and `--pnx-deck-progress` on the stage, and `data-pnx-paused` on the page root. For example, a background that drifts with the talk:

```css
.glow {
  transform: translateX(calc(var(--pnx-deck-progress) * -120px));
  transition: transform 1.2s;
}
html[data-pnx-paused] .glow {
  animation-play-state: paused;
}
```

The names are listed in the [runtime contract](../reference/runtime-contract.md#custom-properties-the-stylesheet-reads). How a layout is built is in [write a layout](write-a-layout.md).

## When do I need a script?

Only when no CSS can do it. A script needs `custom`, runs in the deck page without network access, and listens to `pnx:enter`, `pnx:step`, `pnx:leave`, `pnx:pause` and `pnx:resume`, see [hooks](../reference/runtime-contract.md#hooks).
