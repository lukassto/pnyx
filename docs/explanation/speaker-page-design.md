# Speaker page design

How the speaker page looks, how it is arranged, and the rules every control follows. The [presenter settings](../reference/presenter-settings.md) page lists each setting, the [keyboard](../reference/keyboard.md) page lists each key, and [how the speaker page is built](speaker-page-modules.md) maps the code. This page gives the reasons and the shared rules behind them.

## Principles

- **The chrome recedes.** Surfaces are quiet, borders are hairlines, and the slide and the notes are the brightest things on the page.
- **Nothing jumps.** The bar has three fixed columns, values that change use tabular figures in a box of fixed width, and every scroll area reserves its scrollbar. A label that changes never moves its neighbours.
- **No band around the stage.** The current slide fills its panel at the largest size its ratio allows. The panel has no border, no fill and no padding of its own.
- **Modern screens first.** The page is designed for 1440 px wide and up and works from a phone at 390 px to an ultrawide screen at 3440 by 1440. Screens are named by width class.
- **One look, three inputs.** A theme is a base colour family, an accent and a mode. Every other colour is derived from them.
- **Every action answers.** A change shows a toast or an inline note, offers Undo where it fits, and keeps what you typed.
- **Frequent actions are not animated.** Changing the slide, swapping the notes and the next slide box happen at once. Motion is for opening, closing and moving things.

## Themes

The page has three themes and an Auto choice that follows the system.

| Theme | Mode | Character |
| --- | --- | --- |
| Graphite | dark, the default | Neutral grey with a faint cool tint |
| Midnight | dark | Deep navy with more chroma in the surfaces |
| Paper | light | Cool near white, never pure white, with dark neutral text |

None of them uses green as a brand colour. The accent default is a violet blue, and the palette offers other hues. Auto picks Paper for a light system and, for a dark system, the dark theme you used last.

The theme is chosen in three places: the Appearance tab of the settings, the command palette, and `Shift+D`, which cycles through the themes. The bar has no sun and moon button.

All colours are written in OKLCH. A theme sets a neutral ramp of four surfaces (`bg-0` to `bg-3`), two line strengths, three text levels, a shadow colour, a highlight and a lightness for cue colours. The accent is generated from a hue, a chroma and a lightness that follows the theme, so one chosen hue looks right in both modes. Dark themes lower chroma and soften borders instead of inverting the light theme. Text on the accent switches between near black and near white by lightness.

### Tokens

Every value of the speaker page is a custom property in the `--pnx-ui-*` namespace, generated from `config/theme.yaml`. The deck page and the slides never read them.

| Group | Tokens |
| --- | --- |
| Surfaces | `--pnx-ui-bg-0`, `-bg-1`, `-bg-2`, `-bg-3` |
| Lines | `--pnx-ui-line-1`, `-line-2` |
| Text | `--pnx-ui-text-1`, `-text-2`, `-text-3` |
| Accent | `--pnx-ui-accent`, `-accent-soft`, `-accent-line`, `-accent-ink` |
| State | `--pnx-ui-danger`, `-warn`, `-idle` |
| Cues | `--pnx-ui-cue-l`, and per cue a hue and a chroma |
| Depth | `--pnx-ui-pop`, `-glass`, `-blur`, `-hi` |
| Shape | `--pnx-ui-radius-sm` (6 px), `-radius` (10 px), `-radius-pop` (14 px) |
| Size | `--pnx-ui-scale`, `-hit` (32 px at scale 1), `-bar-h` (52 px), `-icon` (16 px) |
| Type | `--pnx-ui-font`, `-mono`, `-text-sm`, `-text`, `-text-lg` |
| Motion | `--pnx-ui-ease`, `-ease-drawer`, `-spring`, `-fast` (120 ms), `-base` (180 ms), `-slow` (260 ms) |

Depth comes from hairline borders and a one pixel top highlight. Floating layers (menus, popovers, overlays, tooltips) add a layered shadow in the colour of the theme and a blurred, translucent surface. The reading surfaces, the notes and the slide list, are never blurred.

## Type, icons and the mark

The interface font is Inter, a variable sans with tight tracking at larger sizes, and the monospace face is JetBrains Mono. The speaker page embeds both from the built-in font set whatever the deck theme uses, and skips a family the deck CSS already carries. The timer, the shortcuts and hex values use a monospace face, and every changing number uses tabular figures. Notes use 22 px at scale 1 with a line height of 1.55 and a column capped at 68 characters, so a very wide window gets more room for the previews and not longer lines.

Icons are 16 px with a 1.6 px round stroke, drawn on a 24 unit grid and centred in a square hit area. Status dots are 8 px and centred in their own box.

The pnyx mark sits at the left of the bar, 35 px tall, in the text colour of the theme: white on Graphite and Midnight, dark ink on Paper. It has no tile, plate or background. The settings show it at 47 px. It is a vector at every size, so it stays sharp on high density screens.

## Buttons

One button system serves the whole page: primary, secondary, ghost and icon.

| Kind | Look | Use |
| --- | --- | --- |
| Primary | Accent fill with dark or light ink chosen from the accent | The one action that moves things forward. At most one in view in a banner, popover or footer |
| Secondary | Raised surface with a hairline | Other actions with a word |
| Ghost | No fill, quiet text | Cancel, dismiss and tertiary actions |
| Icon | Square, no fill, tooltip with the name and the key | Repeating actions that are known by their icon: revert, pin, details, close |

Heights are 30 px, and 26 px for the small size inside cards and popovers. The radius is 8 px, the padding 12 px (8 px small), the gap between a sign and its word 8 px. Spacing in the dialogs follows 4, 8, 12 and 16, and 24 for the outer padding. The same classes serve the settings, the palette, the shortcut list, popovers and the Layout window.

## Switches

A switch is a 42 by 24 px track with a round white thumb of 18 px. The thumb is white in both states and in every theme, with a one pixel ring and two soft shadows so it reads on a light track too. Off, the track is a neutral grey that is visible on all three themes. On, the track takes the accent colour. The thumb slides 18 px on a spring curve in 280 ms and widens while pressed.

## Colour picker

Colour settings open one popover, in two flavours: the accent picker, also used for cue colours, and the ink picker used for the marker colour.

- A live preview strip shows the colour in use: a button, a link and a progress bar for the accent, a stroke and a pin for ink.
- A before and after bar shows the saved colour next to the one being picked. The picker opens on the colour in use.
- Swatches are a short curated palette: twelve accent hues of equal chroma and lightness, and ten ink colours that read on any slide. Green is not in the accent palette.
- Recent colours keep the last six custom choices, separately for accent, ink and cues.
- The eyedropper uses the browser eyedropper where it exists and says so where it does not.
- Custom takes a hex value, or three sliders for lightness, chroma and hue in OKLCH, each drawn with its own gradient. A colour outside sRGB is clipped.
- Changes apply while you drag, and the setting shows its reset control as soon as it differs from the default.

The pen and the highlighter keep four ink slots from the deck palette (keys `1` to `4`), the pointer uses its four tones and the laser the deck palette, because the audience page draws them from these sets. Only the marker colour takes any hex value.

## Tooltips

Tooltips are one primitive used by every icon button, tool, gutter and status.

- The first tooltip opens after 450 ms. A neighbour opened within 300 ms of the last one opens at once and without a transition.
- A tooltip is a short label, the key as `kbd` chips, and optionally a second muted line.
- It appears above its target, or below when the target is near the top, and keeps 6 px from the page edge.
- It fades and scales from 0.97 in 125 ms with its origin at the target, and is never interactive.
- Tooltips can be switched off in the Appearance tab. A tooltip never carries the only copy of information.

## Motion

Motion stays under 300 ms and uses strong ease-out curves.

| Interaction | What moves | Time |
| --- | --- | --- |
| Hover | background and colour | 120 ms |
| Press | scale to 0.96 | 80 ms |
| Switch | thumb on a spring curve | 280 ms |
| Segmented control and sidebars | one indicator slides | 260 ms |
| Menu and popover | opacity and scale from 0.96 at the trigger | 140 ms in, 90 ms out |
| Modal and palette | opacity, scale from 0.97, 6 px lift | 180 ms |
| Toast | slides up, older ones stack at 0.95 scale | 400 ms |
| Setting row | fades in with a 4 px rise | 180 ms |

Slide changes, note swaps, the next slide box and timer digits have no animation. The Reduce motion setting turns the rest off.

## Overlays

Settings, Layout, Overview, the command palette and the shortcut list share one overlay: a tinted backdrop with the same blur, one fade, and Escape to close. Popovers and menus sit above the overlay and close on an outside click. Clicking the backdrop closes the overlay. A closing overlay lets clicks through while it fades, and the keys go back to the page. `Ctrl+K` or `Cmd+K` opens the palette and closes it again.

While the deck page shows a demo, a "Demo open" chip sits on the current slide; a click on it closes the demo.

## Status

The chip in the bar shows the link between the speaker page and the audience page. Each state has the same look everywhere.

| State | Chip | Dot | Meaning | Favicon dot | Tab title |
| --- | --- | --- | --- | --- | --- |
| Live | Live | accent | The audience page follows, and marks, drawings and the pointer are mirrored | accent, filled | unchanged |
| Connecting | Connecting | accent, pulsing softly | The page looks for the audience page or the server, for a few seconds after the start or a reconnect | accent, ring | `Connecting · ` before the title |
| Offline | Offline | grey | No audience page answered. Slides and notes keep working here | grey, filled | unchanged |
| Error | Error | red | An audience page answered and then went silent | red, filled | `Error · ` before the title |

A speaker page opened on its own, from a file or a static host, shows Connecting for a few seconds and then Offline. It turns Live as soon as the deck page opens in the same browser.

The chip is a small pill with a dot and one short word. It has no minimum width. When the bar runs out of room the word drops and the dot stays, and the setting Connection label in the bar can force the word or the dot. The popover holds the detail:

| State | Popover |
| --- | --- |
| Live | The transport and whether an audience page is open. Copy link and Open audience page |
| Connecting | Retry now and Cancel |
| Offline | The command that starts the server. Reconnect and Copy link |
| Error | The message as code. Retry and Copy details |

Amber and red outside the status are for time only. The tab title also carries the timer state, as described under Timer.

## Timer

The bar shows one timer chip. It has three parts: a play control, the time with a short state word, and a reset control. The play control is a real button, so the way to start is never hidden behind a menu.

| State | Play control | Word next to the time | Time |
| --- | --- | --- | --- |
| Not started | Accent button with a play sign and the word Start | Not started | 00:00 in a quiet colour |
| Running | Pause sign | The mode, for example Elapsed | The time, amber or red when behind or over the plan |
| Paused | Play sign with the word Resume, accent tint | Paused | The time, amber |
| Finished | Restart sign | Finished | The final time |

The time is two figures with captions: the large one with its caption under it (`00:14` with `ELAPSED`, or `NOT STARTED`, `PAUSED`, `FINISHED`), and a smaller one with its caption (`44:46` with `LEFT`, or `+02:10` with `OVER`). The setting Timer shows picks which is large. Elapsed and remaining are the last things to give up in a narrow bar: the pace chip, the slide ring, the next slide switch, the deck title, the layout name and the palette button go first, then the captions.

Pause and Resume are the same button and the `T` key. Reset is the small button at the end, `Shift+T` or the menu, with an Undo toast. Finish talk is in the chip menu and in the palette. The reset button keeps its place when hidden, so the chip never changes width.

How the timer starts is a setting in the Timer tab and in the chip menu: by hand (the Start button or `T`), with the first slide change, or with the first key. The first key and the first slide change each say so in a toast. On the first visit, with the timer not started and the first slide shown, a hint appears under the chip: "Start the timer here" with Start now, Start by itself (sets the first slide change) and Got it. It does not come back once dismissed, and it hides while a dialog is open.

The tab title carries the state: `Ready` before the start, a play sign and the time while it runs, `Paused` with the time, `Done` with the time, and `+mm:ss over` when the plan is exceeded.

The chip's mode is a setting:

| Mode | Shows | Secondary text |
| --- | --- | --- |
| Elapsed and remaining (default) | time since the start, large | the time left of the plan next to it in a fixed width, for example `44:46 left`. In the last 5 minutes it turns amber, past the plan it turns red and reads `+02:10 over` |
| Elapsed | time since the start | the planned duration |
| Remaining | time left of the plan, counting up with a plus sign after the end | the planned duration |
| Planned vs actual | actual time and where the plan says you should be | ahead or behind |
| Wall clock | local time, 24 or 12 hour | when the talk ends at this pace |
| Per slide | time on this slide | its budget |
| None | nothing, the timer still runs | none |

The pace chip next to the timer says ahead, behind or on track. Its tooltip spells it out: "Ahead of plan by 09:21", with the note that the plan is the time per slide, counted for the slides shown. The ring in the bar keeps its own words, "left on slide", because it counts one slide and the timer counts the whole talk. On track means within a tolerance of 5, 15, 30 or 60 seconds. Only slides that were shown count, so a jump past slides is never a lead. The chip is neutral on track, accent when ahead, amber when behind and red when the plan is exceeded. A warning before the end turns the timer amber at 2, 5 or 10 minutes. Clicking the time opens a menu with Start or Pause, Finish talk, Reset, how the timer starts, the modes and the timer settings.

The Timer tab of the settings has a sticky preview of fixed height at the top. It shows the chosen mode live, and hovering a mode card previews that mode. The rows below scroll under it, the scrollbar space is always reserved, and every control sits in a fixed column, so nothing moves while you scroll or change a value.

### Time per slide

Every slide has a time budget, in seconds. The budget comes from, strongest first:

1. A value you set for the slide, in the Timer tab table or in the budget popover of the notes panel.
2. A `[time]` cue with a duration in the notes of the slide, for example `[time 2m]`, when "Read [time] cues as slide times" is on.
3. The rest: in Spread mode the planned duration minus the set budgets is divided over the slides without a budget, weighted by the deck's plan, in steps of 5 seconds, never under 15 seconds. In Fixed mode every such slide gets the default time per slide.

The Timer tab has the planned duration, the mode (Spread the total or Fixed time), the default time per slide (30 seconds to 5 minutes), the cue switch, the switch for the budget display, and a table with one row per slide: a time field that takes `2:30`, `90s` or `2m`, where the value comes from (Auto, Cue or Set), a reset, and a total row that shows the sum against the plan. The slide list shows each budget.

The page shows the budget in three places:

- A ring in the bar fills as the slide time is used and says how much is left, or how much it is over. It is accent while on budget, amber past it and red past a quarter over.
- A strip under the bar has one segment per slide, as wide as its budget, filled by the time spent, red where a slide ran over, with a marker for the time elapsed in the whole talk.
- A chip in the notes panel head shows the budget of the slide and opens a popover with minus 15 seconds, plus 15 seconds, plus one minute and Auto.

The first `[time D]` cue of a slide sets its budget. With text, the text shows on the card as the hint.

## Bar

The bar is a grid of three columns: left, centre and right. The pnyx mark is fixed at the left. These items can be shown, hidden and moved: deck title, connection, layout chip, timer, pace chip, slide budget, slide counter, next slide switch, palette and settings.

The bar has no light and dark switch and no three dot menu. The theme is chosen in Settings under Appearance, in the palette and with `Shift+D`. The views, the second screen, fullscreen, the link, the handout and the marks are in the palette and in the View tab of the Layout window; the toolbar position is in the Layout settings; the layout chip opens the switcher. A layout icon button sits next to the eye button. It opens the same switcher (`Shift+L`) and is never hidden when the bar runs out of room.

The bar never wraps and never clips. When it runs out of room it gives up items in a fixed order, and no item moves into a menu: the connection word, the pace chip, the slide budget, the state word of the timer, the next slide switch, the deck title, the layout name, and the palette button. The layout chip shrinks to its icon and its changed dot. The timer, the counter and the settings button stay. Each hidden item still has its place elsewhere: the budget in the notes head and the Timer tab, the next slide in its panel head and the Panels tab, the palette on `Ctrl+K`.

Moving items has two ways:

- **Arrange mode** (right click on the bar, or the command Arrange bar and toolbar). Items and toolbar tools get a dashed outline and a grab cursor. Drag an item to another place or another area of the bar, a line shows where it lands, Escape cancels. A pill under the bar offers Add item (for hidden ones), Reset and Done. Clicks do nothing while arranging.
- **The Bar tab of the settings** shows the three areas and a Hidden area. Items drag between them, with a grip on each item and a line or tint where it lands, or move by arrows.

Reset bar restores the default with an Undo toast.

## Toolbar

The toolbar has the pointer, laser, pen, highlighter, eraser and marks tools, the colour of the active tool, undo and redo, one clear control and a menu. It sits with the current slide, in a strip that the slide shrinks to make room for.

- Its grip on the left drags it. Edge zones light up while you drag, and releasing snaps it to the nearest of bottom, top, left and right. On the left and right it becomes a column, and wraps into two columns when the panel is short.
- The toolbar ends with a three dot menu. Its first section, headed Screen, lists Black screen (`B`), White screen (`W`) and Slide overview (`G`) with their keys. A second section, Show in the toolbar, pins any of the three as a direct icon next to the menu, stored in the settings. A third section, Toolbar, has Move to the bottom, top, left or right, Reset position and Arrange bar and toolbar.
- The tools can be reordered in arrange mode: drag a tool to another place, a line shows where it lands. Reset in the arrange pill restores the order.
- The place is a setting, Toolbar position in the Layout tab, with its own reset. It is also in the palette and is stored with a saved layout.
- The clear control is a split button: its main part clears marks and drawings on this slide, and its menu offers marks only, drawings only, all slides and clear marks on slide change.
- A tool is chosen with its key, and pressing the key again returns to the pointer. With the marks tool a hint beside the toolbar says how to drop a pin or draw a box and that the audience sees the marks.
- The pill sizes to its content and never overflows its panel. Its items sit in four groups (grip and tools, colour with undo and redo, clear, the menu), and when the panel is narrow the groups wrap onto a second row inside the pill. Below 680 px of panel width the Clear label drops and only its icon stays, below 460 px the buttons shrink.

## Notes and cues

The notes panel head has the slide budget chip, the edit button (with `pnyx dev`), and A-, the size and A+ for the notes text. A click on the size resets it, and the keys `+`, `-` and `0` do the same. When the notes share an area with the marks, these controls sit on the tab row.

Cues are lines of the notes that start with `[do]`, `[ask]`, `[point N]`, `[pause]`, `[time]` or `[demo]`, see [how speaker note cues work](notes-cues.md). Spoken text stays in the normal text colour on the plain background. A cue is a card.

- The card has a coloured edge, a light tint of its colour, a small label as its heading and the instruction under it in the normal text colour.
- The label has the cue's icon, the word in capitals and the argument in a chip: `POINT 3`, `PAUSE 5s`, `TIME 2m`. A cue without text is a one line card.
- Each kind has its own colour and its own icon.

| Cue | Icon | Default colour |
| --- | --- | --- |
| `do` | bolt | blue |
| `ask` | question mark in a circle | violet |
| `point` | target | orange |
| `pause` | pause bars | amber |
| `time` | stopwatch | rose |
| `demo` | screen with a play sign | muted teal |

Colours are set as a hue and a chroma, and the lightness comes from the theme, so every cue reads on Graphite, Midnight and Paper. The Note cues tab shows a live preview of all six, a colour for each, a style (card or a plain line with a coloured edge) and a switch for the icons.

## Marks

The Marks panel lists the marks of this slide or of all slides. Each row has a done box, the numbered dot in the mark colour, the label and a remove button, and every removal offers Undo. Under the list, Copy as notes and Download export the marks, and two buttons clear the marks of this slide or of all slides. With no marks the panel says how to add one.

## Next slide

- One box, fixed in the layout like any panel, with a 16 by 9 preview that keeps its aspect and its place.
- Three modes: Off, One (the next slide) and Strip (the next two to four slides as fixed thumbnails in a column, with their numbers). Nothing scrolls or animates in the box. The strip does not grow or shrink as slides run out; the missing places stay empty.
- A switch in the bar (the eye) hides and shows it, and the Layout tab of the settings has the mode and the count. The panel head has a button that flips between One and Strip. The mode is also in the palette.
- On advance the box content is replaced at once, with no fade and no slide.
- The slide list highlights the current slide with an edge and a tint and scrolls only when the current row is out of view, without animation. It is a separate panel for jumping, not for looking ahead.

## Layout

An arrangement is a tree: splits of rows and columns, and areas whose panels are tabs. The panels are the current slide, the next slide, the notes, the slide list and the marks. The toolbar belongs to the current slide, and the timer sits in the bar.

### Moving panels

Every panel is moved by dragging its header, its grip or its tab. A ghost with the panel name follows the pointer and a tinted rectangle shows where the panel will land. Escape cancels, and a toast offers Undo.

| Drop on | Result | Preview |
| --- | --- | --- |
| The left, right, top or bottom third of any area | The panel is placed beside that area, taking half of it | The half of the area that it will take |
| The middle of an area | The panel is stacked as a tab | The whole area, labelled Stack as a tab |
| A tab row | The panel becomes a tab at that place, or the tab is reordered | A vertical line between two tabs |
| The outer 16 px of the page | The panel becomes a full height or full width column or row at the page edge, taking 30 percent | A strip along that edge |

The whole drag is made of pointer events, so it works with a mouse, a pen and touch. Splitters stay draggable after any move. The right click menu of a panel head opens at the head.

### Panels that do not fit

Every panel has a minimum size, and the splitter stops there.

| Panel | Minimum width and height (px at scale 1) |
| --- | --- |
| Current slide | 300 by 180 |
| Notes | 300 by 150 |
| Next slide | 220 by 120 |
| Slide list | 240 by 130 |
| Marks | 240 by 130 |

- Splitters stop at the sum of the minimum sizes of what lies beside them, nested splits included. A tabbed area adds the tab row.
- Pushing a splitter more than 70 px past a minimum shows "Release to collapse to the side" over the panel. On release the area becomes a rail, 40 px wide in a row and 40 px high in a column. The rail has a restore arrow, the panel icon and the name. Collapsed areas are stored with the layout settings, and a collapsed area keeps its share of the column.
- When the window is too small for the minimum sizes, the panel of lowest priority collapses by itself, in this order: slide list and marks, next slide, notes, current slide. An automatic rail says "no room" and restores itself when the window grows again. It is not stored.
- Panel headers use container queries on the panel width, not on the window. Under 400 px the secondary buttons (minimise, maximise, notes size, slide time, strip switch) move into the three dot menu of that panel, under 270 px the counters go, under 200 px only the title and the menu stay.
- The menu also has Collapse to the side. A right click on any header opens it.
- Tabbed areas put the actions of the active panel on the tab row, to the right of the tabs.

### The current layout

The bar shows a layout chip: the name of the current layout, and a small amber dot while the arrangement differs from the saved one. The chip opens the switcher. A layout is in one of these states:

| State | What the chip and the Layout window show | Actions |
| --- | --- | --- |
| Untouched built in layout | The name, no dot. "Built in layout, untouched" | None to save. A quiet Save as new button, the switcher footer |
| Untouched saved layout | The name, no dot. Where it is saved | None to save |
| Changed built in layout | The name and a dot. Built in layouts stay as they are, so your version is saved as a new layout | Save as new is the one primary button. Revert is a quiet icon button |
| Changed saved layout | The name and a dot. Save overwrites the layout | Save is the one primary button. Save as new and Revert are quiet icon buttons |
| Unsaved arrangement | "Unsaved layout". Its layout was deleted | Save as new is primary, Reset is an icon button |

The `presenter` block of a deck suggests a layout, the side of the slide and the notes size. A suggestion fills only what the presenter has left at its default and is never stored. `?layout=<preset>` in the address shows that layout for one page load; the first change to it keeps it.

Save as new opens a small form under the button: the name, Mine or This project, the file it becomes, and Save. A name that exists gets a number. Saving does not change the view you are on. Undo is always offered.

### The switcher

The chip, `Shift+L` and the palette open the switcher. It has the current layout with its state and actions, a search field, and lists: Pinned (with `Alt+1` to `Alt+9`), Recent, This project, Mine and Built in. Enter applies, the arrow keys move, and hovering a row shows a larger preview of its tree with its name and where it is saved. The footer has Save as new and Open layout window.

### The layout window

`Shift+Alt+L`, the switcher footer or the palette open the window. It has three views in a sidebar: Layouts, Panels and View. Layouts has:

- A header row: the title, the project name, and a segmented filter All, Built in, Mine, This project, with the close button.
- A toolbar row: search, sort (Recent or Name) and the view (Grid or List).
- A banner with the current layout, its state in words and its actions, as in the table above. At most one primary button shows.
- A grid of cards in sections: Pinned (drag the cards to reorder, the order is the order of `Alt+1` to `Alt+9`), This project, Mine and Built in. Every card has the thumbnail drawn from its tree, the name, a Current or Default badge, a line about what the layout is for, and a footer row with the scope icon, where it is saved and when it was last used, a pin button and a three dot button. Clicking a card applies it. A double click on the name renames it in place, with Enter and Escape.
- The details menu of a card: the file, the modified date, the last use, the panels it uses, and the actions Rename, Duplicate, Move to this project or to mine, Default for this project, Reveal in folder, Copy path and Delete. Each shows a toast with Undo.
- A layout that uses a panel this version does not have shows a warning with Missing panel. Applying it skips the unknown panels and says which ones.
- The Panels view has the switches, Restore all panels, Swap the sides and Reset layout. The View view has the list of views and actions.

The built in layouts are Notes first, Notes left, Mark, Balanced, Stage, Notes, Preview, Next slide, Notes only, Minimal and Ultrawide. Pinned layouts are stored with the settings. Default for this project is what Reset layout gives back.

### Files

Under `pnyx dev` each saved layout is a `.pnyx` file of the kind `presenter-layout`, in your own folder or in `presenter-layouts/` next to the deck. A deck opened from a file or a static host keeps its layouts in the browser. The folders, the file names and the migration are in [save presenter layouts as files](../how-to/save-presenter-layouts.md). Settings are one `.pnyx` file of the kind `settings`, `pnyx-settings.pnyx`, exported and imported from the Sync and files tab.

## Across sizes

The tree is used from 1000 px of width. Below that the page uses fixed arrangements.

| Width | Arrangement |
| --- | --- |
| 1000 px and up | The tree of the chosen layout |
| 700 to 1000 px | The current slide across the top, the notes and a column of the next slide and the list below |
| under 700 px | One panel at a time, chosen with a bottom bar of Slide, Notes, Next and List, with large Previous and Next buttons. The bar drops its optional items, the layout chip and the remaining time |

The page fills the dynamic viewport height, so the bottom bar stays above the browser's own toolbar on a phone, and keeps clear of the safe areas of the screen. The settings and the Layout window show their sidebars as icons below 760 px, and popovers stay inside the window.

The Ultrawide layout is the choice for 2560 by 1440 and 3440 by 1440. Notes stay at 68 characters and centred, so the extra width goes to the previews.

## Display size

The Display size setting names the width class of the screen: Auto, 1280, 1440, 1728, 2560 and 3440. It scales text, buttons, the bar and the dialogs together through `--pnx-ui-scale`, and the notes size follows it. Auto reads the width of the window. The notes text size has its own setting, which is multiplied by the display scale.

## Settings

Settings is a modal with a sidebar of tabs, a search field and a content area.

- **Tabs.** Appearance, Timer, Bar, Pointer and laser, Marks, Note cues, Presenter and deck, Layout, Sync and files, and Shortcuts. The sidebar shows the number of changed settings per tab and an indicator slides to the selected one.
- **Pointer and laser** is one tab with four sub tabs: Pointer, Laser, Pen and Highlighter.
- **Presenter and deck** holds start view, cursor hiding, deck controls, page keys, held keys, swipe, blank screen colour, remember the last slide, click to advance, progress bar and slide counter.
- **Search** filters across all tabs as you type, shows the tab of each result, and understands `@modified` to list what differs from the defaults. `/` focuses it. Escape in the search clears it, and a second Escape closes the dialog.
- **Rows.** A row has a label and a one line description on the left and the control in a fixed column on the right. A changed setting has an accent bar on its left edge and a reset control in a reserved slot, so the row never shifts. Reset shows a toast with Undo.
- **Reset all** is in the sidebar and has the same Undo.
- **Layout** has Open layout and Restore panels, the toolbar position and the next slide settings.
- **Appearance** holds the theme, the accent, the density, the display size, the notes text size, tooltips, motion and the connection label in the bar.
- **Apply.** Every control applies at once and is stored in the browser. The stored state has a version. A page that finds an older version keeps the look settings (theme, accent, sizes, colours) and drops the stored bar, timer mode, layout and toolbar state, so an old session can never hide the layout chip or the timer figures.

## Command palette

The palette lists commands and settings. Without a query it shows recent commands first, then the groups Navigate, Timer, Tools, View, Appearance, Settings and Help. Each row shows its icon and its key. A query matches every word in any order and highlights the match. Up and Down move, Enter runs, Escape closes.

## Shortcuts

`P`, `L`, `D`, `H`, `E` and `M` choose the tools. `1` to `4` pick the ink slots of the pen and the highlighter. `Z` undoes and `Shift+Z` or `Y` redoes a mark or stroke. `B` and `W` blank the audience screen, `G` opens the overview. `T` starts and pauses the timer and `Shift+T` resets it. `Ctrl+K` or `Cmd+K` opens the palette, `,` opens the settings, `Shift+L` opens the layout switcher, `Shift+Alt+L` the Layout window, `Alt+1` to `Alt+9` apply the pinned layouts, `Shift+D` cycles the themes and `?` lists the keys. `+` and `-` change the notes size and `0` resets it. `S` flips between Notes first and Mark, `A` steps through the built in layouts, `Shift+A` swaps the sides and `V` goes on to the deck.
