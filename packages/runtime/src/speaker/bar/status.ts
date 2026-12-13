// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../../config/defaults';
import { ENV_SPEAKER_SERVER_COMMAND } from '../../config/generated';
import { viewUrl } from '../../logic/view';
import type { IconName } from '../kit/icon-data';
import { btn, el, icon } from '../kit/dom';
import { type LinkState, linkState } from '../logic/link-state';
import type { Ui } from '../ui';

/** The connection chip, its popover and the state it shows. */
export interface Status {
  readonly build: () => HTMLElement;
  readonly state: () => LinkState;
  /** Re-read the session status; returns true when the chip state changed. */
  readonly update: () => boolean;
  readonly stop: () => void;
}

type Act = readonly [string, IconName, () => void, string];

/** Create the connection status. `onChange` repaints the bar, the tab and the favicon. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the link state across the chip, the popover and the tick
export function createStatus(ui: Ui, onChange: () => void): Status {
  const { session, env, t, doc, kit } = ui;
  let since = env.clock.now();
  let ever = session.status() === 'synced';
  let last = session.status();
  let shown: LinkState = 'connecting';
  const grace = DEFAULTS.heartbeatMs * DEFAULTS.heartbeatMisses;
  const compute = (): LinkState =>
    linkState({
      status: session.status(),
      sinceMs: env.clock.now() - since,
      everSynced: ever,
      behind: false,
      graceMs: grace,
    });
  const deckUrl = (): string => viewUrl(env.win.location.href, 'deck');
  const copy = (text: string, done: string): void => {
    env.win.navigator.clipboard
      .writeText(text)
      .then(() => ui.toast(done))
      .catch(() => ui.toast(t('ui.status.copyFailed')));
  };
  const reconnect = (): void => {
    session.reconnect();
    since = env.clock.now();
    update();
  };
  const actions = (s: LinkState): readonly Act[] => {
    const copyLink: Act = [
      t('ui.status.copyLink'),
      'copy',
      () => copy(deckUrl(), t('ui.status.linkCopied')),
      '',
    ];
    const open: Act = [
      t('ui.status.openAudience'),
      'link',
      () => {
        env.win.open(deckUrl(), '_blank', 'noopener');
        ui.toast(t('ui.status.audienceOpened'));
      },
      '',
    ];
    if (s === 'on') return [copyLink, open];
    if (s === 'connecting')
      return [
        [t('ui.status.retry'), 'sync', reconnect, 'pri'],
        [t('ui.status.cancel'), 'x', () => ((since = -Infinity), update()), ''],
      ];
    if (s === 'sync') return [[t('ui.status.resync'), 'sync', reconnect, 'pri'], open];
    if (s === 'off') return [[t('ui.status.reconnect'), 'sync', reconnect, 'pri'], copyLink];
    return [
      [t('ui.status.retryShort'), 'sync', reconnect, 'pri'],
      [
        t('ui.status.copyDetails'),
        'copy',
        () => copy(t('ui.status.errorDetail'), t('ui.status.detailsCopied')),
        '',
      ],
    ];
  };
  const popover = (anchor: Element): void => {
    const s = shown;
    const box = el(doc, 'div', { class: 'pnx-ui-stpop stpopw', 'data-link': s });
    box.append(
      el(
        doc,
        'div',
        { class: 'hd' },
        el(doc, 'div', { class: 'big' }, el(doc, 'i')),
        el(
          doc,
          'div',
          {},
          el(doc, 'b', {}, t(`ui.status.title.${s}`)),
          el(doc, 'div', { class: 'pnx-ui-hint' }, t(`ui.status.sub.${s}`)),
        ),
      ),
      el(doc, 'p', { class: 'pnx-ui-hint body' }, t(`ui.status.text.${s}`)),
    );
    if (s === 'off')
      box.append(
        el(doc, 'div', { class: 'code' }, ENV_SPEAKER_SERVER_COMMAND),
        el(doc, 'p', { class: 'pnx-ui-hint' }, t('ui.status.offHint')),
      );
    if (s === 'error') box.append(el(doc, 'div', { class: 'code' }, t('ui.status.errorDetail')));
    if (s === 'on') {
      const names = session.transports().join(', ') || t('ui.status.local');
      box.append(
        el(
          doc,
          'dl',
          {},
          el(doc, 'dt', {}, t('ui.status.transport')),
          el(doc, 'dd', {}, names),
          el(doc, 'dt', {}, t('ui.status.audience')),
          el(doc, 'dd', {}, t('ui.status.open')),
        ),
      );
    }
    const row = el(doc, 'div', { class: 'acts' });
    for (const [label, ic, run, cls] of actions(s))
      row.append(
        btn(doc, cls, [icon(doc, ic), label], () => {
          ui.pops.closeAll();
          run();
        }),
      );
    box.append(row);
    ui.pops.open(anchor, box, { align: 'start' });
  };
  const update = (): boolean => {
    const st = session.status();
    if (st !== last) {
      last = st;
      since = env.clock.now();
      if (st === 'synced') ever = true;
    }
    const next = compute();
    if (next === shown) return false;
    shown = next;
    kit.app.dataset.link = next;
    for (const chip of kit.app.querySelectorAll<HTMLElement>('.pnx-ui-status')) paintChip(chip);
    onChange();
    return true;
  };
  const paintChip = (chip: HTMLElement): void => {
    const name = t(`ui.status.${shown}`);
    const span = chip.querySelector('span');
    if (span) span.textContent = name;
    chip.dataset.tip = t('ui.status.tip', { state: t(`ui.status.inline.${shown}`) });
  };
  const stopEvents = session.on((e) => {
    if (e.t === 'status') update();
  });
  const stopTick = env.clock.every(1000, () => void update());
  shown = compute();
  kit.app.dataset.link = shown;
  return {
    build: () => {
      const chip = el(
        doc,
        'button',
        {
          type: 'button',
          class: 'pnx-ui-status',
          onclick: (e: MouseEvent) => popover(e.currentTarget as Element),
        },
        el(doc, 'i', { class: 'pnx-ui-sdot' }),
        el(doc, 'span'),
      );
      paintChip(chip);
      return chip;
    },
    state: () => shown,
    update,
    stop: () => {
      stopEvents();
      stopTick();
    },
  };
}
