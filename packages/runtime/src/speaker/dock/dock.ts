// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ctx } from '../../notes/ctx';
import type { DrawState, Tool } from '../../notes/draw';
import { el, ibtn, icon } from '../kit/dom';
import { sortable } from '../kit/sortable';
import type { IconName } from '../kit/icon-data';
import type { Ui } from '../ui';
import { clearMenu, clearOps, moreMenu, SCREEN } from './menus';
import { swatchColour, swatchMenu } from './swatch';

/** The floating toolbar on the slide: tools, colour, undo, clear and the screen menu. */
export interface Dock {
  /** Draw the toolbar again, after its order, pins or position changed. */
  readonly build: () => void;
  readonly setTool: (tool: Exclude<Tool, 'none'>, quiet?: boolean) => void;
  /** Back to the pointer from any other tool. */
  readonly leave: () => void;
  readonly setColor: (i: number) => void;
  readonly onTool: (fn: (tool: Tool) => void) => void;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  /** Remove the listeners of the toolbar. */
  readonly stop: () => void;
}

/** The tools in their default order, with icon and key. */
const TOOLS: readonly (readonly [Exclude<Tool, 'none'>, IconName, string])[] = [
  ['pointer', 'pointer', 'P'],
  ['laser', 'laser', 'L'],
  ['pen', 'pen', 'D'],
  ['highlighter', 'hl', 'H'],
  ['eraser', 'eraser', 'E'],
  ['mark', 'pin', 'M'],
];

/** The tools in the order the presenter arranged. */
function orderedTools(order: readonly string[]): typeof TOOLS {
  if (!order.length) return TOOLS;
  const picked = order.map((id) => TOOLS.find((x) => x[0] === id)).filter((x) => x !== undefined);
  return [...picked, ...TOOLS.filter((x) => !order.includes(x[0]))];
}

/** Build the toolbar into the dock element of the slide panel. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the tool state across the toolbar handlers
export function createDock(
  ui: Ui,
  ctx: Ctx,
  draw: DrawState,
  dockEl: HTMLElement,
  surface: HTMLElement,
): Dock {
  const { doc, t, prefs, session } = ui;
  const listeners: ((tool: Tool) => void)[] = [];
  const ops = clearOps(ui, ctx);
  const paint = (): void => {
    for (const b of Array.from(dockEl.querySelectorAll<HTMLElement>('.pnx-ui-tool[data-t]')))
      b.setAttribute('aria-pressed', String(b.dataset.t === draw.tool));
    surface.setAttribute('data-tool', draw.tool);
    surface
      .closest('.pnx-ui-stagebox')
      ?.classList.toggle('tool-active', draw.tool !== 'pointer' && draw.tool !== 'none');
    const sw = dockEl.querySelector<HTMLElement>('.pnx-ui-dockswatch');
    if (!sw) return;
    const c = swatchColour(ui, draw);
    sw.style.visibility = c ? '' : 'hidden';
    const dot = sw.firstElementChild as HTMLElement | null;
    if (c && dot) dot.style.background = c;
  };
  // A colour changed in the settings dialog shows on the swatch at once.
  const stopSettings = ui.settings.subscribe(paint);
  const setTool: Dock['setTool'] = (tool, quiet = false) => {
    draw.tool = draw.tool !== tool ? tool : tool === 'pointer' ? 'none' : 'pointer';
    const slide = session.nav().slide;
    if (draw.tool !== 'laser') session.pointer(false, 0, 0, slide);
    if (draw.tool !== 'pointer') session.cursor(false, 0, 0, slide);
    paint();
    listeners.forEach((fn) => {
      fn(draw.tool);
    });
    if (quiet || draw.tool === 'mark') return;
    ui.toast(
      draw.tool === 'none' ? t('toast.toolOff') : t('toast.tool', { tool: t(`tool.${draw.tool}`) }),
    );
  };
  const tool = (id: Exclude<Tool, 'none'>, name: IconName, key: string): HTMLElement =>
    ibtn(doc, name, t(`tool.${id}`), () => setTool(id, true), {
      class: 'pnx-ui-tool',
      'data-t': id,
      'data-tool': id,
      'data-kbd': key,
      'aria-pressed': String(id === draw.tool),
    });
  // eslint-disable-next-line max-lines-per-function -- the toolbar groups read the shared tool state
  const build = (): void => {
    ui.tips.hide();
    const pos = prefs.get('dock');
    dockEl.dataset.pos = pos;
    const cur = dockEl.closest<HTMLElement>('.pnx-ui-panel');
    if (cur) cur.dataset.dock = pos;
    const above = pos !== 'top';
    const grip = ibtn(doc, 'grip', t('ui.tools.move'), () => undefined, {
      class: 'pnx-ui-tool grip',
      'data-dockgrip': '1',
      'data-sub': t('ui.tools.moveSub'),
    });
    const tools = el(
      doc,
      'div',
      { class: 'pnx-ui-dg' },
      grip,
      ...orderedTools(prefs.get('toolOrder')).map(([id, ic, k]) => tool(id, ic, k)),
    );
    const swatch = el(
      doc,
      'button',
      {
        type: 'button',
        class: 'pnx-ui-tool pnx-ui-dockswatch',
        'data-tip': t('ui.tools.colour'),
        'data-kbd': '1 2 3 4',
        'data-sub': t('ui.tools.colourSub'),
        onclick: (e: MouseEvent) => swatchMenu(ui, draw, e.currentTarget as Element, above, paint),
      },
      el(doc, 'i', { class: 'pnx-ui-swatch' }),
    );
    const hist = el(
      doc,
      'div',
      { class: 'pnx-ui-dg' },
      swatch,
      ibtn(doc, 'undo', t('ui.tools.undo'), ops.undo, { class: 'pnx-ui-tool', 'data-kbd': 'Z' }),
      ibtn(doc, 'undo', t('ui.tools.redo'), ops.redo, {
        class: 'pnx-ui-tool redo',
        'data-kbd': 'Shift+Z',
      }),
    );
    const split = el(
      doc,
      'div',
      { class: 'pnx-ui-split' },
      el(
        doc,
        'button',
        {
          type: 'button',
          'data-tip': t('ui.tools.clearTip'),
          'data-kbd': 'Shift+Del',
          onclick: () => ops.clear('both'),
        },
        icon(doc, 'trash'),
        el(doc, 'span', {}, t('ui.tools.clear')),
      ),
      ibtn(doc, 'chev', t('ui.tools.clearMore'), (e) =>
        clearMenu(ui, ops, e.currentTarget as Element, above),
      ),
    );
    const pins = prefs.get('dockPins').filter((k) => k in SCREEN) as (keyof typeof SCREEN)[];
    const screen = el(
      doc,
      'div',
      { class: 'pnx-ui-dg' },
      ...pins.map((k) => {
        const [ic, key, run] = SCREEN[k];
        return ibtn(doc, ic, t(`ui.tools.${k}`), () => run(ui), {
          class: 'pnx-ui-tool',
          'data-kbd': key,
          'data-sub': t(`ui.tools.${k}Sub`),
        });
      }),
      ibtn(
        doc,
        'more',
        t('ui.tools.more'),
        (e) => moreMenu(ui, e.currentTarget as Element, above),
        {
          class: 'pnx-ui-tool',
          'data-sub': t('ui.tools.moreSub'),
        },
      ),
    );
    dockEl.replaceChildren(tools, hist, el(doc, 'div', { class: 'pnx-ui-dg' }, split), screen);
    paint();
  };
  // Arrange mode: the tools of the first group can be dragged into a new order.
  const stopSort = sortable(ui.kit, dockEl, {
    zone: '.pnx-ui-dg:first-child',
    item: '.pnx-ui-tool[data-t]',
    axis: 'grid',
    nearest: true,
    pad: 40,
    enabled: () => ui.kit.app.classList.contains('arranging'),
    onDrop: ({ item, to }) => {
      const id = item.dataset.t ?? '';
      const order: string[] = orderedTools(prefs.get('toolOrder'))
        .map((x) => x[0])
        .filter((x) => x !== id);
      order.splice(to.index, 0, id);
      ui.set('toolOrder', order);
    },
  });
  return {
    build,
    stop: () => {
      stopSettings();
      stopSort();
    },
    setTool,
    leave: () => {
      if (draw.tool !== 'pointer' && draw.tool !== 'none') setTool(draw.tool, true);
    },
    setColor: (i) => {
      draw.color = Math.max(0, Math.min(3, i));
      paint();
    },
    onTool: (fn) => void listeners.push(fn),
    undo: ops.undo,
    redo: ops.redo,
    clear: () => ops.clear('drawings'),
  };
}
