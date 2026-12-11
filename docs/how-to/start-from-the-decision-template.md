# Start from the decision template

The decision template is a deck for a management decision: a live cost model with sliders, a what-if switch between three options, a break-even chart, a tornado chart, thresholds, small multiples, a decision matrix and a closing ask. It is a normal pnyx project. The text is in `deck.md`, the look is a theme and a few layouts, and the model is a data file. `examples/decision-deck` is a finished sample made from it (build versus buy an internal tool, with invented numbers).

## How do I create a deck from it?

The template lives in `examples/templates/decision-deck`. Copy the folder into your user templates once, then create a deck:

```sh
mkdir -p ~/.config/pnyx/templates
cp -r examples/templates/decision-deck ~/.config/pnyx/templates/
npx @pnyx/cli new my-decision --template decision-deck --title "My decision" --yes
cd my-decision
npx @pnyx/cli dev
```

A folder `templates/decision-deck` next to where you run `pnyx new` works too, see [`template list`](../reference/cli.md#template-list). `pnyx dev` serves the deck and the [speaker page](present.md). Press `S` on the deck page to open it.

## What does the template contain?

| Part | What it does |
| --- | --- |
| `deck.md` | The slides. Each one is a `custom` slide with a layout (`dd-title`, `dd-hero`, `dd-chart` and so on). The words, labels and sources are here. |
| `scripts/10-model.js` | The model: inputs, formulas, three options, outputs and the settings of each chart. |
| `scripts/20-engine.js` | The code that runs the model, draws the charts and handles the keys. You do not edit it to change the topic. |
| `layouts/dd-*` | One layout per kind of slide, with its own CSS. |
| `custom.css` | The shared look: the background, the type scale, the cards. |
| `themes/decision/theme.pnyx` | Colours, fonts, slide number, progress bar and the motion of the deck. |
| `icons/dd-*.svg` | The icons of the risk slide. |
| `pnyx.config.yaml` | Turns the browser lint off, see [why the lint is off](#why-is-the-lint-off). |

The deck uses `trust: custom`, because the model runs as a script in the page. Read [trust levels](trust-levels.md) before you use a template from another source. The script has no network and no `eval`: formulas are read by a small parser of its own that knows numbers, references, `+ - * /`, brackets and the functions `min`, `max`, `ceil`, `floor`, `round` and `abs`.

## How do I change the topic?

1. Edit `deck.md`: headings, labels, notes and sources of every slide. Delete a slide to remove it, copy a block to add one, move blocks to reorder. The slide numbers follow.
2. Edit `scripts/10-model.js`: the inputs and their defaults, the cost categories, the three options with a formula per category, and the settings of the charts.
3. Optionally edit `themes/decision/theme.pnyx` and the option colours in the model for another look.

Run `npx @pnyx/cli validate` after each step. A mistake in the model shows a red message on the deck page that names the field.

## What goes into the text of a slide?

Fields are text or inline markdown. A live number is written `{path|format}` or `{path|format|class}`:

| Write | Result |
| --- | --- |
| `{in.users\|int}` | The input `users`, formatted as an integer. |
| `{A.tco\|money}` | The total cost of option A, as `$974k`. |
| `{save\|money\|c-2}` | The saving, in the colour of option 2. |
| `{=4.44\|curM}` | A fixed number with a format. |
| `*word*` | Accent colour (option 2). |
| `` `word` `` | Colour of option 1. |
| `**word**` | Bold, or the colour of option 3 in headings. |

Paths are `in.<input>`, `d.<derived>`, `<optionId>.<field>` (every category id, `annual`, `once`, `tco`, `gross`, `perUnit`), `S.<field>` for the option chosen with the what-if switch, an output id, and the built-in results `save`, `monthlySave`, `payback`, `paybackMonth`, `costOnly`, `leverBE`, `leverPilot`, `years` and `yearsLabel`. Formats are `plain`, `int`, `dec1`, `dec2`, `pct`, `pct0`, `money`, `money0`, `moneys`, `cur2`, `curM`, `months`, `monthsBig` and `text`.

## What is in the model file?

`window.DD_MODEL` has `format` (currency, locale), `ui` (a few interface strings), `model` and `charts`.

- `model.inputs`: `{ id, label, value, slider, min, max, step, fmt, suffix, short }`. A slider input becomes a slider, the others number fields.
- `model.derived` and `model.outputs`: `{ id, expr }`. Derived values are computed before the options, outputs after them.
- `model.categories`: the yearly cost lines. `credit: true` marks a benefit that is subtracted.
- `model.options`: exactly three, with `id`, `name`, `short`, `color`, `desc`, `drivers`, `costs` (one formula per category), `once` and `upfront`. A later option may use `A.fees`.
- `model.horizon`, `perUnit`, `compare` and `lever`: which input is the horizon, which one counts units, which two options the saving compares, and which input the pilot threshold is solved for.
- `charts`: `bars`, `span`, `breakdown`, `tornado`, `thresholds`, `multiples` and `matrix`, one entry for each slide that draws from the model.

`examples/decision-deck/scripts/10-model.js` is a complete example.

## Which keys does it add?

The deck keeps every key of the [deck page](../reference/keyboard.md). `Alt+1`, `Alt+2` and `Alt+3` pick the what-if option, because plain digits go to a slide. The switch in the bottom left corner does the same. Sliders and number fields keep what you typed and the model is saved in the browser of the presenter.

## Why is the lint off?

The look is a design with small mono labels, thin lines and low-contrast captions, and the browser lint flags them (`E_LINT_FONT_TOO_SMALL`, `E_LINT_LOW_CONTRAST`, `E_LINT_OUTSIDE_SAFE_AREA`, `E_LINT_TEXT_OVERLAP`, `E_LINT_PRESENTER_TEXT`). The project config sets `lint: false`, so `pnyx build` runs the deck checks and skips the browser lint. Everything else works as usual: `validate`, `dev`, the speaker page, the overview and [export](export.md). If your venue needs the lint, raise the sizes in the layout CSS.

## What does it not do natively yet?

The model, the inputs and the charts run in a script because the format has no model block, no chart kinds for waterfalls, tornado charts and small multiples, and no live numbers in text. The deck uses the native transitions (`wipe`, `iris`, `rise`) and `transition: morph` with `data-morph` for the numbers that fly from the title to the next slide. The letters that scatter when the title leaves are not reproduced.
