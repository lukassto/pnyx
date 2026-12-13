import type { Field } from '../../src/logic/fields';
import { LAYOUT_IDS, MEMBERS, PRESETS, PRESET_NAMES, SPLIT } from '../../src/logic/layout';
import { PRESET_TREES } from '../../src/logic/layout-tree';
import { LOOK_FIELDS, PROFILES } from '../../src/logic/look';
import { LOCAL_FIELDS } from '../../src/logic/presenter';
import { SETTINGS } from '../../src/logic/settings';
import { en } from '../../src/messages/en';

const tabled = new Set<string>([...LOOK_FIELDS, ...LOCAL_FIELDS].map((f) => f.id));
const label = (id: string): string => (en as Record<string, string>)[`set.${id}`] ?? id;
const prefix = (scope: string, key: string): string =>
  scope === 'deck' ? `pnyx:<deckId>:${key}` : `pnyx:${key}`;

const rows = (fields: readonly Field[]): string[] =>
  fields.map((f) => {
    const values = f.values.map((v) => `\`${v}\``).join(', ');
    const typed = f.custom === true ? ', or a typed `#rrggbb`' : '';
    const d = SETTINGS[f.id as keyof typeof SETTINGS];
    const where = f.more === true ? `${f.group}, More` : f.group;
    return `| ${label(f.id)} | \`${f.id}\` | \`${prefix(d.scope, d.key)}\` | ${values}${typed} | \`${f.fallback}\` | ${where} |`;
  });

const presetRows = (): string[] =>
  PRESET_NAMES.map(
    (name) => `| \`${name}\` | ${MEMBERS.map((id) => `\`${PRESETS[name][id]}\``).join(' | ')} |`,
  );

const treeRows = (): string[] =>
  PRESET_NAMES.map((name) => `- \`${name}\`: \`${JSON.stringify(PRESET_TREES[name])}\``);

const profile = (name: 'projector'): string =>
  Object.entries(PROFILES[name] as Record<string, string>)
    .map(([k, v]) => `\`${k}\` to \`${v}\``)
    .join(', ');

/** The reference page presenter-settings.md, generated from the tables so it cannot drift. */
export function settingsDoc(): string {
  const head = [
    '| Setting | Id | Storage key | Values | Default | Shown under |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  const other = (Object.keys(SETTINGS) as (keyof typeof SETTINGS)[])
    .filter((id) => !tabled.has(id))
    .map((id) => {
      const d = SETTINGS[id];
      const fallback = typeof d.fallback === 'string' ? d.fallback : JSON.stringify(d.fallback);
      return `| \`${id}\` | \`${prefix(d.scope, d.key)}\` | ${d.scope} | \`${fallback === '' ? '(empty)' : fallback}\` |`;
    });
  return [
    '# Presenter settings',
    '',
    'Every setting of the speaker page. This page is generated from the settings tables in `packages/runtime/src/logic`, and a test fails when it differs. Settings live in the browser (`localStorage`), per browser and not per deck unless the key says `<deckId>`.',
    '',
    '## Look settings',
    '',
    'These decide what the audience sees: marks, pointer, laser, pen, highlighter, the progress bar and the slide counter. The speaker page sends them to the deck page in a `look` message (see the [sync protocol](sync-protocol.md)), so the deck page needs no settings of its own. The Projector profile sets ' +
      profile('projector') +
      '. The Laptop profile sets `pointerSize` to `medium` and leaves the rest at the defaults. Without a profile the pointer is `large`, about 36 px on a 1920 px stage, so it reads from 10 metres; Projector uses `xl` and Laptop `medium`. Pen strokes carry the number of the pen colour, so a changed colour recolours drawings already on the slide.',
    '',
    ...head,
    ...rows(LOOK_FIELDS),
    '',
    '## Presenter settings',
    '',
    'These stay on this machine and are not sent to the deck page. The deck page reads the delays, the key and touch options and the blank screen colour from the same browser storage, so they apply when both pages run in one browser. `startView` is used when the address has no `?mode`: `auto` keeps what each page does by itself.',
    '',
    ...head,
    ...rows(LOCAL_FIELDS),
    '',
    '## Layout',
    '',
    `The ${LAYOUT_IDS.length} settings of the layout group arrange the speaker page. \`layout\` names an arrangement, and choosing one writes the five values of its row, which you can also change one by one. \`notes-first\` (the default) and \`mark\` are the two modes of a talk: each is a layout tree of its own (see [layout tree](#layout-tree)), and their five values only serve the one-column page and the Split view:`,
    '',
    `| \`layout\` | ${MEMBERS.map((id) => `\`${id}\``).join(' | ')} |`,
    `| --- | ${MEMBERS.map(() => '---').join(' | ')} |`,
    ...presetRows(),
    '',
    `\`splitX\` is the width of the preview column in percent of the page, from ${SPLIT.xMin} to ${SPLIT.xMax} in steps of ${SPLIT.step}. The default keeps the columns at two to one, and the preview keeps at least ${SPLIT.previewMinPx} px while the side column keeps ${SPLIT.sideMinPx} px. A window too narrow for the stored split shows the nearest one that fits and keeps the stored value, so a wider window gives the arrangement back. \`splitY\` is the height of the next slide in percent of the side column, from ${SPLIT.yMin} to ${SPLIT.yMax}. At its default the next slide takes the width of its column. \`previewSide\` puts the preview on the left or the right. \`stage\` is the arrangement for a talk read from notes: the notes get about two thirds of the width, the preview and the next slide are small, and the clock in the bar grows to 40 px so it reads from arm's length. The side, the timer and the slide list are not part of any preset, so a lectern setup survives switching presets.`,
    '',
    '`S` flips between the two modes, and so does the switch in the top bar. The mode that is left keeps its tree with the panel sizes and its notes text size in `modeNotesFirst` or `modeMark` (`{ "tree": ..., "font": rem }`), and the mode that is chosen gets its own back, or its preset tree and the current notes size the first time. Switching never changes the slide, the timer, the drawings or the marks, and offers Undo. Changing the preview width or the next slide height by hand ends a mode and names the values as above; the switches of the panels do not.',
    '',
    'Changing any of the five values by hand sets `layout` to `custom`, or to the preset whose values it now matches. At least one of `showCurrent`, `nextPreview` and `showNotes` stays on, and turning off the last one is refused with a message. A panel that is off is hidden, not removed: the notes scroll position, notes being edited, drawings and marks stay as they were. `showTimer` hides the timer and the pacing chip in the bar but never stops the timer. `showSlides` hides the Slides tab. With `showCurrent` off the drawing tools other than the pointer are disabled, because they draw on the current slide.',
    '',
    'A window of 1000 px or less shows one column and no handles. The preview then comes before the notes with `previewSide` `left` and after them with `right`, and the `notes` preset shows the preview at 60 percent of the width so the notes stay in reach.',
    '',
    'Which value applies, from the strongest: `?layout=<preset>` in the address of the speaker page (this page load only, nothing is stored, and the first change of a value replaces that value), then the value stored in the browser, then the `presenter` block of the deck (see [deck settings](format.md#deck-settings-frontmatter)), then the default of the table. A deck never overrides a stored choice. `pnyx present --layout <preset>` opens the speaker page with `?layout=`.',
    '',
    'Besides the Layout section of the settings, the two columns have handles: drag one, or focus it and press the arrow keys (one step of 5, with Shift two steps), Home or End for the limits, Enter or a double click for the default. The layout menu of the top bar has the arrangements, Swap the sides, Move a panel, Save as my layout, Use my layout and Reset layout, and [keys](keyboard.md#notes-tabs-and-editing) cover the rest. Every change shows a message with Undo. Reset layout puts all of the layout settings back to their defaults and leaves the notes text size and the density alone.',
    '',
    '## Layout tree',
    '',
    'The page is drawn from a small tree, so an arrangement is data and not a set of special cases. A node is an area `{ "area": [panel, ...] }`, whose panels share one place as tabs (with `"tabs": true` every panel is a tab of its own in the order given; without it the tools sit under the current slide and the slide list is a tab inside the notes), or a split `{ "dir": "row" | "column", "parts": [{ "ratio": percent, "node": node }, ...] }`. The tree is `{ "v": 1, "root": node }`. The panels are `current`, `next`, `notes`, `slides`, `tools` and `timer`. The tools sit under the current slide and the slide list is a tab of the notes when they share an area with it; the timer sits in the top bar unless a tree places it. A tree is valid when its version is 1, it has at most four levels, a split has two to four parts whose ratios are above 0 and below 100 and add up to 100 (within 1), every area holds at least one panel, a panel is placed once, and at least one of `current`, `next` and `notes` is placed.',
    '',
    'Which tree the page shows, from the strongest: a docked tree in `dock` (stored under `pnyx:layout-tree-v1`), then the tree of a mode (mirrored when `previewSide` is `right`), then the tree built from the five values. A stored tree that is not valid is ignored, so the page falls back to the arrangement of the settings. Panels that are switched off are left out of the tree that is drawn and kept in the stored one, and a main panel that is switched on but missing from a stored tree is put at the right edge. A docked tree or a mode is drawn as rows and columns of frames with a line between each two parts, in the Presenter view of a window wider than 1000 px; Split and narrower windows keep the two columns of the five values.',
    '',
    'Dragging the grip of a panel (or a tab of a stacked area) shows where it lands: beside an edge of the area under the pointer (half of it), in its middle as a tab, or at an edge of the page (a quarter). Releasing docks it, which stores the new tree in `dock` and names the arrangement `custom`; Escape cancels, and Undo in the message gives the tree before back. A drop on the tab bar of an area puts the panel there as a tab of its own, at the place a marker between the tabs shows, which also reorders the tabs of one area or moves a tab to another one. A drop in the middle stacks the panel as a tab, and tabs keep the order current slide, next slide, notes, slide list; the drawing tools join the current slide instead and go below any other panel, and so does the timer. Areas are hit with a margin of 9 px, so the gutter between two of them still finds one, and a zone holds until the pointer is 10 px into the next one. A move never takes a panel away: every placed panel stays placed exactly once. Moving the line between two parts changes only those two, and no part gets smaller than 10 percent. The Layout window (the Layout button, `Shift+L` or Layouts in the palette) has the tabs Presets, My layouts, Panels and View. Presets shows the built-in layouts as cards with a thumbnail drawn from their tree and one line on what each is for. My layouts keeps named layouts in `myLayouts` (`pnyx:my-layouts-v1`, `{ "v": 1, "items": [{ "id", "name", "tree" }], "default": id }`): Save current as, Apply, Rename, Set as default, Delete, and export and import as JSON; an entry whose tree is not valid is left out and the others are kept, and the default is what Reset layout gives back. Under `pnyx dev` the saved layouts are `.pnyx` files of kind `presenter-layout` instead, in the per-user folder and in the deck project, see [save presenter layouts as files](../how-to/save-presenter-layouts.md); the default and the time of last use stay in the browser in `layoutFiles` (`pnyx:layout-files-v1`, `{ "default": id, "used": { id: time } }`). Panels switches each panel on or off, minimises or restores it, and has Restore all panels, Swap the sides and Reset layout; View has the views and the actions of a talk. Applying a layout closes the window and offers Undo, and the layout in use is kept across a reload. Each frame has a head with a tab and grip for each of its panels, Minimise (a chevron) and Maximise. A minimised frame keeps only its head, as a bar across a column or a strip down a row, and a click on it gives it back; the minimised panels are kept in `minimized`. The layout menu lists the panels that are switched off or minimised with a one-click Show or Restore, and Restore all panels, also in the Layout section of the settings and in the palette, switches every panel on and gives every minimised one back, with undo. A stored tree that does not parse is dropped, and one that lacks a panel that is on gets it back below the notes (the tools under the current slide), with a message, so no panel is ever lost. A shown panel keeps at least 180 by 120 px, and the current and next slide fill their panel at the largest size of the ratio of the deck that fits, centred, whatever the size of the panel. The command palette moves every panel to an edge of the page or stacks it with another panel, as the keyboard way to dock. The splitters of the two columns change the ratio of the part that holds the preview or the next slide, and these are the presets as trees (preview on the left):',
    '',
    ...treeRows(),
    '',
    '## Long notes',
    '',
    'When the notes run past the pane, the bottom edge fades and a "More below" button appears. Clicking it scrolls one page. With `notesScroll` set to `page` (the default) the Page Down and Page Up keys, which most clickers send, scroll the notes a page at a time while there is more to show in that direction, and move to the next or previous slide when there is not. With `shift` they always change slides, and Shift+Page Down and Shift+Page Up scroll the notes. Shift+Page Down and Shift+Page Up work with either value, and say so when the notes are at that end.',
    '',
    '## Speaker page tokens and class names',
    '',
    'The bar, the menus, the settings drawer, the palette, the cheat sheet and the docked panels take every colour from the `--pnx-chrome-*` tokens and their shape, size, type and motion from these tokens, which a stylesheet of your own can set on `:root`: `--pnx-ui-bar-h`, `--pnx-ui-hit` (the size of every button of the bar, 32 px), `--pnx-ui-gap`, `--pnx-ui-pad`, `--pnx-ui-radius`, `--pnx-ui-radius-sm`, `--pnx-ui-radius-pop`, `--pnx-ui-font`, `--pnx-ui-mono`, `--pnx-ui-text`, `--pnx-ui-text-sm`, `--pnx-ui-motion`, `--pnx-ui-ease`, `--pnx-ui-blur`, `--pnx-ui-bar-bg`, `--pnx-ui-pop-bg`, `--pnx-ui-pop-shadow`, `--pnx-ui-accent`, `--pnx-ui-on-accent`, `--pnx-ui-line`, `--pnx-ui-clock-w`, `--pnx-ui-total-w`, `--pnx-ui-pace-w`, `--pnx-ui-gutter`, `--pnx-ui-slide-reserve`. The `skin` setting sets `data-pnx-skin` on the root element to `calm`, `studio` or `contrast`; Studio and High contrast bring their own colours from `config/theme.yaml` and their own tokens, and Calm is the chosen appearance.',
    '',
    'These class names and attributes stay stable for custom styles: `.pnx-bar` with `.pnx-bar-start`, `.pnx-bar-mid` and `.pnx-bar-end`, `.pnx-mode` and `.pnx-mode-btn[data-mode]`, `.pnx-bar-group`, `.pnx-bar-tool[data-tool]`, `.pnx-drawer`, `.pnx-ssection`, `.pnx-srow[data-ids]` with `[data-changed]`, `.pnx-toggle[role=switch]`, `.pnx-palette`, `.pnx-sheet`, `.pnx-dock`, `.pnx-dsplit[data-dir]`, `.pnx-dpart`, `.pnx-dline`, `.pnx-dframe[data-pnx-area]`, `.pnx-dframe-body[data-panel]`, `.pnx-grip[data-drag-panel]`, `.pnx-dropzone[data-zone]`, and on the root `data-pnx-layout`, `data-pnx-docked`, `data-pnx-max`, `data-pnx-dragging` and `data-pnx-skin`. The bar is a grid of three columns and every clock and chip in it has a fixed width with tabular figures, so the controls never move when a time changes.',
    '',
    '## Tab of the speaker page',
    '',
    'The speaker page names its browser tab `● Presenter: <title> (3/10)` with the current slide, and its icon is the icon of the deck with a dot in the lower corner. The dot is red (`--pnx-chrome-live`) while the timer runs, amber (`--pnx-chrome-live-paused`) while it is paused, red with a white ring (`--pnx-chrome-live-ring`) when the talk is over its time, and grey (`--pnx-chrome-live-idle`) before it starts. Nothing animates. The deck page keeps its own title and icon.',
    '',
    '## Other settings',
    '',
    '| Id | Storage key | Scope | Default |',
    '| --- | --- | --- | --- |',
    ...other,
    '',
    '## Notes text size',
    '',
    'The `font` setting is the notes text size in rem (16 px each) from 0.9 to 3.5, so 14 px to 56 px, and 24 px by default. A+ and A- in the notes panel, the keys `+` and `-` and the slider in the settings all change it, and it is remembered per browser. For notes read at a lectern the settings and the help suggest 40 px or more. A deck can suggest a size with `presenter.notesSize`, and a size you set yourself wins.',
    '',
    '## Timer and pacing',
    '',
    'The timer starts as Ready. It starts with the first step forward from either page (a next step, a jump ahead or a typed slide number), with the Start button, or with `T`. A restore, a link or the speaker page opening at a slide never start it. Reset returns it to Ready. The pacing chip compares time actually spent with the plan, and the rule is the same everywhere:',
    '',
    '- Only slides left behind in order count, and only those that were shown. For each, the seconds spent on it are compared with its planned `timing`.',
    '- The current slide adds its overrun once its own time passes its plan.',
    '- The net result is `spent - planned`. Beyond the 15 second tolerance it is behind (positive) or ahead (negative), otherwise on track. The reason shows as text under the chip: earlier slides ran short, earlier slides ran over, or this slide is past its plan.',
    '- A slide a jump went past was never shown, so it is neither planned nor spent. It never counts as a lead. The chip adds the number of such slides, for example `00:59 ahead, 1 skipped`, and says that skipped slides are not counted.',
    '- Going back keeps the time already spent and adds to it. Build steps never restart the slide clock.',
    '- A speaker page that starts while the talk runs treats the slides before the current one as on plan, because their times are unknown. A page that starts at a slide with the timer Ready treats the earlier slides as skipped.',
    '',
    'Next to the chip the page shows `slide 0:45 / plan 1:00` for the current slide when it has a timing.',
    '',
    '## Click to advance and Remember last slide',
    '',
    '`clickAdvance` is `off` by default. With `deck`, a mouse click on the deck page goes forward on the right two thirds and back on the left third. With `both`, the speaker preview does the same while no drawing tool or marks mode is active (pointer off). Clicks on controls, links, form fields, areas marked `data-prevent-swipe`, drags and clicks with a modifier key are ignored, and the deck turns text selection off while the setting is on. `rememberSlide` (default `on`) keeps the last slide in the browser: with it on, a reopened deck or speaker page returns to that slide and offers Start from slide 1 in a toast on the speaker page. With it off, both pages start at slide 1 unless the address names a slide.',
    '',
    '## Stored keys converted at start',
    '',
    'At the first start the page converts the keys `pnyx:laser`, `pnyx:pen`, `pnyx:hl` and `pnyx:cursor` once and removes them: `pnyx:laser` (colour and size) becomes `laserColor` and `laserSize` with the nearest size, `pnyx:pen` becomes `penColor1` to `penColor4` and `penWidth`, `pnyx:hl` becomes `hlWidth`, and `pnyx:cursor` becomes `cursorHide` (`always` is `never`, `never` is `1`). A key of the table that is already set wins.',
    '',
    '## Export and import',
    '',
    'The settings popover exports the look and presenter settings as `pnyx-settings.pnyx`, a `.pnyx` container of kind `settings`: `{ "pnyx": "settings", "v": 1, "profile": "laptop|projector|custom", "values": { ...every id of the two tables above } }`. The profile names the look only. Import takes a file, a dropped file or pasted text, and any subset of the ids: ids that the file leaves out keep their defaults. A value outside the tables is refused with its name, a newer `v` is refused, and nothing is applied in either case. Import and profile changes offer undo.',
    '',
  ].join('\n');
}
