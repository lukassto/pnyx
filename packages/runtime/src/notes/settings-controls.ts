// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Env } from '../dom/env';
import { h, setVar } from '../dom/h';

export interface Control {
  readonly el: HTMLElement;
  /** Show the current value. */
  sync(): void;
}

/** An on and off pair as one switch: a button with `role="switch"` that names what it turns on. */
function onOffSwitch<T extends string>(
  env: Env,
  label: string,
  get: () => T,
  set: (v: T) => void,
): Control {
  const knob = h(env.doc, 'span', { class: 'pnx-switch-knob' });
  const el = h(
    env.doc,
    'button',
    { type: 'button', role: 'switch', class: 'pnx-toggle', 'aria-label': label },
    knob,
  );
  el.addEventListener('click', () => set((get() === 'on' ? 'off' : 'on') as T));
  return { el, sync: () => el.setAttribute('aria-checked', String(get() === 'on')) };
}

/** A group of buttons where one is pressed. An on and off pair is drawn as a switch. */
export function segmented<T extends string>(
  env: Env,
  options: readonly { value: T; label: string }[],
  get: () => T,
  set: (v: T) => void,
  label = '',
): Control {
  const values = options
    .map((o) => o.value)
    .sort()
    .join(' ');
  if (values === 'off on') return onOffSwitch(env, label, get, set);
  const el = h(env.doc, 'div', { class: 'pnx-seg-group', role: 'group' });
  const buttons = options.map((o) => {
    const b = h(env.doc, 'button', { type: 'button', class: 'pnx-seg' }, o.label);
    b.addEventListener('click', () => set(o.value));
    el.append(b);
    return b;
  });
  const sync = (): void =>
    buttons.forEach((b, i) => {
      const on = options[i]?.value === get();
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  return { el, sync };
}

/** A slider with the value written next to it. Changes apply while dragging. */
export function slider(
  env: Env,
  label: string,
  lo: number,
  hi: number,
  step: number,
  get: () => number,
  set: (v: number) => void,
  show: (v: number) => string = (v) => String(Math.round(v * 10) / 10),
): Control {
  const input = h(env.doc, 'input', {
    type: 'range',
    min: lo,
    max: hi,
    step,
    'aria-label': label,
    class: 'pnx-range',
  });
  const out = h(env.doc, 'output', { class: 'pnx-out' });
  input.addEventListener('input', () => set(Number(input.value)));
  return {
    el: h(env.doc, 'div', { class: 'pnx-slider' }, input, out),
    sync: () => {
      input.value = String(get());
      out.textContent = show(get());
    },
  };
}

/** A row of colour dots from the palette. */
export function palette(
  env: Env,
  label: string,
  get: () => string,
  set: (v: string) => void,
): Control {
  const el = h(env.doc, 'div', {
    class: 'pnx-seg-group pnx-dots-group',
    role: 'group',
    'aria-label': label,
  });
  const names = Object.keys(DEFAULTS.palette);
  const buttons = names.map((name) => {
    const b = h(env.doc, 'button', {
      type: 'button',
      class: 'pnx-swatch',
      title: name,
      'aria-label': name,
    });
    setVar(b, '--c', (DEFAULTS.palette as Record<string, string>)[name] ?? 'currentColor');
    b.addEventListener('click', () => set(name));
    el.append(b);
    return b;
  });
  return {
    el,
    sync: () =>
      buttons.forEach((b, i) => {
        b.classList.toggle('is-on', names[i] === get());
        b.setAttribute('aria-pressed', String(names[i] === get()));
      }),
  };
}

/** A number input that applies its value on change. */
export function numberField(
  env: Env,
  label: string,
  get: () => number,
  set: (v: number) => void,
  max: number,
): Control {
  const input = h(env.doc, 'input', {
    type: 'number',
    min: 0,
    max,
    class: 'pnx-num',
    'aria-label': label,
  });
  input.addEventListener('change', () => set(Number(input.value)));
  input.addEventListener('keydown', (e) => e.stopPropagation());
  return { el: input, sync: () => void (input.value = String(get())) };
}

/** A drop-down that applies its value on change. */
export function selectField(
  env: Env,
  label: string,
  options: readonly { value: string; label: string }[],
  get: () => string,
  set: (v: string) => void,
): Control {
  const sel = h(env.doc, 'select', { class: 'pnx-select', 'aria-label': label });
  for (const o of options) sel.append(h(env.doc, 'option', { value: o.value }, o.label));
  sel.addEventListener('change', () => set(sel.value));
  sel.addEventListener('keydown', (e) => e.stopPropagation());
  return { el: sel, sync: () => void (sel.value = get()) };
}
