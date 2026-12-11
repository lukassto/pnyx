// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { type Field, type FieldGroup, HEX } from '../logic/fields';
import { LOOK_FIELDS, type LookId } from '../logic/look';
import { LOCAL_FIELDS } from '../logic/presenter';
import type { Settings } from '../logic/settings';
import type { Ctx } from './ctx';
import { type Control, palette, segmented, slider } from './settings-controls';
import type { Rows } from './settings-rows';

/** Marker colour: preset dots and a typed `#rrggbb`, both checked by the look table. */
function colourControl(ctx: Ctx, f: Field): Control {
  const { env, t, settings } = ctx;
  const id = f.id as LookId;
  const get = (): string => settings.get(id);
  const dots = f.values.map((name) => {
    const b = h(env.doc, 'button', {
      type: 'button',
      class: 'pnx-swatch',
      title: valueLabel(t, id, name),
      'aria-label': valueLabel(t, id, name),
    });
    b.setAttribute('data-v', name);
    b.addEventListener('click', () => settings.set(id, name));
    return b;
  });
  const typed = h(env.doc, 'input', {
    type: 'text',
    class: 'pnx-num pnx-hex',
    maxlength: 7,
    placeholder: '#rrggbb',
    'aria-label': t(`set.${id}`),
  });
  typed.addEventListener('keydown', (e) => e.stopPropagation());
  typed.addEventListener('change', () => {
    const v = typed.value.trim();
    if (HEX.test(v)) settings.set(id, v.toLowerCase());
    else ctx.toast.show(t('set.badColour'));
    typed.value = get().startsWith('#') ? get() : '';
  });
  const el = h(
    env.doc,
    'div',
    { class: 'pnx-seg-group pnx-dots-group', role: 'group' },
    ...dots,
    typed,
  );
  return {
    el,
    sync: () => {
      dots.forEach((b, i) => b.classList.toggle('is-on', f.values[i] === get()));
      typed.value = get().startsWith('#') ? get() : '';
    },
  };
}

const SHARED = new Set(
  'small medium large xl thin normal thick none light strong black white'.split(' '),
);

/** The label of one value: on and off, seconds and never are shared, the rest has its own string. */
export function valueLabel(t: Ctx['t'], id: string, v: string): string {
  // The controls row has its own words for "never" (always shown) and for the corner.
  if (id === 'chromeHide') return t(`set.chromeHide.${/^\d+$/.test(v) ? 'sec' : v}`, { n: v });
  if (v === 'on' || v === 'off') return t(`set.${v}`);
  if (v === 'never') return t('set.never');
  if (SHARED.has(v)) return t(`set.v.${v}`);
  return /^\d+$/.test(v) ? t('set.sec', { n: v }) : t(`set.${id}.${v}`);
}

/** A table row of whole numbers in steps, shown as a slider with the value in percent. */
function sliderControl(ctx: Ctx, f: Field): Control {
  const { t, settings } = ctx;
  const id = f.id as Parameters<Settings['get']>[0];
  const nums = f.values.map(Number);
  return slider(
    ctx.env,
    t(`set.${f.id}`),
    Math.min(...nums),
    Math.max(...nums),
    nums[1]! - nums[0]!,
    () => Number(settings.get(id)),
    (v) => settings.set(id, String(v)),
    (v) => t('set.pct', { n: v }),
  );
}

const ALL: readonly Field[] = [...LOOK_FIELDS, ...LOCAL_FIELDS];

/** The rows of one group, built from the look and presenter tables, split into common and More. */
export function fieldRows(
  ctx: Ctx,
  rows: Rows,
  group: FieldGroup,
): { main: HTMLElement[]; more: HTMLElement[] } {
  const { t, settings } = ctx;
  const build = (f: Field): HTMLElement => {
    const id = f.id as Parameters<Settings['get']>[0];
    const ctl: Control = f.slider
      ? sliderControl(ctx, f)
      : f.palette
        ? palette(
            ctx.env,
            t(`set.${f.id}`),
            () => settings.get(id) as string,
            (v) => settings.set(id, v),
          )
        : f.custom === true
          ? colourControl(ctx, f)
          : segmented(
              ctx.env,
              f.values.map((v) => ({ value: v, label: valueLabel(t, f.id, v) })),
              () => settings.get(id) as string,
              (v) => settings.set(id, v as never),
            );
    return rows.row(t(`set.${f.id}`), ctl, id);
  };
  // The preset row has its own control, see settings-layout.ts.
  const mine = ALL.filter((f) => f.group === group && f.id !== 'layout');
  return {
    main: mine.filter((f) => f.more !== true).map(build),
    more: mine.filter((f) => f.more === true).map(build),
  };
}
