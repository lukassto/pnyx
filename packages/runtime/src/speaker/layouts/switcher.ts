// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_PREFS_RECENT_LAYOUTS } from '../../config/generated';
import { all, btn, clamp, el, icon } from '../kit/dom';
import type { Pop } from '../kit/pop';
import { type Lx, actBtns, saveAsPop, scopeIcon, scopeUsed } from './acts';
import { curState } from './edit';
import { type Entry, keyOf } from './logic';
import { type Label, switcherSections } from './lists';
import { thumbTree } from './thumb';

/** Pinned layouts that get a key, Alt+1 to Alt+9. */
const KEYED_PINS = 9;
const PREVIEW_GAP = 10;
const EDGE = 8;

/** The card next to the switcher that shows the layout under the pointer large. */
function previewer(x: Lx): {
  show: (e: Entry, row: HTMLElement, pop: Pop) => void;
  hide: () => void;
} {
  const { ui, core } = x;
  const { doc, kit } = ui;
  let cur: HTMLElement | null = null;
  const hide = (): void => {
    cur?.remove();
    cur = null;
  };
  const show = (e: Entry, row: HTMLElement, pop: Pop): void => {
    hide();
    const small = e.kind === 'preset' ? core.descOf(e) : scopeUsed(x, e);
    const p = el(
      doc,
      'div',
      { class: 'pnx-ui-lprev' },
      el(doc, 'div', { class: 'big' }, thumbTree(doc, e.tree)),
      el(doc, 'b', {}, core.nameOf(e)),
      el(doc, 'small', {}, small),
    );
    kit.layer.append(p);
    cur = p;
    const pr = kit.rel(pop.el);
    const rr = kit.rel(row);
    const w = p.offsetWidth;
    const right = pr.x + pr.w + PREVIEW_GAP + w < kit.app.clientWidth;
    p.style.left = `${right ? pr.x + pr.w + PREVIEW_GAP : pr.x - w - PREVIEW_GAP}px`;
    const maxTop = kit.app.clientHeight - p.offsetHeight - EDGE;
    p.style.top = `${clamp(rr.y - 2 * PREVIEW_GAP, EDGE, Math.max(EDGE, maxTop))}px`;
  };
  return { show, hide };
}

/** The layout switcher: the current layout with its actions, search, and the layouts by group. */
// eslint-disable-next-line max-lines-per-function -- one popover closure shares the query, the selection and the preview.
export function laySwitcher(x: Lx, anchor: Element): void {
  const { ui, core } = x;
  const { doc, t, prefs } = ui;
  ui.pops.closeAll();
  ui.tips.hide();
  const prev = previewer(x);
  let open = true;
  let q = '';
  let sel = 0;
  const cs = curState(core);
  const cur = el(
    doc,
    'div',
    { class: 'cur', 'data-dirty': cs.dirty },
    el(
      doc,
      'div',
      { class: 't1' },
      el(doc, 'span', {}, icon(doc, 'layout')),
      cs.name,
      cs.dirty
        ? el(doc, 'span', { class: 'pnx-ui-dirtydot', 'data-tip': t('ui.lw.changed') })
        : null,
    ),
    el(doc, 'div', { class: 't2' }, cs.msg),
    cs.dirty ? el(doc, 'div', { class: 'acts' }, actBtns(x)) : null,
  );
  const list = el(doc, 'div', { class: 'list' });
  const label: Label = (e) => ({ name: core.nameOf(e), desc: core.descOf(e) });
  const row = (e: Entry, k: number): HTMLElement => {
    const r = el(
      doc,
      'button',
      {
        type: 'button',
        class: 'lrow2',
        'aria-current': String(keyOf(prefs.get('layoutId')) === e.key),
        'data-current': t('ui.lw.currentMark'),
        onclick: () => {
          pop.close();
          core.use(e.key);
        },
        onmouseenter: () => {
          // A closing switcher still fades under the pointer; it shows no preview any more.
          if (open) prev.show(e, r, pop);
        },
      },
      el(doc, 'div', { class: 'pnx-ui-mini' }, thumbTree(doc, e.tree)),
      el(doc, 'span', { class: 'nm' }, core.nameOf(e)),
      e.miss.length
        ? el(doc, 'span', { class: 'sc warn', 'data-tip': t('ui.lw.missShort') }, icon(doc, 'warn'))
        : null,
      scopeIcon(x, e.scope, 'sc'),
      k ? el(doc, 'span', { class: 'k' }, `Alt+${k}`) : null,
    );
    return r;
  };
  const draw = (): void => {
    list.replaceChildren();
    const secs = switcherSections(
      {
        entries: core.entries(),
        pins: prefs.get('pins'),
        recent: prefs.get('recentLay'),
        query: q,
        recentShown: ENV_SPEAKER_PREFS_RECENT_LAYOUTS,
      },
      label,
    );
    if (!secs.length && q.trim())
      list.append(el(doc, 'div', { class: 'pnx-ui-hint none' }, t('ui.lw.noMatch')));
    const pins = prefs.get('pins');
    for (const s of secs) {
      list.append(el(doc, 'div', { class: 'sec-l' }, t(`ui.lw.sec.${s.id}`)));
      for (const e of s.entries) {
        const at = pins.indexOf(e.key);
        list.append(row(e, s.id === 'pinned' && at < KEYED_PINS ? at + 1 : 0));
      }
    }
    all(list, '.lrow2')[sel]?.classList.add('hl');
  };
  const inp = el(doc, 'input', { type: 'text', placeholder: t('ui.lw.search') });
  inp.addEventListener('input', () => {
    q = inp.value;
    sel = 0;
    draw();
  });
  inp.addEventListener('keydown', (e) => {
    e.stopPropagation();
    const rows = all(list, '.lrow2');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, rows.length - 1);
      rows.forEach((r, i) => r.classList.toggle('hl', i === sel));
      rows[sel]?.scrollIntoView({ block: 'nearest' });
      rows[sel]?.dispatchEvent(new ui.env.win.MouseEvent('mouseenter'));
    } else if (e.key === 'Enter') rows[sel]?.click();
    else if (e.key === 'Escape') pop.close();
  });
  const foot = el(
    doc,
    'div',
    { class: 'foot' },
    btn(doc, 'sm ghost', [icon(doc, 'plus'), t('ui.lw.saveAsNew')], (e) => {
      saveAsPop(x, e.currentTarget as Element);
    }),
    btn(doc, 'sm ghost', [t('ui.lw.openWindow'), el(doc, 'kbd', {}, 'Shift+Alt+L')], () => {
      pop.close();
      ui.act.openLayouts();
    }),
  );
  const box = el(
    doc,
    'div',
    { class: 'pnx-ui-lsw' },
    cur,
    el(doc, 'label', { class: 'srch' }, icon(doc, 'search'), inp),
    list,
    foot,
  );
  draw();
  const pop = ui.pops.open(anchor, box, {
    align: 'start',
    onClose: () => {
      open = false;
      prev.hide();
    },
  });
  box.addEventListener('mouseleave', prev.hide);
  ui.env.win.requestAnimationFrame(() => {
    inp.focus();
  });
}
