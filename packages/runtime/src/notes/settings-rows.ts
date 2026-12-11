// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { SettingId } from '../logic/settings';
import type { Ctx } from './ctx';
import { resetOps } from './settings-reset';
import { type Control, segmented } from './settings-controls';

type OnOff = 'pacing' | 'mirrorDraw' | 'mirrorMarks' | 'mirrorLive' | 'mirrorPointer';
type Choice = 'scheme' | 'motion' | 'timerMode';

export interface Rows {
  row(label: string, ctl: Control, ...ids: SettingId[]): HTMLElement;
  /** Show the current values and the reset arrows. */
  sync(): void;
  onOff(id: OnOff): Control;
  choice(id: Choice, prefix: string, values: readonly string[]): Control;
  section(title: string, ...kids: HTMLElement[]): HTMLElement;
  /** A section whose rarely changed rows sit in a closed More. */
  group(title: string, main: readonly HTMLElement[], more: readonly HTMLElement[]): HTMLElement;
}

/** The reset arrow of a row. A click resets its settings and offers undo in a toast. */
function resetButton(
  ctx: Ctx,
  ops: ReturnType<typeof resetOps>,
  label: string,
  ids: readonly SettingId[],
): HTMLButtonElement {
  const { t, toast } = ctx;
  const reset = h(
    ctx.env.doc,
    'button',
    {
      type: 'button',
      class: 'pnx-reset',
      title: t('set.reset'),
      'aria-label': `${t('set.reset')}: ${label}`,
    },
    '↺',
  );
  reset.addEventListener('click', () => {
    const before = ids.map((id) => [id, ops.reset(id)] as const);
    toast.show(t('toast.reset'), {
      label: t('notes.undo'),
      run: () => ops.restore(Object.fromEntries(before.filter(([, v]) => v !== null))),
    });
  });
  return reset;
}

const slug = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-');

/** The reset of a whole section: every row in it back to its default, with undo. */
function groupReset(
  ctx: Ctx,
  ops: ReturnType<typeof resetOps>,
  section: HTMLElement,
): HTMLButtonElement {
  const { t, toast } = ctx;
  const b = h(
    ctx.env.doc,
    'button',
    { type: 'button', class: 'pnx-link pnx-greset' },
    t('set.groupReset'),
  );
  b.addEventListener('click', () => {
    const ids = Array.from(section.querySelectorAll('[data-ids]')).flatMap(
      (r) => (r.getAttribute('data-ids') ?? '').split(' ').filter(Boolean) as SettingId[],
    );
    const before = Object.fromEntries(ids.map((id) => [id, ops.reset(id)] as const));
    toast.show(t('toast.groupReset', { group: section.querySelector('h3')?.textContent ?? '' }), {
      label: t('notes.undo'),
      run: () => ops.restore(before),
    });
  });
  return b;
}

/** The closed "More" block of a group, or nothing when the group has no rare rows. */
function moreSection(ctx: Ctx, more: readonly HTMLElement[]): HTMLElement[] {
  const { doc } = ctx.env;
  if (more.length === 0) return [];
  return [
    h(doc, 'details', { class: 'pnx-more' }, h(doc, 'summary', {}, ctx.t('tools.more')), ...more),
  ];
}

/** The pieces every settings row is made of: label, control and a reset arrow that offers undo. */
export function createRows(ctx: Ctx): Rows {
  const { env, t, settings } = ctx;
  const ops = resetOps(settings);
  const { doc } = env;
  const rows: { ids: SettingId[]; ctl: Control; reset: HTMLButtonElement; el: HTMLElement }[] = [];
  const sync = (): void => {
    for (const r of rows) {
      r.ctl.sync();
      const same = r.ids.every((id) => ops.isDefault(id));
      r.reset.hidden = same;
      r.el.toggleAttribute('data-changed', !same);
    }
  };
  const row = (label: string, ctl: Control, ...ids: SettingId[]): HTMLElement => {
    const reset = resetButton(ctx, ops, label, ids);
    // A switch carries no words of its own, so it takes the label of its row.
    if (ctl.el.getAttribute('role') === 'switch') ctl.el.setAttribute('aria-label', label);
    const el = h(
      doc,
      'div',
      { class: 'pnx-srow', 'data-ids': ids.join(' ') },
      h(doc, 'span', { class: 'pnx-slabel' }, label),
      ctl.el,
      reset,
    );
    rows.push({ ids, ctl, reset, el });
    return el;
  };
  const onOff = (id: OnOff): Control =>
    segmented(
      env,
      [
        { value: 'on', label: t('set.on') },
        { value: 'off', label: t('set.off') },
      ],
      () => settings.get(id),
      (v) => settings.set(id, v),
    );
  const choice = (id: Choice, prefix: string, values: readonly string[]): Control =>
    segmented(
      env,
      values.map((v) => ({ value: v, label: t(`${prefix}.${v}`) })),
      () => settings.get(id) as string,
      (v) => settings.set(id, v as never),
    );
  const section = (title: string, ...kids: HTMLElement[]): HTMLElement => {
    const el = h(doc, 'section', { class: 'pnx-ssection', id: `pnx-set-${slug(title)}` });
    el.append(
      h(doc, 'div', { class: 'pnx-shead' }, h(doc, 'h3', {}, title), groupReset(ctx, ops, el)),
      ...kids,
    );
    return el;
  };
  const group = (title: string, main: readonly HTMLElement[], more: readonly HTMLElement[]) =>
    section(title, ...main, ...moreSection(ctx, more));
  return { row, sync, onOff, choice, section, group };
}
