# Stage reference

The stage is the box every slide is laid out in. By default it is the browser window itself. The [slide types reference](slide-types.md) describes what the layouts draw on it, and [make the deck fill the browser](../how-to/fill-the-browser.md) shows the settings in use.

## Shapes

The shape comes from `--aspect` on the CLI (or the render option `aspect`), then `aspect` in `pnyx.config.yaml`, then the deck field `aspect`, then the theme field `aspect`. The default is `fill`.

The default changed from a fixed 16:9 stage to `fill`. Set `aspect: 16:9` in the deck, the theme or `pnyx.config.yaml` to get the old frame back.

| Shape | What it is |
| --- | --- |
| `fill` (default) | The stage is the window, for any window between 4:3 and 12:5, which takes in ultra-wide 3440 x 1440 screens. Beyond that range the theme background runs to the window edges. |
| `16:9`, `16:10`, `4:3` | A fixed frame for older projectors or fixed-format exports: 1920 design units wide and 1080, 1200 or 1440 high, scaled to fit the window, with bands where the window has another shape. |

## The fill stage

Layouts are sized in design units, which the runtime scales to the window with one transform, so every size is a share of the stage. The fill stage takes the window's shape, clamped between 4:3 (the narrowest) and 12:5 (the widest). Its canvas is never smaller than 2560 x 1440 units at `typeScale` 1:

- A window wider than 16:9 keeps the canvas 1440 units high and widens it. A 1728 x 1000 window and a 3440 x 1440 window get no band: their canvases are 2560 x 1481 and 3440 x 1440 units. A 3840 x 1440 window is wider than 12:5: its canvas is 3456 x 1440 units, with the theme background in the 192 px on each side.
- A window narrower than 16:9 keeps the canvas 2560 units wide and makes it taller. A 1440 x 900 window gets a 2560 x 1600 canvas.
- A window beyond the range gets the canvas of the nearest end of the range, and the theme background (`--pnx-bg`) fills the rest of the window.

Phones and tablets follow the same rules, without a layout of their own. A portrait screen is narrower than 4:3, so it shows the whole 4:3 slide at the full screen width, centred, with the theme background above and below. 4:3 stays the narrowest shape, rather than a portrait shape such as 3:4, because the layouts are designed for landscape slides. The speaker page keeps its desktop layout.

The canvas keeps the window's shape to within the rounding of whole units. In that case the stage is scaled to cover the window, so no hairline of another colour shows at an edge, and at most 1 percent of the canvas is cropped, well inside the content inset. Where the window is beyond the range, the stage is centred and the window shows the background colour of the slide on show, so a slide with a background of its own has no band of the deck colour beside it.

The canvas size is in whole units. The runtime computes it again whenever the window changes, so a deck reflows while the window is resized.

### Type and spacing

At `typeScale` 1 the text is sized for a screen, as shares of a 16:9 stage height: body text 2.6 percent, captions 1.8 percent, slide titles 5.6 percent, statements 6.4 percent and the title of the deck 6.7 percent. At 1000 px of window height that is body text of about 26 px.

The content sits a small inset from every edge: 1.8 percent of the stage width, rounded down to the 8 unit grid (about 27 px in a 1728 px window). The title, the content, the footer, the logo and the pnyx mark share it, while backgrounds, layers and pictures run to the edges. Grids, cards, columns and tables use the whole width between the insets. Only running text (leads, quotes, statements, link notes) stops at a line of 38 em.

| `density` | `typeScale` | Inset |
| --- | --- | --- |
| `compact` | 0.9 | 1.5 percent of the width |
| `comfortable` (default) | 1 | 1.8 percent of the width |
| `roomy` | 1.25 | 5 percent of the width |

`density` is a deck field. `typeScale` sets the size alone, from 0.75 to 1.333, and wins over the scale of a density: `--scale` on the CLI, then `typeScale` in `pnyx.config.yaml`, then the deck, then a deck `density`, then the theme. For a large room raise `typeScale` to 1.3. A higher `typeScale` makes the canvas smaller, so text, cards, gaps and corners grow together.

Icons, dots, badges, arrows and the pnyx mark are drawn for a 1920 unit wide canvas. On a `fill` stage they grow with the canvas width, from 1.33 at the smallest canvas up to 1.8, so they keep their share of the slide next to the text. `--pnx-k` holds that factor (1 on a fixed frame), and the footer text uses it too. Glyphs such as the number in a step badge, the cross and the check of a comparison and the dots of a timeline are centred on their shape by construction.

The page controls, the counter and the corner handle sit outside the stage. They follow the window height instead: 1 up to 900 px, growing to 1.6 at 1440 px and above, through `--pnx-ui` on the page.

The numbers come from `stage.fill` in `config/theme.yaml`.

## Sizes for layout authors

Every stage, fixed or `fill`, sets these custom properties on `.pnx-stage`, and slides inherit them:

| Property | Value |
| --- | --- |
| `--pnx-w`, `--pnx-h` | The canvas size in units as plain numbers, such as `2560` and `1600`. |
| `--pnx-stage-w`, `--pnx-stage-h` | The canvas size as lengths. |
| `--pnx-u` | One hundredth of the canvas height, as a length. |

On a `fill` stage each slide is also a size container named `pnx-slide`, so `cqw` and `cqh` measure the slide unless an element in between is a container of its own. Author stylesheets take `@media` but not `@container` rules. Viewport units (`vw`, `vh`) describe the browser window, not the slide, and break in exports and previews: use the properties above instead. [Write a layout](../how-to/write-a-layout.md#how-does-a-layout-fit-every-stage-shape) shows them in use.

## Exports, print and previews

A picture of a `fill` deck needs a window size. PDF, PNG, `pnyx render`, the handout, PowerPoint and the print stylesheet use a 2560 x 1440 window by default. `--size <w,h>` on `pnyx export pdf` and `pnyx export png`, or `--size WxH` on `pnyx render`, names another window size. PNG files have the window size, PDF pages the shape of the canvas of that window. A fixed frame keeps its own size and ignores `--size`.

The speaker page previews show the slides at the export window, because the window of the audience can have any shape. The pointer, the marks and the drawings are stored as fractions of the slide, so they land on the same part of the slide in every window.

## Lint

The browser lint measures a fixed frame once, at its own size, against fixed limits in design units. It measures a `fill` deck at five windows: 1440 x 900, 1728 x 1117, 2560 x 1440, 3440 x 1440 and a phone in portrait, 390 x 844. On the fill stage the limits are shares of the stage: text at least 1.4 percent of the stage height, body text at least 2 percent, and a safe margin of 2 percent, where the height is at most 9/16 of the width, so a tall phone canvas is judged like a 16:9 screen. A finding that comes up at every window is listed once. A finding that comes up at some windows only names them after its selector, such as `#s-results p (3440x1440)`, and `--json` lists them in `viewports`. See [lint a deck](../how-to/lint-a-deck.md).
