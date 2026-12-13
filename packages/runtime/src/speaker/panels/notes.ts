// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  ENV_SPEAKER_PREFS_NOTES_SIZE_MAX,
  ENV_SPEAKER_PREFS_NOTES_SIZE_MIN,
  ENV_SPEAKER_PREFS_NOTES_SIZE_PX,
} from '../../config/generated';
import { setSafeHtml } from '../../dom/safe-html';
import { budgetPopover } from '../bar/budget';
import type { IconName } from '../kit/icon-data';
import { clamp, el, ibtn, icon } from '../kit/dom';
import { mmss } from '../logic/clock';
import { parseDuration } from '../logic/budget';
import { CUE_KINDS, type CueKind } from '../logic/prefs';
import type { Ui } from '../ui';
import { type Panels, addHeadButton } from '../work/panels';

/** The icon of each cue kind. */
const CUE_ICON: Readonly<Record<CueKind, IconName>> = {
  do: 'bolt',
  ask: 'ask',
  point: 'target',
  pause: 'pause',
  time: 'timer',
  demo: 'demo',
};

/** A cue card: a coloured label with icon and argument, then the text. */
function cueCard(ui: Ui, k: CueKind, arg: string, text: Node | null): HTMLElement {
  const { doc, t, prefs } = ui;
  const showArg = k === 'point' ? arg : arg && parseDuration(arg) !== null ? arg : '';
  const card = el(
    doc,
    'div',
    { class: `pnx-ui-cue-card${text ? '' : ' nt'}`, 'data-cue': k },
    el(
      doc,
      'div',
      { class: 'lab' },
      icon(doc, CUE_ICON[k]),
      t(`ui.cue.${k}`),
      showArg ? el(doc, 'b', {}, showArg) : null,
    ),
    text ? el(doc, 'div', { class: 'tx' }, text) : null,
  );
  const c = prefs.get('cues')[k];
  card.style.setProperty('--cc-h', String(c.h));
  card.style.setProperty('--cc-c', String(c.c));
  return card;
}

/** Turn the cue paragraphs of rendered notes into cards; the rest stays as written. */
function cardsFromNotes(ui: Ui, root: HTMLElement): void {
  for (const p of Array.from(root.querySelectorAll<HTMLElement>('.pnx-cue'))) {
    const k = CUE_KINDS.find((x) => p.classList.contains(`pnx-cue-${x}`));
    if (!k) continue;
    const arg = p.querySelector('.pnx-cue-label')?.textContent.trim() ?? '';
    const textEl = p.querySelector('.pnx-cue-text');
    const text = textEl && textEl.textContent.trim() !== '' ? textEl : null;
    const frag = ui.doc.createDocumentFragment();
    if (text) frag.append(...Array.from(text.childNodes));
    p.replaceWith(cueCard(ui, k, arg, text ? frag : null));
  }
}

/** The notes panel: text with cue cards, the slide's time, text size and editing. */
export interface NotesView {
  readonly paint: () => void;
  readonly font: (dir: -1 | 0 | 1) => void;
  readonly chip: () => void;
}

/** Build the notes view. `edit` opens the editor of the dev server, or says it needs one. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the notes elements across the handlers
export function createNotesView(ui: Ui, panels: Panels, edit: () => void): NotesView {
  const { doc, t, prefs, talk } = ui;
  const sp = panels.actions.notes;
  const chipEl = el(doc, 'button', {
    type: 'button',
    class: 'pnx-ui-slide-b sec',
    'data-tip': t('ui.notes.budgetTip'),
    'data-sub': t('ui.notes.budgetSub'),
    onclick: (e: MouseEvent) => budgetPopover(ui, e.currentTarget as Element),
  });
  const fv = el(doc, 'button', {
    type: 'button',
    class: 'fv',
    'data-act': 'fontreset',
    'data-tip': t('ui.notes.resetText'),
    'data-kbd': '0',
    onclick: () => font(0),
  });
  const fsz = el(
    doc,
    'div',
    { class: 'pnx-ui-fsz sec' },
    el(
      doc,
      'button',
      {
        type: 'button',
        class: 'pnx-ui-ibtn',
        'data-act': 'fontdown',
        'data-tip': t('ui.notes.smaller'),
        'data-kbd': '-',
        onclick: () => font(-1),
      },
      'A',
    ),
    fv,
    el(
      doc,
      'button',
      {
        type: 'button',
        class: 'pnx-ui-ibtn up',
        'data-act': 'fontup',
        'data-tip': t('ui.notes.larger'),
        'data-kbd': '+',
        onclick: () => font(1),
      },
      'A',
    ),
  );
  const editBtn = ibtn(doc, 'pen', t('ui.notes.edit'), edit, {
    class: 'prim',
    'data-act': 'edit',
    'data-kbd': 'E E',
  });
  addHeadButton(sp, chipEl);
  addHeadButton(sp, editBtn);
  addHeadButton(sp, fsz);
  const font = (dir: -1 | 0 | 1): void => {
    if (dir === 0) {
      ui.set('notesSize', ENV_SPEAKER_PREFS_NOTES_SIZE_PX, t('ui.notes.sizeReset'));
      return;
    }
    const next = clamp(
      prefs.get('notesSize') + dir * 2,
      ENV_SPEAKER_PREFS_NOTES_SIZE_MIN,
      ENV_SPEAKER_PREFS_NOTES_SIZE_MAX,
    );
    ui.set('notesSize', next);
  };
  const chip = (): void => {
    const i = talk.idx();
    const b = talk.budget();
    chipEl.replaceChildren(icon(doc, 'timer'), mmss(b.sec[i] ?? 0));
    if (b.src[i] !== 'auto') chipEl.append(el(doc, 'span', { class: 'setdot' }));
    fv.textContent = String(prefs.get('notesSize'));
  };
  let shown = -1;
  const paint = (): void => {
    const i = talk.idx();
    chip();
    if (i === shown) return;
    shown = i;
    const box = panels.notesText;
    setSafeHtml(doc, box, ui.data.slides[i]?.notesHtml ?? '');
    cardsFromNotes(ui, box);
    if (!box.textContent.trim())
      box.replaceChildren(el(doc, 'p', { class: 'pnx-ui-hint' }, t('ui.notes.empty')));
    panels.notesBody.scrollTop = 0;
  };
  return {
    paint,
    font,
    chip: () => {
      chip();
      shown = -1;
      paint();
    },
  };
}
