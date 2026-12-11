// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import { CLI_DEFAULTS } from '../config/defaults';
import { wiz } from '../messages/wizard';
import type { WizardKey } from '../messages/wizard';
import type { Style } from '../term/style';
import { clip } from '../term/style';
import { detectLang } from './lang';
import { folderFor, freeDir } from './folder';
import { gutter } from './render-parts';
import type { Outcome, Step, StepContext } from './step';
import { requestStep } from './step-request';
import { folderStep } from './step-folder';
import { lookLabel, lookStep } from './step-look';
import { titleStep } from './step-title';
import { requestLine, summaryLines } from './summary';
import type { Answers, Key, Phase, Preset, WizardDeps, WizardResult } from './types';

/** A step with its screen state kept inside, so steps of different state types share one list. */
interface Bound {
  readonly step: { readonly id: string; readonly label: WizardKey; readonly num: number };
  active(c: StepContext): boolean;
  enter(c: StepContext): void;
  key(k: Key, name: string | undefined, c: StepContext): Outcome;
  render(c: StepContext): string[];
  text(): string | undefined;
  setText(t: string): void;
}

function bind<U>(step: Step<U>): Bound {
  let ui: U | undefined;
  const need = (): U => {
    if (ui === undefined) throw new Error(`step ${step.id} was not entered`);
    return ui;
  };
  return {
    step,
    active: (c) => step.skip?.(c) !== true,
    enter(c) {
      ui = step.enter(c);
    },
    key: (k, name, c) => step.key(need(), k, name, c),
    render: (c) => step.render(need(), c),
    text: () => step.text?.(need()),
    setText(t) {
      step.setText?.(need(), t);
    },
  };
}

export interface Wizard {
  phase: Phase;
  size: { cols: number; rows: number };
  /** Set when the driver should open an editor with `text` and call `setText` with the result. */
  request: { kind: 'editor'; text: string } | null;
  key(k: Key): void;
  setText(text: string): void;
  render(): string[];
  result(): WizardResult;
}

export interface WizardOptions {
  readonly style: Style;
  readonly deps: WizardDeps;
  readonly preset?: Preset;
  readonly size?: { cols: number; rows: number };
}

const BACK_KEYS = new Set(['escape', 'left']);

const dirNowOf = (answers: Answers, preset: Preset): string =>
  folderFor(answers.title ?? '', preset.dir);

function resultOf(answers: Answers, preset: Preset, deps: WizardDeps): WizardResult {
  const base = dirNowOf(answers, preset);
  const title = answers.title ?? '';
  const request = answers.request ?? '';
  return {
    dir: answers.dirChoice === 'rename' ? freeDir(base, deps.dirState) : base,
    title,
    request,
    look: answers.look ?? { kind: 'surprise' },
    agent: preset.agent,
    aspect: CLI_DEFAULTS.wizard.aspect,
    lang: detectLang(request !== '' ? request : title, deps.env),
  };
}

/** Enter creates the project. Escape, Left and Shift+Tab go back to the last question. */
function confirmKey(w: Wizard, k: Key, back: () => void): void {
  if (k.name === 'return') w.phase = 'create';
  else if (BACK_KEYS.has(k.name ?? '') || (k.name === 'tab' && k.shift === true)) back();
}

/** The answer shown next to a finished step, with a dim note for an empty one. */
function trailValue(id: string, answers: Answers, style: Style): string {
  if (id === 'title')
    return answers.title === undefined || answers.title === ''
      ? style.dim(wiz('leftToAgent'))
      : answers.title;
  if (id !== 'request') return lookLabel(answers.look);
  return answers.request === undefined || answers.request === ''
    ? style.dim(wiz('leftOpen'))
    : requestLine(answers.request);
}

/** One checked line per finished step. The folder step is not listed. */
function trailOf(bound: readonly Bound[], cur: number, answers: Answers, style: Style): string[] {
  return bound
    .slice(0, Math.max(0, cur))
    .filter((b) => b.step.id !== 'folder')
    .map((b) => {
      const label = wiz(b.step.label).padEnd(CLI_DEFAULTS.wizard.labelPad);
      return `${gutter}${style.mint(style.g.done)} ${style.dim(label)}${trailValue(b.step.id, answers, style)}`;
    });
}

/** The screen: the checked answers so far above the current question, or the summary. */
function renderOf(
  w: Wizard,
  current: Bound | undefined,
  cur: number,
  bound: readonly Bound[],
  ctx: StepContext,
): string[] {
  const { answers, deps, preset, style, size } = ctx;
  let lines: string[];
  if (w.phase === 'cancelled') lines = [`${gutter}${style.dim(wiz('cancelled'))}`];
  else if (w.phase === 'confirm')
    lines = summaryLines(style, resultOf(answers, preset, deps), preset.noLaunch !== true);
  else {
    const block = current?.render(ctx) ?? [];
    const room = size.rows - 2 - block.length;
    let t = trailOf(bound, cur, answers, style);
    if (t.length > room) t = t.slice(Math.max(0, t.length - Math.max(0, room)));
    lines = [...t, ...(t.length > 0 ? [''] : []), ...block];
  }
  return lines.map((l) => clip(l, size.cols));
}

/** The init wizard as a pure state machine: keys in, lines out. No I/O and no timers. */
export function createWizard(options: WizardOptions): Wizard {
  const { style, deps } = options;
  const preset = options.preset ?? {};
  const size = options.size ?? {
    cols: CLI_DEFAULTS.wizard.maxCols,
    rows: APP_DEFAULTS.terminalSize.rows,
  };
  const answers: Answers = {};
  for (const k of ['title', 'request', 'look'] as const)
    if (preset[k] !== undefined) Object.assign(answers, { [k]: preset[k] });
  const dirNow = (): string => dirNowOf(answers, preset);
  const ctx: StepContext = { answers, deps, preset, style, size, dir: dirNow };
  const bound = [bind(titleStep), bind(requestStep), bind(lookStep), bind(folderStep)];
  let cur = -1;
  const w: Wizard = {
    phase: 'ask',
    size,
    request: null,
    key,
    setText,
    render: () => renderOf(w, bound[cur], cur, bound, ctx),
    result: () => resultOf(answers, preset, deps),
  };

  const nextActive = (from: number, dir: 1 | -1): number => {
    for (let i = from + dir; i >= 0 && i < bound.length; i += dir)
      if (bound[i]?.active(ctx) === true) return i;
    return -1;
  };
  const go = (i: number): void => {
    cur = i;
    bound[i]?.enter(ctx);
  };
  const advance = (): void => {
    const n = nextActive(cur, 1);
    if (n < 0) {
      cur = bound.length;
      w.phase = 'confirm';
    } else go(n);
  };
  const back = (): void => {
    if (w.phase === 'confirm') {
      w.phase = 'ask';
      go(nextActive(bound.length, -1));
    } else {
      const p = nextActive(cur, -1);
      if (p >= 0) go(p);
    }
  };
  const first = nextActive(-1, 1);
  if (first < 0) w.phase = 'confirm';
  else go(first);

  function key(k: Key): void {
    if (w.phase === 'cancelled' || w.phase === 'create') return;
    if (k.ctrl === true && k.name === 'c') {
      w.phase = 'cancelled';
      return;
    }
    if (w.phase === 'confirm') {
      confirmKey(w, k, back);
      return;
    }
    const b = bound[cur];
    if (b === undefined) return;
    const out = b.key(k, k.name, ctx);
    if (out === 'next') advance();
    else if (out === 'back') back();
    else if (out === 'cancel') w.phase = 'cancelled';
    else if (out === 'editor') w.request = { kind: 'editor', text: b.text() ?? '' };
  }
  function setText(text: string): void {
    bound[cur]?.setText(text);
    w.request = null;
  }

  return w;
}
