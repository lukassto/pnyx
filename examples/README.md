# Examples

Neutral example decks, written for this repository. Each one validates with no warnings and builds without errors. A test copies every folder, runs `pnyx validate`, `pnyx build` and the browser lint on it and checks the notes and the timings, so an example cannot rot. Every example uses the default `fill` stage and fills the browser window. `examples/*/dist` is generated and git-ignored.

| Folder | What it shows | Slides | Minutes | Theme |
| --- | --- | --- | --- | --- |
| `starter` | Every built-in slide type except `html`, `custom` and `diagram`, once, with an image and a local video. | 19 | 10 | `cyan-mint` |
| `showcase` | Trust level `extended`: a custom layout, a component, a local icon, backgrounds and motion. | 7 | 8 | `bold-gradient` |
| `talk-30min` | A 30 minute talk on reviewing a pull request. Many slide types, a timing on every slide that sums to the duration, and real speaker notes. | 18 | 30 | `clean-light` |
| `lightning-5min` | A five minute lightning talk. Seven slides with very little text. | 7 | 5 | `mono-bw` |
| `intro-de` | German. `lang: de` switches the interface messages of the deck and the speaker page. | 8 | 8 | `warm-editorial` |
| `intro-ru` | Russian, in Cyrillic, with a theme whose fonts draw every letter (the `cyrillic-glyphs` lint rule checks that). | 8 | 8 | `clean-light` |
| `visuals` | Charts (bar, line, donut), a Mermaid diagram, inline icons, image frames and duotone, code steps and a slide in another language. Building it needs Playwright and `mermaid`. | 9 | 8 | `cyan-mint` |
| `media` | Video and live demos: a local video, YouTube and Vimeo slides that stay link cards until a host is accepted, a demo in an embedded page, a demo cue for a program, a QR code and cards with pictures. | 9 | 8 | `cyan-mint` |
| `atelier` | A theme pack with a faded line drawing behind every slide (`layers`), a slide number and a progress bar, motion defaults, six cards, a table with two highlighted columns, a ring of steps with a travelling dot and a row that lights up by itself. Needs `trust: extended` for the stylesheet of the pack. | 15 | 10 | `themes/atelier` |
| `scenes` | The `scene` slide at `strict`: a cycle with a travelling dot, a branch with packets, a layered flow, a before and after slider with a drawn picture, a pipeline, counters, typing commands, and one slide per transition kind, including `glitch` and `morph`. | 10 | 9 | `cyan-mint` |
| `space-journey` | A flight through the history of space exploration, made from the `world-journey` template: a WebGL city behind the slides, one landmark and mood per stop, a typing terminal, an animated diagram, a timeline flight and an editable live link. Needs `trust: custom` for its script. | 12 | 12 | `themes/journey` |
| `tech-talk` | A technical talk: a flowchart with subgraphs drawn without a browser, a code slide with a filename and callouts, steps with commands, numbered cards with code, a table with an empty corner and a list of pitfalls. | 8 | 10 | `cyan-mint` |
| `agent-brief` | The optional `brief` in the frontmatter: thesis, audience, `mustInclude` and `mustAvoid`. | 7 | 8 | `cyan-mint` |

## Templates and samples

`templates/` holds a project template and a sample made from it. They are not decks of their own, so the examples test skips them. `templates/pnyx.config.yaml` makes the folder a template folder: run `pnyx new` from there.

| Folder | What it shows |
| --- | --- |
| `templates/transitions` | The `transitions` template: 14 slides that show 13 transitions, 12 from the script and the morph of pnyx, ten custom layouts, 45 line icons and a script for the transitions that pnyx lacks. Needs `trust: custom`. See [start from the transitions template](../docs/how-to/start-from-the-transitions-template.md). |
| `templates/samples/from-bean-to-cup` | A deck made from the template: the journey of a coffee bean in 15 slides, with its own palette and pictures and a different transition on every slide. |
## HTML templates
| `decision-deck` | A management decision deck made from the decision template: a live cost model with sliders, a what-if switch, break-even, tornado and threshold charts, a decision matrix and a closing ask. Build versus buy an internal tool, with invented numbers. `trust: custom`, runs with the lint off (`lint: false` in its config). | 19 | 20 | `themes/decision` |
| `agent-brief` | The optional `brief` in the frontmatter: thesis, audience, `mustInclude` and `mustAvoid`. | 7 | 8 | `cyan-mint` |

## Templates

`templates/decision-deck` is a project template for `pnyx new --template decision-deck`, see [start from the decision template](../docs/how-to/start-from-the-decision-template.md). `decision-deck` above is a deck made from it.

## Lint warnings

`pnyx build` prints the browser lint warnings of a deck. Warnings never fail a build. The examples are written so that content causes none. The warnings that remain come from the layouts, not from the text:

- `E_LINT_TOO_MANY_SIZES`, `E_LINT_ORPHAN_WORD` and `E_LINT_CENTRED_BODY` on `steps` slides, because the card text is centred in narrow columns.
- `E_LINT_LOW_FILL` on slides with few items, such as `agenda` with six items and the showcase slides with one large block.
- `E_LINT_REPEATED_LAYOUT` and `E_LINT_LOW_FILL` on the `scenes` example, which has many scenes in a row, some of them a single row of nodes.
- `E_LINT_FONT_TOO_SMALL` on a `code` slide when a line is longer than the layout draws at full size.

## Try one

Copy a folder, then work in the copy:

```sh
cp -r examples/talk-30min my-talk
cd my-talk
npx @pnyx/cli validate
npx @pnyx/cli build
```

Open `dist/index.html` and press `S` for the speaker page. The format is described in the [deck format reference](../docs/reference/format.md), and [your first deck](../docs/tutorials/first-deck.md) walks through the commands.
