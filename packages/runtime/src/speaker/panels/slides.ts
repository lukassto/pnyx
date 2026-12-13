// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { buildThumbs } from '../../dom/thumbs';
import { setVar } from '../../dom/h';
import { canvasOf } from '../../logic/stage';
import { type Preview, createPreview } from '../../notes/preview';
import { el, ibtn } from '../kit/dom';
import { mmss } from '../logic/clock';
import type { Ui } from '../ui';
import { type Panels, addHeadButton } from '../work/panels';

/** The next slide or the strip of next slides, and the slide list. */
export interface SlideViews {
  readonly paint: () => void;
  readonly times: () => void;
  readonly size: () => void;
  readonly stop: () => void;
}

const THUMB_PX = 84;

/** Build the next and slide list views over the deck's slides. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the preview pool and the rows across the views
export function createSlideViews(
  ui: Ui,
  panels: Panels,
  slides: readonly HTMLElement[],
): SlideViews {
  const { doc, t, data, env, prefs, talk } = ui;
  const pool: Preview[] = [];
  const preview = (k: number): Preview => {
    pool[k] ??= createPreview(env, data, slides, 'pnx-preview-next');
    return pool[k];
  };
  addHeadButton(
    panels.actions.next,
    ibtn(
      doc,
      'slides',
      t('ui.next.toggle'),
      () => {
        const single = prefs.get('nextMode') === 'single';
        ui.set(
          'nextMode',
          single ? 'strip' : 'single',
          t(single ? 'ui.next.toStrip' : 'ui.next.toSingle'),
        );
      },
      { class: 'sec', 'data-sub': t('ui.next.toggleSub') },
    ),
  );
  const canvas = canvasOf(data.aspect);
  const rows: HTMLButtonElement[] = [];
  const buildList = (): void => {
    const thumbs = buildThumbs(env, data, slides, t, () => undefined);
    data.slides.forEach((s, i) => {
      const stage = thumbs[i]?.querySelector('.pnx-stage') ?? null;
      const r = el(
        doc,
        'button',
        { type: 'button', class: 'pnx-ui-srow', onclick: () => talk.go(i) },
        el(doc, 'span', { class: 'n' }, String(i + 1)),
        el(doc, 'span', { class: 'th pnx-thumb' }, stage),
        el(doc, 'span', { class: 't' }, s.title),
        el(doc, 'span', { class: 'd' }),
      );
      rows.push(r);
    });
    setVar(panels.slideList, '--pnx-w', canvas.w);
    setVar(panels.slideList, '--pnx-h', canvas.h);
    setVar(panels.slideList, '--pnx-ratio', `${canvas.w} / ${canvas.h}`);
    panels.slideList.replaceChildren(...rows);
  };
  buildList();
  const times = (): void => {
    const b = talk.budget();
    rows.forEach((r, i) => {
      const d = r.querySelector('.d');
      if (d) d.textContent = mmss(b.sec[i] ?? 0);
    });
  };
  const size = (): void => {
    const scale =
      parseFloat(env.win.getComputedStyle(ui.kit.app).getPropertyValue('--pnx-ui-scale')) || 1;
    setVar(panels.slideList, '--pnx-thumb-scale', (THUMB_PX * scale) / canvas.w);
  };
  const paintNext = (idx: number): void => {
    const mode = prefs.get('nextMode');
    const n = mode === 'strip' ? prefs.get('nextCount') : 1;
    const items = Array.from({ length: n }, (_, k) => idx + 1 + k).filter((i) => i < talk.total);
    panels.nextName.textContent = items.length ? (data.slides[items[0] ?? 0]?.title ?? '') : '';
    const body = panels.nextBody;
    if (!items.length) {
      body.replaceChildren(
        el(doc, 'div', { class: 'pnx-ui-hint pnx-ui-empty-note' }, t('ui.next.last')),
      );
      return;
    }
    if (mode !== 'strip') {
      const p = preview(0);
      p.show(items[0] ?? null, 0);
      body.replaceChildren(el(doc, 'div', { class: 'pnx-ui-stagebox' }, p.el));
      return;
    }
    const strip = el(doc, 'div', { class: 'pnx-ui-nstrip', 'data-n': items.length });
    items.forEach((i, k) => {
      const p = preview(k);
      p.show(i, 0);
      strip.append(
        el(
          doc,
          'div',
          { class: 'pnx-ui-nth' },
          p.el,
          el(
            doc,
            'i',
            {},
            k === 0 ? t('ui.next.badgeFirst', { n: i + 1 }) : t('ui.next.badge', { k, n: i + 1 }),
          ),
        ),
      );
    });
    body.replaceChildren(strip);
  };
  let lastCur = -1;
  const paint = (): void => {
    const { slide } = ui.session.nav();
    paintNext(slide);
    panels.slideCount.textContent = t('ui.slides.count', { n: slide + 1, total: talk.total });
    if (slide !== lastCur) {
      lastCur = slide;
      rows.forEach((r, i) => r.setAttribute('aria-current', String(i === slide)));
      const cr = rows[slide];
      const l = panels.slideList;
      if (cr && l.clientHeight) {
        const top = cr.offsetTop;
        const bottom = top + cr.offsetHeight;
        if (top < l.scrollTop) l.scrollTop = top - 6;
        else if (bottom > l.scrollTop + l.clientHeight) l.scrollTop = bottom - l.clientHeight + 6;
      }
    }
  };
  times();
  size();
  return {
    paint,
    times,
    size,
    stop: () => {
      for (const p of pool) p.stop();
    },
  };
}
