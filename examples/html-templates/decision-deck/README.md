# Decision deck template

A hand-made HTML deck for management decisions: a title that morphs into the next slide, a live cost model with sliders, a what-if toggle between three options, an animated break-even chart, a tornado chart, thresholds, small multiples, a decision matrix and a closing ask. It is one file with no dependencies and no network requests. It opens from the file system.

All topic text, all numbers and the whole model live in one block at the top of the file. The engine below that block contains no topic text, so you can reuse the deck for another decision by editing the block only.

| Folder | What it is |
| --- | --- |
| `template/index.html` | The engine with a neutral placeholder content block. Start here. |
| `samples/build-vs-buy/index.html` | A finished second deck made from the template: build versus buy an internal tool, with invented, illustrative numbers. |

pnyx itself does not render these files. They are standalone pages, kept here as reusable examples next to the pnyx decks.

## Open it

Double-click `index.html`, or open it with `file://` in a current browser. It was tested in Chromium. There is nothing to build or install. The deck scales to any window and is designed for 1920 by 1080.

- `index.html#7` opens slide 7, `#7.1` opens slide 7 at build step 1.
- `index.html?still` shows everything at once, without motion. The deck does the same when the system asks for reduced motion.
- `index.html?notes` shows the speaker notes of every slide as a printable page.

## Swap the topic in three steps

1. Copy `template/index.html` to a new folder and open the copy in an editor.
2. Edit the `DECK` block at the top: the `model` first (inputs, categories, three options with their cost formulas), then the `slides`. Delete the slides you do not need, copy the ones you want twice.
3. Open the file in a browser. A mistake in the block shows a red error box that names the field.

An agent can do the same: it only has to produce a new `DECK` object and keep the engine as is.

## Keys

| Key | Action |
| --- | --- |
| `→`, `space`, `Enter` | Next build step, then next slide |
| `←`, `shift+space`, `Backspace` | Back |
| `Home`, `End` | First, last slide |
| `O` | Overview grid, click a slide to jump |
| `N` | Speaker notes with a timer and the next title |
| `L` | Laser pointer |
| `P` | Pause the looping animations |
| `A` | Auto-play, any key stops it |
| `F` | Fullscreen |
| `1`, `2`, `3` | What-if: option 1, 2 or 3 |
| `W` | Cycle the what-if option |
| `D`, `shift+D` | Open the live-demo link, edit it. The link is stored in this browser only |
| `S` | Still mode: everything visible, no motion |
| `?` | List of keys |

Slider and field changes, the selected option and the demo link are saved in the browser's local storage under `meta.storageKey`. Reset restores the defaults and offers undo.

## The content block

The block is a plain JavaScript object called `DECK` with the keys `meta`, `format`, `ui`, `model` and `slides`.

### Text markup

Every text field accepts this small markup. Everything else is escaped.

| Markup | Result |
| --- | --- |
| `**bold**` | Strong text |
| `==accent==` | The accent colour (the colour of option 2) |
| `[[1:text]]` | A colour token: `1`, `2`, `3` are the option colours, `w` is the warning colour, `m` is muted |
| `{{path\|fmt\|class}}` | A live number that follows the model, for example `{{in.units\|int}}` or `{{save\|money\|c-2}}`. `class` is optional: `hl`, `c-1`, `c-2`, `c-3`, `c-w` |
| `\n` | Line break |

Headings of the `hero` slide are plain text, because the letters assemble one by one. Headings of other slides take the markup.

### Paths

| Path | Meaning |
| --- | --- |
| `in.<id>` | The current value of an input |
| `d.<id>` | A derived value |
| `<optionId>.<field>` | A result of an option: every category id, and `annual`, `once`, `upfront`, `credit`, `tco`, `gross`, `perUnit` |
| `S.<field>` | The same for the option selected in the what-if toggle |
| `<outputId>` | An output you defined |
| `save`, `monthlySave`, `payback`, `paybackMonth`, `costOnly`, `leverBE`, `leverPilot`, `years`, `yearsLabel` | Built-in results of the comparison, see below |

### Formats

`plain`, `int`, `dec1`, `dec2`, `pct` (a ratio such as 0.46 shows as 46%), `pct0` (46 shows as 46%), `money` (compact: $1.25M, $98k, $950), `money0` (whole currency units), `moneys` (money with a sign), `cur2` (two decimals), `curM` (millions with two decimals), `months` (`8 mo`), `monthsBig` (`M8`), `text`.

### `meta`

| Field | Meaning |
| --- | --- |
| `title` | Browser tab title and title of the notes page |
| `lang` | `lang` attribute of the page |
| `storageKey` | Prefix of the local-storage keys. Use a different one for every deck |
| `illustrative` | Text of the small badge that marks assumptions. Keep it: the deck must say that numbers are illustrative |
| `pnyxMark` | Default `true`: a small, quiet pnyx mark in the bottom-left corner of every slide, linking to the pnyx site, as on pnyx decks. Set `false` to remove it |

### `format`

`currency` (symbol put in front of amounts), `locale` (digit grouping, for example `de-DE`), `monthShort`, `monthPrefix`, `lessThanMonth`, `never` and `none` (words shown instead of a payback).

### `ui`

Optional. Replaces any interface string, for example to translate the deck. The keys are the ones in the `UI` object at the top of the engine (`reset`, `undo`, `whatIf`, `keyList`, `thrStay`, and so on).

### `model`

The model compares three options. Option A is usually the status quo.

| Field | Meaning |
| --- | --- |
| `horizon` | Id of the input that holds the horizon in years |
| `horizonLabel` | Pattern for `yearsLabel`, for example `{n}-year` |
| `perUnit.count` | Id of the input that counts users, seats or sites. Used for the cost per unit per month |
| `compare.from`, `compare.to` | Option ids. `save` is `from.tco - to.tco`. Payback is the time until `to` has paid back its extra one-time cost |
| `lever` | Optional input id. The model solves for the value of this input at which the saving is zero (`leverBE`). `leverPilot` is that value rounded up, at least 1 |
| `onceLabel` | Name of the one-time cost bar and legend entry |
| `inputs` | See below |
| `derived` | Values computed before the options: `{ id, expr }` |
| `categories` | Yearly cost lines: `{ id, label, color, credit? }`. `credit: true` marks a benefit that is subtracted. It is drawn hatched and left out of `costOnly` |
| `options` | Exactly three, see below |
| `outputs` | Values computed after the options: `{ id, expr }`. Use them for shares, thresholds and budgets |

An input is `{ id, label, value, slider, min, max, step, fmt, suffix, short }`. With `slider: true` it becomes a slider on the model slide (`min`, `max` and `step` set the range). Otherwise it becomes a number field labelled `short`, and `min` and `max`, if given, clamp what is typed. Eight sliders and up to about twenty fields fit on the slide.

An option is `{ id, name, short, color, desc, drivers, art, costs, once, upfront }`.

- `id` is one capital letter. It is also a variable name in formulas.
- `color` is a hex colour. The three option colours are used for all charts, tags and buttons.
- `costs` maps a category id to a yearly cost formula. A missing category costs 0.
- `once` is the one-time cost, `upfront` is the cash out in month 1 (it defaults to `once`).
- `art.caption` is the text under the drawing on the options slide. `art.svg` may hold your own SVG markup (inside a `0 0 420 250` view box) instead of the generic drawing. It is inserted as it is, so only put your own markup there.

### Formulas

A formula is a JavaScript expression. It sees every input id, every derived id, every output id that comes before it, and the options defined before it (`A.fees`, `B.tco`), plus `Math`. An option can therefore be written as a mix of earlier options:

```js
fees: 'A.fees * mixShare / 100 + B.fees * (1 - mixShare / 100)'
```

Ids of inputs, derived values, outputs and options must be different valid JavaScript names. The names `annual`, `once`, `upfront`, `credit`, `tco`, `gross` and `perUnit` cannot be category ids. A formula with a typo shows an error that names the field and the formula. Because a formula is evaluated as code, only use content you wrote or trust.

### Built-in results

| Name | Meaning |
| --- | --- |
| `save` | `tco` of `compare.from` minus `tco` of `compare.to` |
| `monthlySave` | Saving per month after the one-time cost |
| `payback` | Months until `to` has paid back, `Infinity` if it never does |
| `paybackMonth` | `payback` rounded up to a whole month, at least 1 |
| `costOnly` | `save` without the credit categories |
| `leverBE`, `leverPilot` | See `lever` |
| `years`, `yearsLabel` | The horizon and its label |

### `slides`

An array. Each slide has `type`, `title` (the name in the notes panel and the overview), `section` and `tag` (the small header line, numbered automatically), `notes` (speaker notes) and optionally `trans` (`wipe`, `iris` or `rise`, the transition used when entering the slide) and `id`. Build steps use the same order as the slide: a second press reveals the next element.

A number in a card or headline is `{ bind: 'path', fmt: 'money' }`, a fixed number is `{ val: 4.44, fmt: 'curM' }`, plain text is `{ text: '3' }`. All three take `suffix`, `color` and `shared`. Two numbers with the same `shared` key on neighbouring slides fly into each other during the transition.

| Type | Fields | At most once |
| --- | --- | --- |
| `title` | `meta.left`, `meta.right`, `kicker`, `words` (one or two big words), `connector`, `sub`, `chips` (`value`, `label`), `artCaption` | |
| `hero` | `heading`, `label`, `value`, `valueColor`, `text`, `cards` (`label`, `value`, `text`), `source` | |
| `options` | `heading`. The cards come from `model.options` | |
| `bars` | `heading`, `label`, `value`, `sublabel`, `text`, `chart` (`caption`, `highlight`, `fmt`, `max`, `items` with `label`, `value`, `color`), `source` | |
| `cards` | `heading`, `cards` (`label`, `value`, `text`, `flag`, `accent`), optional `span` (a bar chart over years: `axisMax`, `axisWord`, `startLabel`, `title`, `bars` with `years`, `color`, `text`, and a `marker` with `at` and `label`), `source` | |
| `breakdown` | `heading`, `option`, `highlight`, `centerLabel`, `label`, `value`, `parts` (`cat`, `label`, `detail`), `source` | |
| `model` | `heading`, `badge`, `kpis` (`label`, `values` with `bind`, `fmt`, `color`, `hero`, `small`) | yes |
| `waterfall` | `heading`, `source`. Drawn from `compare` and the categories | |
| `breakeven` | `heading.cross`, `heading.none`, `label`, `text` | yes |
| `whatif` | `heading`, `labels` (`perUnit`, `tco`, `annual`, `upfront`), `stackLabel`, `cmpSuffix` | yes |
| `tornado` | `heading` (use `{{top\|text\|hl}}`), `params` (`input`, `label`, `short`, `lo`, `hi`, `fmt`, `suffix`), `top`, `zeroLabel`, `todayLabel`, `source` | |
| `thresholds` | `heading`, `items` (`input`, `question`, `range`, `fmt`, `suffix`), `source` | |
| `multiples` | `heading`, `rows` and `cols` (`input`, `values`, `fmt`, `label`), `source` | |
| `ledger` | `heading`, `items` (`icon`, `color`, `title`, `text`, `tag` with `text` and `color`), `source` | |
| `spotlight` | `heading`, `label`, `value`, `valueColor`, `text`, `cards` (`label`, `labelColor`, `text`), `source` | |
| `matrix` | `heading`, `recommend` (option id), `criterionLabel`, `weightLabel`, `scoreLabel`, `criteria` (`label`, `weight`, `scores` in option order), `text`, `footnote` | yes |
| `plan` | `heading`, `weeks`, `phases` (`from`, `to`, `color`, `label`, `detail`), `metrics` (`label`, `value`, `text`) | |
| `ask` | `heading`, `label`, `value`, `items` (`lead`, `text`), `button`, `stamp` | yes |
| `points` | `heading`, `text`, `items` (`lead`, `text`), `source`. A plain list slide | |
| `sources` | `heading`, `items` (`text`, `ref`), `method` (`label`, `text`, `ref`) | |

Icons for `ledger`: `signal`, `chip`, `lock`, `shield`, `globe`, `bolt`, `trend`, `rings`, `clock`, `people`, `coin`, `warn`, `puzzle`, `gear`. Tag colours are `1`, `2`, `3` and `n` (neutral). The `tornado` slide ranks the params by swing and draws the top nine. The `thresholds` slide shows six items, and items 4 to 6 appear on the second step.

## Add or remove slides

Delete an object from `slides` to remove a slide, copy one to add it, and reorder by moving objects. The numbers in the header, the overview, the progress bar and the notes follow. The slide types marked "at most once" use fixed element ids and may appear once per deck. A deck without a `model`, `whatif`, `breakeven`, `matrix` or `ask` slide works too: those parts of the engine switch off.

## Define the model

1. List what you can change: team size, price, effort, a benefit per unit. Make each one an input. Put the ones people will want to drag on sliders and the rest into number fields.
2. List the yearly cost lines as categories. Mark benefits as `credit`.
3. Write one formula per option and category. Express the third option in terms of the first two when it is a mix.
4. Add `outputs` for shares and budgets you quote in headlines.
5. Point `compare` at the two options whose saving the deck is about, and `lever` at the input that is hardest to know. The break-even and the trial threshold come from it.

## What stays fixed

The engine always draws three options, one comparison and the layouts above. The look (dark stage, fonts, motion) is in the style block at the top of the file. The deck keeps saying that the numbers are illustrative assumptions: change `meta.illustrative` or the notes only once the numbers are sourced.
