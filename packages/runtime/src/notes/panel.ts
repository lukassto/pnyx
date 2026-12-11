// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { icon } from '../dom/icons';
import { setSafeHtml } from '../dom/safe-html';
import type { Ctx } from './ctx';
import { labelCues } from './cue-labels';
import { createBlankToggles } from './panel-blank';
import { createNotesFont } from './panel-font';

export interface Panel {
  font(delta: number): void;
  /** Apply the font size from the settings, for example after a change in another window. */
  applyFont(): void;
  show(slide: number, step: number): void;
  /** Press the B or W toggle that matches what the audience sees. */
  blank(mode: 'none' | 'black' | 'white'): void;
  /** The notes element, so the editor can swap it for a textarea. */
  readonly notes: HTMLElement;
}

/** Notes text with a remembered font size, the slide dots and the back, step and next buttons. */
export function createPanel(ctx: Ctx, steps: readonly number[], onOverview: () => void): Panel {
  const { env, data, t, session, layout } = ctx;
  const { doc } = env;
  const { slots } = layout;
  const notesFont = createNotesFont(ctx);
  const applyFont = notesFont.apply;
  const font = notesFont.step;
  const btn = (
    content: Node | string,
    title: string,
    cls: string,
    run: () => void,
  ): HTMLButtonElement => {
    const b = h(doc, 'button', { type: 'button', class: cls, title, 'aria-label': title }, content);
    b.addEventListener('click', run);
    return b;
  };
  const blank = createBlankToggles(ctx);
  slots.fontbar.append(
    btn('A−', t('notes.smaller'), 'pnx-btn pnx-small', () => font(-1)),
    btn('A+', t('notes.larger'), 'pnx-btn pnx-small', () => font(1)),
  );
  const stepText = h(doc, 'span', { class: 'pnx-stepno' });
  const captionText = h(doc, 'span', { class: 'pnx-caption-text' });
  slots.caption.append(captionText);
  slots.nav.append(
    btn(icon(env, 'prev'), t('notes.prev'), 'pnx-btn pnx-big', () => session.go({ t: 'prev' })),
    stepText,
    btn(icon(env, 'next'), t('notes.forward'), 'pnx-btn pnx-big pnx-primary', () =>
      session.go({ t: 'next' }),
    ),
    h(
      doc,
      'span',
      { class: 'pnx-nav-end' },
      ...blank.buttons,
      btn(icon(env, 'overview'), t('notes.overview'), 'pnx-btn pnx-small pnx-ib', onOverview),
    ),
  );
  applyFont();
  return {
    font,
    applyFont,
    notes: slots.notes,
    blank: blank.show,
    show: (slide, step) => {
      const total = steps[slide] ?? 0;
      stepText.textContent =
        total > 0 ? `${step} / ${total}` : `${slide + 1} / ${data.slides.length}`;
      captionText.textContent = `${t('notes.current')} ${slide + 1} / ${data.slides.length}: ${data.slides[slide]?.title ?? ''}`;
    },
  };
}

/** Show the notes of a slide. Kept out of `show` so editing can take over the same element. */
export function renderNotes(ctx: Ctx, el: HTMLElement, slide: number): void {
  const html = ctx.data.slides[slide]?.notesHtml ?? '';
  if (html) {
    setSafeHtml(ctx.env.doc, el, html);
    labelCues(ctx, el);
  } else el.replaceChildren(h(ctx.env.doc, 'p', { class: 'pnx-empty' }, ctx.t('notes.noNotes')));
  el.scrollTop = 0;
}
