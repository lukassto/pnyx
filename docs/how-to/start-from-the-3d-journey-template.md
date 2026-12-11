# Start from the 3D journey template

The `world-journey` template makes a deck that is a flight. The camera moves through a procedural 3D city that fills the whole window behind the slides, and each slide is a stop with its own sky, fog and landmark. pnyx still owns the slides, the steps, the speaker notes, the overview, the keyboard and the export. A script draws the city and flies the camera to the stop of the slide that is on show. `examples/space-journey` is a complete deck made from the template.

The template needs `trust: custom`, because the world is drawn by a script, see [trust levels](trust-levels.md#how-do-scripts-work-at-custom). Read the scripts before you present a deck that someone else made.

## How do I create the deck?

```sh
npx @pnyx/cli new my-journey --template world-journey --title "My journey"
cd my-journey
npx @pnyx/cli build
```

Open `dist/index.html`. Press `→` to take off. `npx @pnyx/cli template show world-journey` lists the variables of the template.

## What is in the folder?

| File | What it holds |
| --- | --- |
| `deck.md` | The words: every stop is a slide with its headline, text cards, numeral and speaker notes. |
| `custom.js` | The scene data: how the city is generated, the moods, and per slide id the landmark, camera and diagram. |
| `scripts/engine.js` | The WebGL renderer. It has no topic text and needs no edits. |
| `themes/journey/` | The theme pack: colours, the overlay look in `custom.css` and the slide layouts. |

## How do I change the topic?

1. Edit the slides in `deck.md`. Keep each card to two sentences, and name the source of every number in the caption or in the notes.
2. In `custom.js`, give each slide id a `mood` and a `landmark`. A stop with no landmark of its own gets the default of its layout.
3. Build and look. An unknown mood, landmark or layout is reported by name in a red message on the page.

## Which layouts are there?

A stop is a `custom` slide with one of these layouts. The first slide is a `title` slide and the last one uses `stop-outro`.

| Layout | Fields | Default landmark |
| --- | --- | --- |
| `stop` | `kicker`, `title`, `blocks` (`text`, `step`), `num`, `unit`, `caption`, `numStep`, `badge`, `side`, `facts` (`value`, `unit`, `label`, `step`) | `hub` |
| `stop-diagram` | the fields of `stop`, and `captions`, one per step | `mesh` |
| `stop-terminal` | the fields of `stop`, `termName` and `lines` (`step`, `kind`, `text`) | `halls` |
| `stop-timeline` | the fields of `stop` and `events` (`label`, `text`, up to 12) | `boulevard` |
| `stop-demo` | the fields of `stop`, `demoLabel` and `demoNote` | `portal` |
| `stop-outro` | `kicker`, `title`, `blocks`, `closingTitle` and `closingSub` | none |

A card appears on its `step`: `"0"` shows with the slide, `"1"` after the first `→`. The number of steps of a slide is the highest step plus one, and a timeline flies one group of events per step. Steps are written as quoted text. A terminal line has a `kind`: `c` for a typed command, `o` for output, `d` for dim output and `k` for an accent comment.

## What goes into custom.js?

`window.JOURNEY` has these fields:

| Field | Meaning |
| --- | --- |
| `world` | `seed`, `spacing`, `sway`, `width`, `cell`, `buildingColor`, `buildings.style` (`towers`, `slabs` or `needles`), `density`, `heights`, `ambientLinks` and `water`. The same seed gives the same city. |
| `moods` | Named palettes: sky (`zen`, `hor`), `fog`, `ground`, accent `acc`, lit windows `warm`, `stars`, `lit`, fog density `den`, `grid`, `sepia`, `bloom` and `sun`. Time of day is the combination. |
| `defaultMood` | The mood of a slide that names none. |
| `closing` | `seconds` the lights take to go out at the end, an optional `beacon` and `cams`. |
| `models` | Voxel sculptures for the `voxel` landmark, made of `ellipsoid`, `box`, `cylinder` and `capsule` shapes. |
| `scenes` | One entry per slide id: `mood`, `landmark`, `cam`, `at` and the data of a diagram, a terminal palette or a demo link. |

The landmarks are `nodes`, `mesh`, `hub`, `cables`, `halls`, `voxel`, `portal`, `orbits` and `boulevard`. `cam` takes `{ az, el, dist, shift, lift }` to orbit the landmark, or `{ pos, look }` relative to it, and an array gives one camera per step. The comments in `custom.js` of the template name every option.

## What does pnyx do and what does the script do?

The keys, the overview, the speaker window, the notes, sync, the progress bar and the pnyx mark are pnyx. The script listens to the runtime events `pnx:enter`, `pnx:step`, `pnx:pause` and `pnx:resume` (see [hooks](../reference/runtime-contract.md#hooks)), flies the camera to the stop and shows the slide text when the camera is most of the way there. The cards that leave at the closing step follow `--pnx-step` in CSS. It also adds the controls of a demo stop and the typing of a terminal stop.

The page falls back to a flat 2D version when WebGL2 is missing or with `?flat`. With reduced motion, `?static` and in print the flights become cuts and the scene freezes. An export draws one still frame of the city behind every slide.

The camera is framed by the window, so a wide window shows more of the city at the sides and a tall one less, while the slide text stays in the stage. Drag the mouse to look around. The view returns by itself. The render scale adapts to the frame rate, between half and full resolution, and `?q=0.6` fixes it.

## What cannot pnyx do yet?

The template works around these gaps with the project script:

- A script cannot read a data file of the project, so the scene data is a script (`custom.js`) and not `world.json`.
- A layout field holds at most 400 characters and a list at most 12 entries, so terminal scripts and timelines are short.
- A script that starts after the deck page is not told about the slide that is already on show, so the engine reads the page once.
- A layout rule cannot select `data-pnx-step` or other attributes with `pnx` in them, so the layouts use the `--pnx-step` custom property.
- A layout cannot hold form controls and cannot carry scene data in attributes, so the demo controls are made by the script and the scene data sits in `custom.js`.
- The overview and the speaker page show the slide text without the city.

## Why is the lint gate off?

The project sets `lint: false`. The browser lint judges text on the theme background, not on the city behind the slides, and this design uses small type, labels in the scene and one layout for most stops. The rules that fight it are `E_LINT_FONT_TOO_SMALL`, `E_LINT_LOW_CONTRAST`, `E_LINT_OFF_TOKEN_COLOR`, `E_LINT_ORPHAN_WORD`, `E_LINT_OUTSIDE_SAFE_AREA`, `E_LINT_REPEATED_LAYOUT`, `E_LINT_TITLE_MISALIGNED` and `E_LINT_TOO_MANY_SIZES`. The deck checks (`pnyx validate`) still run.
