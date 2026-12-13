// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, el } from './dom';

/** A segmented control with one moving indicator. */
export interface Seg<V extends string | number> {
  readonly el: HTMLElement;
  readonly set: (v: V) => void;
  readonly place: () => void;
}

/** One option of a segmented control: value, label and an optional tooltip. */
export type SegOption<V> = readonly [V, string, string?];

const live = new Set<Seg<string | number>>();

/** Create a segmented control. */
export function seg<V extends string | number>(
  doc: Document,
  opts: readonly SegOption<V>[],
  value: V,
  onchange: (v: V) => void,
  cls = '',
): Seg<V> {
  let cur = value;
  const root = el(doc, 'div', { class: `pnx-ui-seg ${cls}`.trim(), role: 'radiogroup' });
  const ind = el(doc, 'span', { class: 'ind' });
  root.append(ind);
  const place = (): void => {
    const b = root.querySelector<HTMLElement>('[aria-checked=true]');
    if (!b || !root.offsetWidth) return;
    ind.style.width = `${b.offsetWidth}px`;
    ind.style.transform = `translateX(${b.offsetLeft - 2}px)`;
  };
  const sync = (): void => {
    for (const b of all(root, 'button'))
      b.setAttribute('aria-checked', String(b.dataset.v === String(cur)));
    place();
  };
  for (const [v, label, tip] of opts) {
    const pick = (): void => {
      cur = v;
      sync();
      onchange(v);
    };
    root.append(
      el(
        doc,
        'button',
        {
          type: 'button',
          role: 'radio',
          'data-v': String(v),
          'aria-checked': String(String(v) === String(cur)),
          'data-tip': tip ?? null,
          onclick: pick,
        },
        label,
      ),
    );
  }
  const api: Seg<V> = {
    el: root,
    set: (v) => {
      cur = v;
      sync();
    },
    place,
  };
  live.add(api as Seg<string | number>);
  const raf = doc.defaultView?.requestAnimationFrame.bind(doc.defaultView);
  raf?.(() => {
    ind.style.transition = 'none';
    place();
    raf(() => {
      ind.style.transition = '';
    });
  });
  return api;
}

/** Move every connected indicator to its checked button, after a resize. */
export function placeSegs(): void {
  for (const s of live) {
    if (!s.el.isConnected) live.delete(s);
    else s.place();
  }
}

/** A switch with a round knob. */
export interface Toggle {
  readonly el: HTMLButtonElement;
  readonly set: (v: boolean) => void;
}

/** Create a switch. */
export function toggle(doc: Document, value: boolean, onchange: (v: boolean) => void): Toggle {
  let cur = value;
  const b = el(doc, 'button', {
    type: 'button',
    class: 'pnx-ui-tg',
    role: 'switch',
    'aria-checked': String(cur),
  });
  b.addEventListener('click', () => {
    cur = !cur;
    b.setAttribute('aria-checked', String(cur));
    onchange(cur);
  });
  return {
    el: b,
    set: (v) => {
      cur = v;
      b.setAttribute('aria-checked', String(v));
    },
  };
}

/** A select element with value and label pairs. */
export function select<V extends string>(
  doc: Document,
  opts: readonly (readonly [V, string])[],
  value: V,
  onchange: (v: V) => void,
): HTMLSelectElement {
  const s = el(doc, 'select', { class: 'pnx-ui-sel' });
  for (const [v, label] of opts)
    s.append(el(doc, 'option', { value: v, selected: v === value }, label));
  s.addEventListener('change', () => {
    onchange(s.value as V);
  });
  return s;
}
