// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { fill } from '../messages/fill';
import { appUi } from '../messages/ui';
import type { DeckDiff, FieldChange } from './deck-diff';

const ANSI = { add: 32, remove: 31, move: 33, change: 36, reset: 0 } as const;

const shown = (value: string | null): string => {
  if (value === null) return appUi('diffAbsent');
  const max = APP_DEFAULTS.diff.valueChars;
  const one = value.replaceAll('\n', ' ');
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
};

const field = (indent: string, f: FieldChange): string =>
  fill(appUi(indent === '' ? 'diffMeta' : 'diffField'), {
    path: f.path,
    before: shown(f.before),
    after: shown(f.after),
  });

/** The human report of a deck diff, one line per item. Colour only when asked for. */
export function diffLines(d: DeckDiff, color: boolean): string[] {
  const paint = (code: keyof typeof ANSI, text: string): string =>
    color ? `\u001b[${ANSI[code]}m${text}\u001b[${ANSI.reset}m` : text;
  const lines: string[] = [];
  for (const m of d.meta) lines.push(paint('change', field('', m)));
  for (const s of d.removed)
    lines.push(paint('remove', appUi('diffRemoved', { id: s.id, title: s.title, n: s.position })));
  for (const s of d.added)
    lines.push(paint('add', appUi('diffAdded', { id: s.id, title: s.title, n: s.position })));
  for (const s of d.moved)
    lines.push(paint('move', appUi('diffMoved', { id: s.id, from: s.from, to: s.to })));
  for (const s of d.changed) {
    const fields = s.fields.map((f) => f.path).join(', ');
    lines.push(paint('change', appUi('diffChanged', { id: s.id, title: s.title, fields })));
    for (const f of s.fields) lines.push(field('    ', f));
  }
  lines.push(
    appUi('diffSummary', {
      added: d.added.length,
      removed: d.removed.length,
      moved: d.moved.length,
      changed: d.changed.length,
      meta: d.meta.length,
    }),
  );
  return lines;
}
