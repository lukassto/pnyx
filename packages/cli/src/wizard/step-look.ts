// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import { pad } from '../term/style';
import { editLine, isPrintable, newLine } from './edit-line';
import type { LineState } from './edit-line';
import { THEME_LOOKS } from './look-data';
import type { ThemeLook } from './look-data';
import { slidePreview } from './preview';
import { caret, gutter, head, hint, warnLine } from './render-parts';
import { isBack, LIST_KEYS } from './step';
import type { Outcome, Step, StepContext } from './step';
import type { Key, LookAnswer } from './types';

interface Item {
  readonly kind: 'surprise' | 'theme' | 'template' | 'describe';
  readonly value: string;
  readonly label: string;
  readonly desc: string;
  readonly theme?: ThemeLook;
}

export interface LookUi {
  idx: number;
  filter: string;
  /** The "describe it myself" text box, while it is open. */
  sub: LineState | null;
}

const W = CLI_DEFAULTS.wizard;

function lookItems(c: StepContext): Item[] {
  return [
    { kind: 'surprise', value: '', label: wiz('lookSurprise'), desc: wiz('lookSurpriseDesc') },
    ...THEME_LOOKS.map((t): Item => ({
      kind: 'theme',
      value: t.name,
      label: wiz(t.label),
      desc: wiz(t.desc),
      theme: t,
    })),
    ...c.deps.savedTemplates().map((name): Item => ({
      kind: 'template',
      value: name,
      label: name,
      desc: wiz('lookSaved'),
    })),
    { kind: 'describe', value: '', label: wiz('lookDescribe'), desc: wiz('lookDescribeDesc') },
  ];
}

const visible = (u: LookUi, c: StepContext): Item[] =>
  u.filter === ''
    ? lookItems(c)
    : lookItems(c).filter((i) => i.label.toLowerCase().includes(u.filter.toLowerCase()));

export const lookLabel = (v: LookAnswer | undefined): string => {
  if (v === undefined) return '';
  if (v.kind === 'surprise') return wiz('lookSurprise');
  if (v.kind === 'theme') {
    const t = THEME_LOOKS.find((x) => x.name === v.value);
    return t === undefined ? v.value : wiz(t.label);
  }
  return v.kind === 'template' ? wiz('lookSavedLabel', { name: v.value }) : v.value;
};

function describeKey(u: LookUi, sub: LineState, k: Key, c: StepContext): Outcome {
  if (k.name === 'escape') {
    u.sub = null;
    return undefined;
  }
  sub.err = null;
  if (k.name === 'return') {
    const v = sub.buf.trim();
    if (v === '') {
      sub.err = wiz('lookDescribeEmpty');
      return undefined;
    }
    c.answers.look = { kind: 'text', value: v };
    u.sub = null;
    return 'next';
  }
  editLine(sub, k, k.name);
  return undefined;
}

/** Step 3: one list for the look. The highlighted theme shows a 3-line preview. */
/** Enter on a row: the describe row opens the text box, any other row is the answer. */
function pick(u: LookUi, it: Item | undefined, c: StepContext): Outcome {
  if (it === undefined) return undefined;
  if (it.kind === 'describe') {
    u.sub = newLine(c.answers.look?.kind === 'text' ? c.answers.look.value : '');
    return undefined;
  }
  c.answers.look =
    it.kind === 'surprise' ? { kind: 'surprise' } : { kind: it.kind, value: it.value };
  return 'next';
}

const typesFilter = (u: LookUi, k: Key): boolean =>
  isPrintable(k) &&
  (k.ch ?? '').length === 1 &&
  (u.filter !== '' || LIST_KEYS[k.ch ?? ''] === undefined);

export const lookStep: Step<LookUi> = {
  id: 'look',
  num: 3,
  label: 'trailLook',
  skip: (c) => c.preset.look !== undefined,
  enter(c) {
    const look = c.answers.look;
    const items = lookItems(c);
    const want =
      look === undefined
        ? -1
        : look.kind === 'text'
          ? items.findIndex((i) => i.kind === 'describe')
          : items.findIndex(
              (i) => i.kind === look.kind && (look.kind === 'surprise' || i.value === look.value),
            );
    return { idx: Math.max(0, want), filter: '', sub: null };
  },
  key(u, k, name, c) {
    if (u.sub !== null) return describeKey(u, u.sub, k, c);
    if (isBack(k, name, true)) return 'back';
    const items = visible(u, c);
    // With a filter typed, j and k are letters of the filter, not list movement.
    const move = (u.filter === '' ? LIST_KEYS[k.ch ?? ''] : undefined) ?? name;
    if (move === 'up') u.idx = Math.max(0, u.idx - 1);
    else if (move === 'down') u.idx = Math.min(items.length - 1, u.idx + 1);
    else if (move === 'return') return pick(u, items[u.idx], c);
    else if (name === 'backspace') {
      u.filter = u.filter.slice(0, -1);
      u.idx = 0;
    } else if (typesFilter(u, k)) {
      u.filter += k.ch ?? '';
      u.idx = 0;
    }
    return undefined;
  },
  render(u, c) {
    const s = c.style;
    if (u.sub !== null)
      return [
        ...head(s, 3, 'lookHead'),
        `${gutter}${s.dim(wiz('lookDescribePrompt'))}`,
        `${gutter}${s.mint(s.g.pointer)} ${caret(s, u.sub.buf, u.sub.pos, wiz('lookDescribePlaceholder'))}`,
        ...(u.sub.err === null ? [] : [warnLine(s, u.sub.err)]),
        hint(s, wiz('lookDescribeHint')),
      ];
    const items = visible(u, c);
    const wide = c.size.cols >= CLI_DEFAULTS.term.compactColumns;
    const lines = head(s, 3, 'lookHead');
    if (u.filter !== '')
      lines.push(`${gutter}${s.dim(wiz('lookFilter'))} ${u.filter}${s.inv(' ')}`);
    const top = Math.max(0, Math.min(u.idx - 5, items.length - W.lookRows));
    if (items.length === 0) lines.push(`${gutter}  ${s.dim(wiz('lookNoMatch'))}`);
    items.slice(top, top + W.lookRows).forEach((it, i) => {
      const on = top + i === u.idx;
      const label = pad(it.label, W.itemPad);
      lines.push(
        `${gutter}${on ? s.mint(s.g.pointer) : ' '} ${on ? s.bold(s.mint(label)) : label}${wide ? s.dim(it.desc) : ''}`,
      );
    });
    const hi = items[u.idx];
    if (!wide && hi !== undefined) lines.push(`${gutter}  ${s.dim(hi.desc)}`);
    if (hi?.theme !== undefined) {
      const preview = slidePreview(s, hi.theme, Math.min(W.previewWidth, c.size.cols - 8));
      if (preview.length > 0) lines.push('', ...preview.map((l) => `${gutter}  ${l}`), '');
    }
    lines.push(
      hint(s, wiz('lookHint') + (wide && lookItems(c).length > 6 ? wiz('lookHintFilter') : '')),
    );
    return lines;
  },
};
