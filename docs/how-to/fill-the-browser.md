# Make the deck fill the browser

A deck sits on a 16:9 stage by default. In a window of another shape, such as a laptop browser with a toolbar or an ultra-wide monitor, the stage is scaled to fit and leaves bands at the sides. The `fill` stage takes the shape of the window instead, so the slides cover it and the layouts use the extra width.

## Switch a deck to the fill stage

Set `aspect: fill` in the frontmatter of `deck.md`:

```yaml
---
schemaVersion: 1
title: Small habits, steady change
theme: cyan-mint
aspect: fill
---
```

Build it with `pnyx build` and open `dist/index.html` in the browser. Resize the window: the slides reflow with it. To try the fill stage without changing the deck, build with the flag:

```sh
pnyx build --aspect fill
```

`--aspect` also takes `16:9`, `16:10` and `4:3`, and it wins over the deck and the theme. A theme can set `aspect: fill` too, so every deck with that theme fills the browser unless the deck names another shape.

## Know what changes

- Between 4:3 and 21:9 the slides cover the whole window. Beyond that range the stage keeps the nearest shape and the bands show the background colour of the theme.
- On a wide window the text keeps its size relative to the window height, and cards, columns and tables get wider. The content area stops at a maximum width and lines of text at a maximum length, so nothing stretches into lines that are hard to read.
- The exact rules and numbers are in the [stage reference](../reference/stage.md#the-fill-stage).

## Export a fill deck

An export needs a size, because there is no window. PDF, PNG and `pnyx render` use 1920 x 1080 by default. Name another window size with `--size` (`pnyx render --size 2560x1080` takes the `WxH` form):

```sh
pnyx export png --size 2560,1080
pnyx export pdf --size 1440,900
```

## Check it with the lint

`pnyx lint` and the lint gate of `pnyx build` measure a fill deck at 1920 x 1080, 1440 x 900 and 2560 x 1080. A finding that shows up at some of these windows only names them, such as `(2560x1080)` after the selector. Fix it like any other finding, see [lint a deck](lint-a-deck.md).

## Keep a custom layout working

A layout of your own works on the fill stage when it sizes itself in fractions of the slide (`%`, `fr`, flex) or with the stage properties `--pnx-stage-w`, `--pnx-stage-h` and `--pnx-u`. See [write a layout](write-a-layout.md#how-does-a-layout-fit-every-stage-shape).
