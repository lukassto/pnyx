# Make the deck fill the browser

A deck fills the browser window by default: the stage is the window, with no band and only a small inset around the content, on a laptop, a desktop monitor or an ultra-wide screen. Text is sized for a screen, not for a hall. The default changed from a fixed 16:9 stage to `fill`. Set `aspect: 16:9` in the deck, the theme or `pnyx.config.yaml` to get the old frame back.

## Keep the default

Nothing to do: when neither the deck nor its theme names an `aspect`, the deck fills the browser. Build it with `pnyx build`, open `dist/index.html` in the browser and resize the window: the slides reflow with it.

## Make it larger for a room

For a large room raise `typeScale` to 1.3, or set `density: roomy` in the frontmatter, which also widens the inset. `density: compact` makes a dense screen even denser:

```yaml
---
schemaVersion: 1
title: Small habits, steady change
density: roomy
---
```

`pnyx build --scale 1.3` and `typeScale: 1.3` in `pnyx.config.yaml` set the size for one build or a project. The values are in the [stage reference](../reference/stage.md#type-and-spacing).

## Choose a fixed frame

A fixed frame for older projectors or fixed-format exports keeps one shape and shows bands in a window of another shape. Name the shape in the frontmatter of `deck.md`:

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

- Between 4:3 and 12:5, ultra-wide screens included, the slides cover the whole window. Beyond that range the stage keeps the nearest shape and the background colour of the theme runs to the window edges.
- On a wide window the text keeps its size relative to the window height, and cards, columns and tables use the whole width. Only lines of running text stop at a readable length.
- The exact rules and numbers are in the [stage reference](../reference/stage.md#the-fill-stage).

## Show it on a phone or a tablet

A phone or a tablet gets the same slides, not a mobile layout. Slides keep their columns and their order, and the text scales with the slide:

- In landscape (a phone at 844 x 390, a tablet at 1024 x 768) the slides cover the screen like on a laptop.
- In portrait (a phone at 390 x 844, a tablet at 768 x 1024) the screen is narrower than 4:3. The whole slide shows at the full width of the screen, centred, at 4:3, with the background colour of the theme above and below. Turn the device to landscape for larger text.
- Swipe left and right to move between slides. The controls stay small and appear when you touch the screen.

The speaker page is a desktop tool and keeps its own layout.

## Export a fill deck

An export needs a size, because there is no window. PDF, PNG and `pnyx render` use a 2560 x 1440 window by default. Name another window size with `--size` (`pnyx render --size 3440x1440` takes the `WxH` form):

```sh
pnyx export png --size 3440,1440
pnyx export pdf --size 1440,900
```

## Check it with the lint

`pnyx lint` and the lint gate of `pnyx build` measure a fill deck at 1440 x 900, 1728 x 1117, 2560 x 1440, 3440 x 1440 and 390 x 844, with limits that are shares of the stage. A finding that shows up at some of these windows only names them, such as `(3440x1440)` after the selector. Fix it like any other finding, see [lint a deck](lint-a-deck.md).

## Keep a custom layout working

A layout of your own works on the fill stage when it sizes itself in fractions of the slide (`%`, `fr`, flex) or with the stage properties `--pnx-stage-w`, `--pnx-stage-h` and `--pnx-u`. See [write a layout](write-a-layout.md#how-does-a-layout-fit-every-stage-shape).
