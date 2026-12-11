# Presenter settings

Every setting of the speaker page. This page is generated from the settings tables in `packages/runtime/src/logic`, and a test fails when it differs. Settings live in the browser (`localStorage`), per browser and not per deck unless the key says `<deckId>`.

## Look settings

These decide what the audience sees: marks, pointer, laser, pen, highlighter, the progress bar and the slide counter. The speaker page sends them to the deck page in a `look` message (see the [sync protocol](sync-protocol.md)), so the deck page needs no settings of its own. The Projector profile sets `boxWidth` to `bold`, `pinSize` to `large`, `pointerSize` to `xl`, `pointerFade` to `5`, `laserSize` to `large`, `laserTrail` to `short`, `penWidth` to `thick`, `hlWidth` to `thick`, `hlOpacity` to `strong`. The Laptop profile sets `pointerSize` to `medium` and leaves the rest at the defaults. Without a profile the pointer is `large`, about 36 px on a 1920 px stage, so it reads from 10 metres; Projector uses `xl` and Laptop `medium`. Pen strokes carry the number of the pen colour, so a changed colour recolours drawings already on the slide.

| Setting | Id | Storage key | Values | Default | Shown under |
| --- | --- | --- | --- | --- | --- |
| Marker colour | `markColor` | `pnyx:mark-color` | `magenta`, `red`, `orange`, `green`, `blue`, `white`, or a typed `#rrggbb` | `magenta` | marks |
| Box outline | `boxWidth` | `pnyx:box-width` | `thin`, `normal`, `bold` | `normal` | marks |
| Pin size | `pinSize` | `pnyx:pin-size` | `small`, `medium`, `large` | `medium` | marks |
| Numbers on marks | `markNumbers` | `pnyx:mark-numbers` | `on`, `off` | `on` | marks |
| Box fill | `boxFill` | `pnyx:box-fill` | `none`, `light`, `medium` | `light` | marks, More |
| Marks fade after | `markFade` | `pnyx:mark-fade` | `off`, `5`, `10`, `30` | `off` | marks, More |
| Clear marks on slide change | `markClear` | `pnyx:mark-clear` | `off`, `on` | `off` | marks, More |
| Style | `pointerStyle` | `pnyx:pointer-style` | `arrow`, `dot`, `ring`, `cross` | `arrow` | pointer |
| Colour | `pointerTone` | `pnyx:pointer-tone` | `black`, `white`, `magenta`, `accent` | `black` | pointer |
| Size | `pointerSize` | `pnyx:pointer-size` | `small`, `medium`, `large`, `xl` | `large` | pointer |
| Pointer fades after | `pointerFade` | `pnyx:pointer-fade` | `1`, `2`, `5`, `never` | `2` | pointer, More |
| Trail | `pointerTrail` | `pnyx:pointer-trail` | `off`, `on` | `off` | pointer, More |
| Colour | `laserColor` | `pnyx:laser-color` | `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta` | `accent` | laser |
| Size | `laserSize` | `pnyx:laser-size` | `small`, `medium`, `large`, `xl` | `medium` | laser |
| Trail | `laserTrail` | `pnyx:laser-trail` | `none`, `short`, `long` | `none` | laser, More |
| Fades after | `laserFade` | `pnyx:laser-fade` | `1`, `2`, `4`, `never` | `4` | laser, More |
| Pen colour | `penColor1` | `pnyx:pen-color1` | `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta` | `accent` | pen |
| Pen width | `penWidth` | `pnyx:pen-width` | `thin`, `normal`, `thick` | `normal` | pen |
| Highlighter width | `hlWidth` | `pnyx:hl-width` | `thin`, `normal`, `thick` | `normal` | pen |
| Pen colour 2 | `penColor2` | `pnyx:pen-color2` | `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta` | `bad` | pen, More |
| Pen colour 3 | `penColor3` | `pnyx:pen-color3` | `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta` | `good` | pen, More |
| Pen colour 4 | `penColor4` | `pnyx:pen-color4` | `accent`, `accent-alt`, `good`, `bad`, `ink`, `yellow`, `blue`, `magenta` | `ink` | pen, More |
| Highlighter strength | `hlOpacity` | `pnyx:hl-opacity` | `light`, `medium`, `strong` | `medium` | pen, More |
| Progress bar | `progressBar` | `pnyx:progress-bar` | `on`, `off` | `on` | deck |
| Slide counter | `slideCounter` | `pnyx:slide-counter` | `on`, `off` | `on` | deck |

## Presenter settings

These stay on this machine and are not sent to the deck page. The deck page reads the delays, the key and touch options and the blank screen colour from the same browser storage, so they apply when both pages run in one browser. `startView` is used when the address has no `?mode`: `auto` keeps what each page does by itself.

| Setting | Id | Storage key | Values | Default | Shown under |
| --- | --- | --- | --- | --- | --- |
| Smoothing | `smoothing` | `pnyx:smoothing` | `off`, `normal`, `strong` | `normal` | pen |
| Keep drawings per slide | `keepDrawings` | `pnyx:keep-drawings` | `on`, `off` | `on` | pen, More |
| Arrangement | `layout` | `pnyx:layout` | `balanced`, `stage`, `notes`, `preview`, `next`, `notes-only`, `custom` | `balanced` | layout |
| Preview side | `previewSide` | `pnyx:preview-side` | `left`, `right` | `left` | layout |
| Preview width | `splitX` | `pnyx:split-x` | `30`, `35`, `40`, `45`, `50`, `55`, `60`, `65`, `70`, `75` | `65` | layout |
| Next slide preview | `nextPreview` | `pnyx:next-preview` | `on`, `off` | `on` | layout |
| Next slide height | `splitY` | `pnyx:split-y` | `20`, `25`, `30`, `35`, `40`, `45`, `50`, `55`, `60` | `35` | layout, More |
| Current slide | `showCurrent` | `pnyx:show-current` | `on`, `off` | `on` | layout, More |
| Notes | `showNotes` | `pnyx:show-notes` | `on`, `off` | `on` | layout, More |
| Timer | `showTimer` | `pnyx:show-timer` | `on`, `off` | `on` | layout, More |
| Slide list | `showSlides` | `pnyx:show-slides` | `on`, `off` | `on` | layout, More |
| Density | `density` | `pnyx:density` | `comfortable`, `compact` | `comfortable` | presenter |
| Start view | `startView` | `pnyx:start-view` | `auto`, `deck`, `presenter`, `split` | `auto` | presenter, More |
| Hide cursor after | `cursorHide` | `pnyx:cursor-hide` | `1`, `2`, `5`, `never` | `2` | presenter, More |
| Deck controls | `chromeHide` | `pnyx:chrome-hide` | `corner`, `2`, `3`, `5`, `never` | `corner` | presenter, More |
| Page keys scroll long notes | `notesScroll` | `pnyx:notes-scroll` | `page`, `shift` | `page` | presenter, More |
| Held keys speed up | `keyAccel` | `pnyx:key-accel` | `on`, `off` | `on` | presenter, More |
| Swipe and edge taps | `touchNav` | `pnyx:touch-nav` | `on`, `off` | `on` | presenter, More |
| Blank screen (B) | `blackout` | `pnyx:blackout` | `black`, `white` | `black` | presenter, More |
| Remember last slide | `rememberSlide` | `pnyx:remember-slide` | `on`, `off` | `on` | presenter, More |
| Click to advance | `clickAdvance` | `pnyx:click-advance` | `off`, `deck`, `both` | `off` | deck |

## Layout

The 9 settings of the layout group arrange the speaker page. `layout` names an arrangement, and choosing one writes the five values of its row, which you can also change one by one:

| `layout` | `splitX` | `splitY` | `showCurrent` | `nextPreview` | `showNotes` |
| --- | --- | --- | --- | --- | --- |
| `balanced` | `65` | `35` | `on` | `on` | `on` |
| `stage` | `35` | `20` | `on` | `on` | `on` |
| `notes` | `40` | `25` | `on` | `on` | `on` |
| `preview` | `75` | `40` | `on` | `on` | `on` |
| `next` | `65` | `55` | `off` | `on` | `on` |
| `notes-only` | `65` | `35` | `off` | `off` | `on` |

`splitX` is the width of the preview column in percent of the page, from 30 to 75 in steps of 5. The default keeps the columns at two to one, and the preview keeps at least 360 px while the side column keeps 300 px. A window too narrow for the stored split shows the nearest one that fits and keeps the stored value, so a wider window gives the arrangement back. `splitY` is the height of the next slide in percent of the side column, from 20 to 60. At its default the next slide takes the width of its column. `previewSide` puts the preview on the left or the right. `stage` is the arrangement for a talk read from notes: the notes get about two thirds of the width, the preview and the next slide are small, and the clock in the bar grows to 40 px so it reads from arm's length. The side, the timer and the slide list are not part of any preset, so a lectern setup survives switching presets.

Changing any of the five values by hand sets `layout` to `custom`, or to the preset whose values it now matches. At least one of `showCurrent`, `nextPreview` and `showNotes` stays on, and turning off the last one is refused with a message. A panel that is off is hidden, not removed: the notes scroll position, notes being edited, drawings and marks stay as they were. `showTimer` hides the timer and the pacing chip in the bar but never stops the timer. `showSlides` hides the Slides tab. With `showCurrent` off the drawing tools other than the pointer are disabled, because they draw on the current slide.

A window of 1000 px or less shows one column and no handles. The preview then comes before the notes with `previewSide` `left` and after them with `right`, and the `notes` preset shows the preview at 60 percent of the width so the notes stay in reach.

Which value applies, from the strongest: `?layout=<preset>` in the address of the speaker page (this page load only, nothing is stored, and the first change of a value replaces that value), then the value stored in the browser, then the `presenter` block of the deck (see [deck settings](format.md#deck-settings-frontmatter)), then the default of the table. A deck never overrides a stored choice. `pnyx present --layout <preset>` opens the speaker page with `?layout=`.

Besides the Layout section of the settings, the preview and the next slide have handles: drag one, or focus it and press the arrow keys (one step of 5, with Shift two steps), Home or End for the limits, Enter or a double click for the default. The more menu has Next layout, Swap the sides and Reset layout, and [keys](keyboard.md#notes-tabs-and-editing) cover the rest. Every change shows a message with Undo. Reset layout puts all of the layout settings back to their defaults and leaves the notes text size and the density alone.

## Layout tree

The page is drawn from a small tree built from the layout settings, so an arrangement is data and not a set of special cases. A node is an area `{ "area": [panel, ...] }`, whose panels share one place as tabs, or a split `{ "dir": "row" | "column", "parts": [{ "ratio": percent, "node": node }, ...] }`. The tree is `{ "v": 1, "root": node }`. The panels are `current`, `next`, `notes`, `slides` and `tools`. A tree is valid when its version is 1, it has at most four levels, a split has two to four parts whose ratios are above 0 and below 100 and add up to 100 (within 1), every area holds at least one panel, a panel is placed once, and at least one of `current`, `next` and `notes` is placed. The splitters change the ratio of the part that holds the preview or the next slide, and the preset values above are the presets as trees (preview on the left):

- `balanced`: `{"v":1,"root":{"dir":"row","parts":[{"ratio":65,"node":{"area":["current","tools"]}},{"ratio":35,"node":{"dir":"column","parts":[{"ratio":35,"node":{"area":["next"]}},{"ratio":65,"node":{"area":["notes","slides"]}}]}}]}}`
- `stage`: `{"v":1,"root":{"dir":"row","parts":[{"ratio":35,"node":{"area":["current","tools"]}},{"ratio":65,"node":{"dir":"column","parts":[{"ratio":20,"node":{"area":["next"]}},{"ratio":80,"node":{"area":["notes","slides"]}}]}}]}}`
- `notes`: `{"v":1,"root":{"dir":"row","parts":[{"ratio":40,"node":{"area":["current","tools"]}},{"ratio":60,"node":{"dir":"column","parts":[{"ratio":25,"node":{"area":["next"]}},{"ratio":75,"node":{"area":["notes","slides"]}}]}}]}}`
- `preview`: `{"v":1,"root":{"dir":"row","parts":[{"ratio":75,"node":{"area":["current","tools"]}},{"ratio":25,"node":{"dir":"column","parts":[{"ratio":40,"node":{"area":["next"]}},{"ratio":60,"node":{"area":["notes","slides"]}}]}}]}}`
- `next`: `{"v":1,"root":{"dir":"column","parts":[{"ratio":55,"node":{"area":["next"]}},{"ratio":45,"node":{"area":["notes","slides"]}}]}}`
- `notes-only`: `{"v":1,"root":{"area":["notes","slides"]}}`

## Long notes

When the notes run past the pane, the bottom edge fades and a "More below" button appears. Clicking it scrolls one page. With `notesScroll` set to `page` (the default) the Page Down and Page Up keys, which most clickers send, scroll the notes a page at a time while there is more to show in that direction, and move to the next or previous slide when there is not. With `shift` they always change slides, and Shift+Page Down and Shift+Page Up scroll the notes. Shift+Page Down and Shift+Page Up work with either value, and say so when the notes are at that end.

## Other settings

| Id | Storage key | Scope | Default |
| --- | --- | --- | --- |
| `scheme` | `pnyx:chrome-scheme` | global | `auto` |
| `theme` | `pnyx:theme` | global | `(empty)` |
| `font` | `pnyx:font` | global | `1.5` |
| `timerMode` | `pnyx:timer-mode` | global | `both` |
| `duration` | `pnyx:<deckId>:duration` | deck | `0` |
| `pacing` | `pnyx:pacing` | global | `on` |
| `mirrorDraw` | `pnyx:<deckId>:mirror-draw` | deck | `on` |
| `mirrorMarks` | `pnyx:<deckId>:mirror-marks` | deck | `on` |
| `mirrorLive` | `pnyx:<deckId>:mirror-live` | deck | `on` |
| `mirrorPointer` | `pnyx:<deckId>:mirror-pointer` | deck | `on` |
| `motion` | `pnyx:motion` | global | `auto` |
| `view` | `pnyx:view` | global | `(empty)` |

## Notes text size

The `font` setting is the notes text size in rem (16 px each) from 0.9 to 3.5, so 14 px to 56 px, and 24 px by default. A+ and A- in the notes panel, the keys `+` and `-` and the slider in the settings all change it, and it is remembered per browser. For notes read at a lectern the settings and the help suggest 40 px or more. A deck can suggest a size with `presenter.notesSize`, and a size you set yourself wins.

## Timer and pacing

The timer starts as Ready. It starts with the first step forward from either page (a next step, a jump ahead or a typed slide number), with the Start button, or with `T`. A restore, a link or the speaker page opening at a slide never start it. Reset returns it to Ready. The pacing chip compares time actually spent with the plan, and the rule is the same everywhere:

- Only slides left behind in order count, and only those that were shown. For each, the seconds spent on it are compared with its planned `timing`.
- The current slide adds its overrun once its own time passes its plan.
- The net result is `spent - planned`. Beyond the 15 second tolerance it is behind (positive) or ahead (negative), otherwise on track. The reason shows as text under the chip: earlier slides ran short, earlier slides ran over, or this slide is past its plan.
- A slide a jump went past was never shown, so it is neither planned nor spent. It never counts as a lead. The chip adds the number of such slides, for example `00:59 ahead, 1 skipped`, and says that skipped slides are not counted.
- Going back keeps the time already spent and adds to it. Build steps never restart the slide clock.
- A speaker page that starts while the talk runs treats the slides before the current one as on plan, because their times are unknown. A page that starts at a slide with the timer Ready treats the earlier slides as skipped.

Next to the chip the page shows `slide 0:45 / plan 1:00` for the current slide when it has a timing.

## Click to advance and Remember last slide

`clickAdvance` is `off` by default. With `deck`, a mouse click on the deck page goes forward on the right two thirds and back on the left third. With `both`, the speaker preview does the same while no drawing tool or marks mode is active (pointer off). Clicks on controls, links, form fields, areas marked `data-prevent-swipe`, drags and clicks with a modifier key are ignored, and the deck turns text selection off while the setting is on. `rememberSlide` (default `on`) keeps the last slide in the browser: with it on, a reopened deck or speaker page returns to that slide and offers Start from slide 1 in a toast on the speaker page. With it off, both pages start at slide 1 unless the address names a slide.

## Stored keys converted at start

At the first start the page converts the keys `pnyx:laser`, `pnyx:pen`, `pnyx:hl` and `pnyx:cursor` once and removes them: `pnyx:laser` (colour and size) becomes `laserColor` and `laserSize` with the nearest size, `pnyx:pen` becomes `penColor1` to `penColor4` and `penWidth`, `pnyx:hl` becomes `hlWidth`, and `pnyx:cursor` becomes `cursorHide` (`always` is `never`, `never` is `1`). A key of the table that is already set wins.

## Export and import

The settings popover exports the look and presenter settings as `pnyx-settings.pnyx`, a `.pnyx` container of kind `settings`: `{ "pnyx": "settings", "v": 1, "profile": "laptop|projector|custom", "values": { ...every id of the two tables above } }`. The profile names the look only. Import takes a file, a dropped file or pasted text, and any subset of the ids: ids that the file leaves out keep their defaults. A value outside the tables is refused with its name, a newer `v` is refused, and nothing is applied in either case. Import and profile changes offer undo.
