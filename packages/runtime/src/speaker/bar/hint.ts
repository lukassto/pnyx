// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../../config/defaults';
import { ENV_SPEAKER_HINT_DELAY_MS } from '../../config/generated';
import { readStore, writeStore } from '../../dom/env';
import { btn, clamp, el, icon } from '../kit/dom';
import type { Ui } from '../ui';
import { timerOps } from './timer';

/** Storage key that remembers the hint was answered. */
const SEEN = `${DEFAULTS.storagePrefix}:speaker-hint-timer`;

/** The first-use hint under the timer: start now, start by itself, or dismiss. */
export function createTimerHint(ui: Ui): { show: () => void; hide: (remember: boolean) => void } {
  const { doc, t, kit, env, talk } = ui;
  let node: HTMLElement | null = null;
  const hide = (remember: boolean): void => {
    node?.remove();
    node = null;
    if (remember) writeStore(env, SEEN, '1');
  };
  const show = (): void => {
    if (node || talk.run() !== 'ready' || readStore(env, SEEN) || talk.idx() !== 0) return;
    const tm = kit.app.querySelector('.pnx-ui-timer');
    if (!tm || kit.app.dataset.fit === 'phone') return;
    const ops = timerOps(ui);
    node = el(
      doc,
      'div',
      { class: 'pnx-ui-hintpop' },
      el(doc, 'b', {}, t('ui.hint.title')),
      t('ui.hint.text'),
      el(
        doc,
        'div',
        { class: 'row' },
        btn(doc, 'pri sm', [icon(doc, 'play'), t('ui.hint.now')], () => {
          hide(true);
          ops.start();
        }),
        btn(doc, 'sm', t('ui.hint.auto'), () => {
          ui.set('timerStart', 'advance', t('ui.hint.autoToast'));
          hide(true);
        }),
        btn(doc, 'ghost sm', t('ui.hint.ok'), () => hide(true)),
      ),
    );
    kit.layer.append(node);
    const r = kit.rel(tm);
    const w = node.offsetWidth;
    const x = clamp(r.x + r.w / 2 - 70, 8, kit.app.clientWidth - w - 8);
    node.style.left = `${x}px`;
    node.style.top = `${r.y + r.h + 10}px`;
    node.style.setProperty('--ax', `${clamp(r.x + 30 - x, 12, w - 24)}px`);
  };
  env.clock.after(ENV_SPEAKER_HINT_DELAY_MS, show);
  return { show, hide };
}
