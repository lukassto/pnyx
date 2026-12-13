# Creative decks

pnyx is open in steps. Use the lowest step that does the job, per slide.

1. Typed slides with look fields and presets (`strict`).
2. The `scene` slide (`strict`): nodes, edges, groups, lanes, packets that travel and light nodes, steps (show, hide, highlight, play, caption, slider), text effects (`type`, `scramble`, `count`), a before and after slider. It is data, so no grant is needed.
3. Your own layouts, components and `custom.css` (`extended`). They follow the talk with CSS alone: `data-pnx-step`, `data-pnx-dir`, `--pnx-step`, `--pnx-steps`, `--pnx-progress` on the slide, `--pnx-index` and `--pnx-deck-progress` on the stage, `data-pnx-paused` on the root. Inline `style` takes your own custom properties with a number (`--i: 3`) and `offset-path: path('...')`.
4. `html` slides (`extended`), with the same attributes.
5. Scripts (`custom`), only when no CSS can do it.

## Work like this

1. Look first. When the person gives a reference (a deck, a page, a picture), render or screenshot it and look at the PNGs. Write down the look (colours, fonts, radius, glow) and, per slide, the mechanism: static, entrance, steps, loop, interactive. Never copy its text or pictures.
2. Start at the open end when free mode is on (the build prints `E_TRUST_FREE_MODE`): pick the step that gives the result, not the smallest one that almost does.
3. For a diagram, name the primitives: nodes, edges and routes, packet paths, lights, steps, captions. Start from a recipe: `pnyx recipes`, then `pnyx recipes <name>` and paste the block.
4. Loop: change the scene, `pnyx scene check --json`, `pnyx render --slide <id>`, look at the PNG. Geometry findings are warnings: fix the ones you can see.
5. Escalate one step only when a primitive is missing, and say which one.

## Free mode

Free mode is the owner's setting, never yours: `PNYX_TRUST=extended` in their shell profile, or `trust: { default: extended }` in `pnyx.config.yaml`. With it every deck builds at that level without a grant, a deck cannot ask for more, and the findings about fit, density and word counts are warnings. `--trust` is refused in an agent session. When a design needs `extended` and free mode is off, ask the person once, tell them the two ways to turn it on, and wait.

## Motion that behaves

- All scene motion is CSS. Shift+P or Pause pauses it on both pages, and so does a paused talk timer.
- Reduced motion, print and PDF show the export state (`export: final` or a step number) and the `summary` line. Always write a `summary`.
- More than 16 moving things at once is a warning. Fewer packets and trails read better.
