# Stage reference

The stage is the box every slide is laid out in. Layouts size their content in px on a design canvas, and the runtime scales the canvas to the window. The [slide types reference](slide-types.md) describes what the layouts draw on it, and [make the deck fill the browser](../how-to/fill-the-browser.md) shows how to switch to the `fill` stage.

## Shapes

The shape comes from `--aspect` on the CLI (or the render option `aspect`), then `aspect` in `pnyx.config.yaml`, then the deck field `aspect`, then the theme field `aspect`. The default is `fill`. The fixed shapes are for older projectors and fixed-format exports.

The default changed from a fixed 16:9 stage to `fill`. Set `aspect: 16:9` in the deck, the theme or `pnyx.config.yaml` to get the old frame back.

| Shape | Design canvas | On screen |
| --- | --- | --- |
| `fill` (default) | Follows the window, at least 1920 x 1080 px | Covers the window between the narrowest and the widest shape, and letterboxes beyond. |
| `16:9` | 1920 x 1080 px | Scaled to fit the window, centred, with bands where the window has another shape. |
| `16:10` | 1920 x 1200 px | The same. |
| `4:3` | 1920 x 1440 px | The same. |

The fixed shapes never change with the window.

## The fill stage

A `fill` stage takes the shape of the window, clamped between 4:3 (the narrowest) and 21:9 (the widest). Its canvas is never smaller than the base canvas of 1920 x 1080 px:

- A window wider than 16:9 keeps the canvas 1080 px high and widens it, so text scales with the window height and the layouts get the extra width. A 2200 x 1100 window gets a 2160 x 1080 canvas.
- A window narrower than 16:9 keeps the canvas 1920 px wide and makes it taller, like the `16:10` and `4:3` stages. A 1440 x 900 window gets a 1920 x 1200 canvas.
- A window beyond the range gets the canvas of the nearest end of the range and the stage letterboxes. A 2560 x 1080 window gets a 2520 x 1080 canvas with a 20 px band on each side. The bands show the background colour of the theme (`--pnx-bg`), so they read as part of the slide.

Phones and tablets follow the same rules, without a layout of their own: a portrait screen is narrower than 4:3, so it shows the whole 1920 x 1440 slide at the full screen width, centred, with bands above and below. 4:3 stays the narrowest shape, rather than a portrait shape such as 3:4, because the layouts are designed for landscape slides and would otherwise need a second design. The speaker page keeps its desktop layout.

The canvas size is in whole px. The runtime computes it again whenever the window changes, so a deck reflows while the window is resized.

On a `fill` stage the layouts use the extra width in this way:

- The content area grows with the canvas up to 2160 px wide and stays centred. On a wider canvas the side margins take the rest, snapped to the 8 px grid.
- Lines of running text (leads, card, step and event texts, link notes, quotes and statements) stop at 1500 px, so a line stays readable.
- Grids, cards, columns and tables share the extra width, because they size themselves in fractions of the content area.
- The footer, the slide number, the progress bar, the pnyx mark, layers and backgrounds sit on the slide and follow its size. The footer text and the kicker grow with a taller canvas, as on the `16:10` and `4:3` stages.

The numbers come from `stage.fill` in `config/theme.yaml`: `base`, `narrowest`, `widest`, `content`, `measure`, `export` and `lint`.

## Sizes for layout authors

Every stage, fixed or `fill`, sets these custom properties on `.pnx-stage`, and slides inherit them:

| Property | Value |
| --- | --- |
| `--pnx-w`, `--pnx-h` | The canvas size as plain numbers, such as `2160` and `1080`. |
| `--pnx-stage-w`, `--pnx-stage-h` | The canvas size as lengths, such as `2160px`. |
| `--pnx-u` | One hundredth of the canvas height, as a length. |

On a `fill` stage each slide is also a size container named `pnx-slide`, so `cqw` and `cqh` measure the slide unless an element in between is a container of its own. Author stylesheets take `@media` but not `@container` rules. Viewport units (`vw`, `vh`) describe the browser window, not the slide, and break in exports and previews: use the properties above instead. [Write a layout](../how-to/write-a-layout.md#how-does-a-layout-fit-every-stage-shape) shows them in use.

## Exports, print and previews

A picture of a `fill` deck needs a window size. PDF, PNG, `pnyx render`, the handout, PowerPoint and the print stylesheet use the export size, 1920 x 1080 by default, which gives the base canvas. `--size <w,h>` on `pnyx export pdf` and `pnyx export png`, or `--size WxH` on `pnyx render`, names another window size. The export then has the canvas of that window, so `--size 2560,1080` writes 2520 x 1080 px pages. A fixed shape keeps its own size and ignores `--size`.

The speaker page previews show the slides at the export size, because the window of the audience can have any shape. The pointer, the marks and the drawings are stored as fractions of the slide, so they land on the same part of the slide in every window.

## Lint

The browser lint measures a fixed stage once, at its own size. It measures a `fill` deck at three windows: 1920 x 1080, 1440 x 900 and 2560 x 1080. A finding that comes up at every window is listed once. A finding that comes up at some windows only names them after its selector, such as `#s-results p (2560x1080)`, and `--json` lists them in `viewports`. See [lint a deck](../how-to/lint-a-deck.md).
