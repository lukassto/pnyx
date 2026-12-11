# Make the deck fill the browser

A deck fills the browser window by default: the stage takes the shape of the window, so the slides cover it and the layouts use the extra width of a wide laptop screen or an ultra-wide monitor. The default changed from a fixed 16:9 stage to `fill`. Set `aspect: 16:9` in the deck, the theme or `pnyx.config.yaml` to get the old frame back.

## Keep the default

Nothing to do: when neither the deck nor its theme names an `aspect`, the deck fills the browser. Build it with `pnyx build`, open `dist/index.html` in the browser and resize the window: the slides reflow with it.

## Choose a fixed frame for an older projector

A projector with a 4:3 or 16:10 picture, or an export that must keep one format, is better served by a fixed frame. Name the shape in the frontmatter of `deck.md`:

```yaml
---
schemaVersion: 1
title: Small habits, steady change
aspect: 4:3
---
```

`16:9` and `16:10` work the same way. The same field in a theme or in `pnyx.config.yaml` sets the shape for every deck that uses it, and `--aspect` sets it for one command:

```sh
pnyx build --aspect 16:9
```

The order is `--aspect`, then the config, then the deck, then the theme.

## Know what changes

- Between 4:3 and 21:9 the slides cover the whole window. Beyond that range the stage keeps the nearest shape and the bands show the background colour of the theme.
- On a wide window the text keeps its size relative to the window height, and cards, columns and tables get wider. The content area stops at a maximum width and lines of text at a maximum length, so nothing stretches into lines that are hard to read.
- The exact rules and numbers are in the [stage reference](../reference/stage.md#the-fill-stage).

## Show it on a phone or a tablet

A phone or a tablet gets the same slides, not a mobile layout. Slides keep their columns and their order, and the text scales with the slide:

- In landscape (a phone at 844 x 390, a tablet at 1024 x 768) the slides cover the screen like on a laptop.
- In portrait (a phone at 390 x 844, a tablet at 768 x 1024) the screen is narrower than 4:3. The whole slide shows at the full width of the screen, centred, at 4:3, with the background colour of the theme above and below. Turn the device to landscape for larger text.
- Swipe left and right to move between slides. The controls stay small and appear when you touch the screen.

The speaker page is a desktop tool and keeps its own layout.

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
