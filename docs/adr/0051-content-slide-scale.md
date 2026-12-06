# 0051: Content slide scale, top anchoring and the step numeral class

Status: Accepted

## Context

A design review of the six themes with real renders found that content slides looked unfinished next to the title and statement slides. The page title was 52 px, against 128 px for a hero, and the block of every content slide floated in the middle of the slide with a third of the height empty. In `bold-gradient` the numerals of the `steps` slide were cut to a strip.

## Decision

- A new token `--pnx-fs-title` (64 px at 1920 wide, scaled by `scale.title`) is the title of every content slide. It is 1.7 times the body size. `--pnx-fs-h2` keeps its 52 px for card, step and link titles. The values and the sources are in the [themes reference](../reference/themes.md#type-scale-and-vertical-rhythm).
- The block of a slide with a title is anchored to the top and given a height as a share of the body area (70 to 80 percent), so 16:10 and 4:3 get taller blocks. Dense variants (five steps, five or six timeline events, four or more compare items, seven or more links) keep their old type sizes. They are checked against the limits of the schema with the Russian stress deck in all three aspects.
- The step numeral is `.pnx-step-num`. The old name `.pnx-num` was also the class of an input in the settings panel of the runtime stylesheet (`width:72px; height:32px; background:var(--c-surface)`), which gave the numeral a 32 px box and a tile. That was the cause of the clipped gradient text and of the offset tile. A render test now fails when a layout or signature rule styles `.pnx-num`, `.pnx-idea` or `.pnx-select`. A lint integration test asserts that the numeral box is at least 80 percent of its font size tall and shares the left edge of the step title.
- `mono-bw` tracks display type at -0.025em and headings at -0.015em with `word-spacing: .08em`. Below about -0.03em the word spaces of Inter disappear. The stat value uses -0.04em and a larger gap under its kicker, because the 360 px value reached into the white kicker block and the contrast probe read white on white.
- `mono-terminal` cards get `1px solid color-mix(in oklab, var(--pnx-accent) 22%, transparent)`. The slide frame has no stacking context in this theme, so the QR card (`z-index: 4`) sits above the scanline overlay (`z-index: 3`).
- The moving signatures stop under `prefers-reduced-motion: reduce`. The runtime sets `animation-duration: .01ms` there, which makes an infinite animation flicker instead of stop. `?static` is handled by the runtime and is covered by a test as well.

## Lint

The `fill` rule keeps its 65 percent threshold. The rule takes the union of text, card and image boxes, which includes the title at the top, so a block that fills 80 percent of the body passes and a block that floats in the middle can pass as well. That makes the rule weak but not wrong, and a stricter one would need a change in the measurement, not in the threshold. `agenda` is added to `sparseTypes`: its list rows share the height evenly, but the rule measures only the text inside the rows and therefore reported 50 percent for a slide that is 70 percent filled. The starter deck produced that warning before this change.

## Consequences

- Goldens of `agenda`, `code`, `steps` and `timeline` changed (new attributes `data-count` and `data-lines`, the class rename). The agenda and step texts in the goldens also follow the newer starter deck.
- Custom layouts that used `.pnx-num` for a step numeral were hit by the same clash and are better off with the new name.
- QR check: the QR card in `mono-terminal` was rendered at 1920 px, screenshotted and decoded with zxing-cpp in a throw-away virtual environment (`https://github.com/lukassto/pnyx` decoded on both QR slides). That needs a Python package, so it is not part of the test suite. The automated test checks that the QR card is the top element at its centre, which fails as soon as the scanlines cover it again.
- The starter deck still uses a teal PNG as its overview image, which is out of place in `mono-bw` and `warm-editorial`. An image in an `<img>` cannot read theme tokens. A neutral grey SVG (transparent background, mid grey at several opacities) fits all six themes and is the replacement to use.
