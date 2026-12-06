import type { Field } from '../../src/logic/fields';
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
    '## Other settings',
    '',
    '| Id | Storage key | Scope | Default |',
    '| --- | --- | --- | --- |',
    ...other,
    '',
    '## Notes text size',
    '',
    'The `font` setting is the notes text size in rem (16 px each) from 0.9 to 3.5, so 14 px to 56 px, and 24 px by default. A+ and A- in the notes panel, the keys `+` and `-` and the slider in the settings all change it, and it is remembered per browser. For notes read at a lectern the settings and the help suggest 40 px or more.',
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
    '## Earlier settings',
    '',
    'Settings written by earlier versions move to the new keys once, at the first start, and the old key is removed: `pnyx:laser` (colour and size) becomes `laserColor` and `laserSize` with the nearest size, `pnyx:pen` becomes `penColor1` to `penColor4` and `penWidth`, `pnyx:hl` becomes `hlWidth`, and `pnyx:cursor` becomes `cursorHide` (`always` is `never`, `never` is `1`). A new key that is already set wins.',
    '',
    '## Export and import',
    '',
    'The settings popover exports the look and presenter settings as `pnyx-settings.pnyx`, a `.pnyx` container of kind `settings`: `{ "pnyx": "settings", "v": 1, "profile": "laptop|projector|custom", "values": { ...every id of the two tables above } }`. The profile names the look only. Import takes a file, a dropped file or pasted text, and any subset of the ids: files from earlier versions hold the first six look settings and leave the rest at their defaults. A value outside the tables is refused with its name, a newer `v` is refused, and nothing is applied in either case. Import and profile changes offer undo.',
    '',
  ].join('\n');
}
