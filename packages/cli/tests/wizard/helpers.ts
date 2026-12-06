import { makeStyle, strip } from '../../src/term/style';
import { createWizard } from '../../src/wizard/machine';
import type { Wizard } from '../../src/wizard/machine';
import type { Key, Preset, WizardDeps } from '../../src/wizard/types';

export const deps = (over: Partial<WizardDeps> = {}): WizardDeps => ({
  dirState: () => 'missing',
  savedTemplates: () => [],
  env: () => undefined,
  ...over,
});

/** A wizard in mono colour, 80 columns, with a fixed set of found agents. */
export function make(
  over: Partial<WizardDeps> = {},
  preset: Preset = {},
  size = { cols: 80, rows: 40 },
): Wizard {
  return createWizard({ style: makeStyle('mono'), deps: deps(over), preset, size });
}

const NAMED = new Set([
  'return',
  'enter',
  'escape',
  'tab',
  'up',
  'down',
  'left',
  'right',
  'backspace',
  'delete',
  'home',
  'end',
]);

/** One key press: a named key, `^X` for Ctrl+X, `S-tab` for Shift+Tab, else the typed characters. */
function k(spec: string): Key {
  if (spec === 'S-tab') return { name: 'tab', shift: true };
  if (spec.startsWith('^')) return { name: spec.slice(1), ctrl: true, ch: '' };
  if (NAMED.has(spec)) return { name: spec, ch: '' };
  return { name: spec.length === 1 ? spec : undefined, ch: spec };
}

export function press(w: Wizard, ...specs: string[]): Wizard {
  for (const s of specs) w.key(k(s));
  return w;
}

export const type = (w: Wizard, text: string): Wizard => {
  for (const ch of text) w.key({ name: ch, ch });
  return w;
};

export const screen = (w: Wizard): string => w.render().map(strip).join('\n');
