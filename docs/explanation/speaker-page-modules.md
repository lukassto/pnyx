# How the speaker page is built

The speaker page is the browser code that runs in `notes.html`. This page maps its modules, the way it starts, the state it keeps and the limits that every module follows. It lives in `packages/runtime/src/speaker`, with its stylesheet in `packages/runtime/css`.

## How the page starts

`src/notes/entry.ts` calls `bootSpeaker(env)` in `speaker/boot.ts`. The steps run in this order:

1. `mount.ts` builds the `Ui` object (kit, popovers, tooltips, toasts, overlays, the preferences store and the talk) and the panel slots.
2. `page.ts` assembles the bar, the previews, the views, the notes, the work area, the dock and the marks.
3. `wire.ts` owns the render, the subscriptions, the resize handling and the heartbeat.
4. `dialogs.ts` installs the layout window, the settings, the shortcut sheet, the overview and the palette.
5. `keys.ts` maps the key actions of `logic/` to the parts of the page.

Only these seven files know all the parts: `boot.ts`, `mount.ts`, `page.ts`, `wire.ts`, `dialogs.ts`, `ui.ts` and `keys.ts`. Every other module exposes an `install<Part>(ui, deps)` or `create<Part>(ui, ports)` function and states what it needs as a narrow port.

## Module map

| Area | Files | What it holds |
| --- | --- | --- |
| Kit | `kit/` | The primitives: DOM helpers, controls, popovers, overlays, toasts, tooltips, the colour picker, the sortable list, the icon data and the host |
| Preferences and logic | `logic/` | Preferences and their store, the layout tree and the presets, the time budget, the clock, colour maths, the link state and the motion rule |
| Bar | `bar/` | The bar zones, items, timer, budget ring, status chip, tab title, first-use hint and arrange mode |
| Work area | `work/` | The layout drawing, the layout model with Undo, the panel elements, the heads, the splitters and the docking |
| Panels | `panels/` | The notes panel with cues, and the next slides and slide list |
| Layout window | `layouts/` | The presets, My layouts, the switcher and the layout window |
| Settings | `settings/` | The settings dialog, its rows and its search |
| Palette | `palette/` | The command palette and its command list |
| Toolbar | `dock/` | The floating tool bar, its menus, swatch and drag to the edges |
| Phone | `phone/` | The bottom bar of the phone layout: the panel tabs and Previous and Next |
| Views | `views.ts` | The views and windows of the page |
| Theme | `theme.ts` | The theme, the accent, the density and the display size classes |

The marks and drawing code is the code of the notes page and lives in `src/notes/` (`mark-*.ts` and `draw*.ts`). It reaches the speaker page only through the panel slots in `notes/ctx.ts`.

## Style sheets

The speaker page has one style sheet in several files, concatenated in name order and inlined into `notes.html` only. Each file has at most 300 lines and each area owns a range of numbers:

| Files | Area |
| --- | --- |
| `ui-10`, `ui-11` | Base and tokens |
| `ui-20`, `ui-21` | Bar |
| `ui-30`, `ui-31` | Panels |
| `ui-40`, `ui-41` | Stage and toolbar |
| `ui-50` | Notes |
| `ui-60` to `ui-62` | Palette, shortcut sheet and overlays |
| `ui-70` to `ui-72` | Settings |
| `ui-80` to `ui-82` | Layout window |

Rules that both pages use live in `css/50-shared.css` and `css/51-shared.css`. Colours come from the `--pnx-ui-*` tokens in `css/ui-tokens.css`, which the config generator writes from `config/theme.yaml`. The public `--pnx-*` tokens stay as they are.

## Ports and extension points

- `Ui` holds `env`, `doc`, `data`, `t`, `kit`, `pops`, `tips`, `toast`, `ovl`, `prefs`, `settings`, `session`, `talk`, `recent`, `set` and `act`. `ui.act` holds `openSettings`, `openLayouts`, `layoutSwitcher`, `openPalette`, `openHelp`, `openOverview`, `arrange` and `render`, and a module assigns its own.
- Overlays go through `ui.ovl`: `modal(id)`, `open`, `close`, `current` and `onOpen(id, fn)`. The ids are `settings`, `layout`, `overview`, `help` and `palette`.
- The bar takes `BarPorts` (`status`, `layoutName`, `layoutDirty`, `lastNext`) and builds its items in `bar/items.ts`.
- The layouts module exposes `isDirty`, `save`, `saveAs`, `revert`, `restorePanels` and `applyPreset` in `layouts/install.ts`.
- The settings module exposes `settingsIndex(ui)` for the palette, which takes its own ports (`CmdPorts`).
- The toolbar is created with `createDock(ui, ctx, draw, dockEl, surface)` and returns `setTool`, `setColor`, `undo`, `redo`, `clear` and `leave`.

## How the work area decides

The layout is a tree. A leaf is an area with one or more panels shown as tabs, and a split has a direction and parts whose ratios add up to 100. The functions of `logic/tree.ts` are pure: `prune`, `mirror`, `withRatios`, `evenOut`, `dropPanel` and `readNode`. Property tests keep every panel in the tree exactly once and the ratios at 100 after any run of drops.

`work/layout.ts` draws the tree. Each panel has a minimum size at scale 1, and a part never gets less than the sum of the minimums of what it holds. When a split needs more room than it has, the area with the lowest priority collapses to a rail, and a rail restores on a click. The same happens by hand through the More menu of a panel head or by pushing a splitter well past a minimum.

`work/docking.ts` turns a drag on a panel head, grip or tab into a drop: on the page edge (30 percent of the page), beside an area at one of its edges (half of it), in the middle as a tab, or in a tab row at an index. `work/model.ts` commits the new tree with an Undo toast and marks the layout as changed, which the layout chip shows with a dot.

The `motion` setting is the product setting where `on` reduces motion, `off` animates and `auto` follows the system. `logic/motion.ts` reads it through the same rule as the deck page, so a layout change animates only when the page is allowed to animate.

## State and storage

- Page preferences live in `PrefStore` (`logic/prefs-store.ts`). The keys are in `logic/prefs.ts`, and the storage keys are `pnyx:speaker-prefs-v1` and `pnyx:speaker-prefs-version`. A lower stored version keeps the look (theme, accent, density, sizes, cue colours) and drops the bar, timer, layout and toolbar state.
- Settings that sync to the deck live in the product settings (`ui.settings`), with their fields in `logic/look.ts` and `logic/presenter.ts` of the runtime.
- My layouts are the `myLayouts` setting, adapted by `layouts/adapt.ts`.

A new preference needs a key in `Prefs`, a default from `config/defaults.yaml` and an entry in the validation tables.

## Messages

All text goes through `ui.t('ui.<area>.<key>')`, with the same keys in English, German and Russian. The catalogs are split by area in `src/messages/<lang>-ui-<name>.ts`: `bar`, `work`, `layouts`, `layouts-win*`, `tools`, `settings*` and `palette`.

## Limits

A file has at most 300 lines, a function at most 80 lines with a complexity of at most 15, and every file carries the SPDX header. Exports carry a comment that states the contract. The gzip budgets are 90 KB for the notes runtime, 11.4 KB for the chrome CSS and 16 KB for the speaker CSS. The tests are unit tests plus a few page tests in `tests/speaker/` that run in a simulated DOM.
