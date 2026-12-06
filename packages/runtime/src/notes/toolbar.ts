// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import type { DrawState, Tool } from './draw';
import { TOOLS, toolKey } from './layout';
import { toolbarButton } from './toolbar-button';
import { createHistoryActions } from './toolbar-history';
import { createSwatches } from './toolbar-swatches';

export interface Toolbar {
  setTool(tool: Tool, quiet?: boolean): void;
  /** Back to the pointer from any other tool. Does nothing while the pointer is active. */
  leave(): void;
  undo(): void;
  redo(): void;
  clear(): void;
  setColor(index: number): void;
  /** Repaint the swatches after the pen colours changed in the settings. */
  repaint(): void;
  onTool(fn: (tool: Tool) => void): void;
}

/** Drawing tools, pen colours, size, undo and clear. */
export function createToolbar(ctx: Ctx, draw: DrawState, surface: HTMLElement): Toolbar {
  const { env, t, session, toast } = ctx;
  const host = ctx.layout.slots.tools;
  const buttons = new Map<Tool, HTMLButtonElement>();
  const listeners: ((tool: Tool) => void)[] = [];
  const paintTools = (): void => {
    buttons.forEach((b, k) => {
      b.classList.toggle('is-on', k === draw.tool);
      b.setAttribute('aria-pressed', String(k === draw.tool));
    });
    surface.setAttribute('data-tool', draw.tool);
    host.setAttribute('data-tool', draw.tool);
  };
  const setTool: Toolbar['setTool'] = (tool, quiet = false) => {
    // Leaving a tool by its own key falls back to the pointer, which is the resting tool.
    draw.tool = draw.tool !== tool ? tool : tool === 'pointer' ? 'none' : 'pointer';
    paintTools();
    const slide = session.nav().slide;
    if (draw.tool !== 'laser') session.pointer(false, 0, 0, slide);
    if (draw.tool !== 'pointer') session.cursor(false, 0, 0, slide);
    listeners.forEach((fn) => fn(draw.tool));
    // Marks mode has its own pill and a first-use hint, which a generic toast would replace.
    if (quiet || draw.tool === 'mark') return;
    const name = draw.tool === 'none' ? '' : t(toolKey(draw.tool));
    toast.show(draw.tool === 'none' ? t('toast.toolOff') : t('toast.tool', { tool: name }));
  };

  for (const tool of TOOLS) {
    const b = toolbarButton(env, 'pnx-tool', tool, t(toolKey(tool)), () => setTool(tool));
    b.setAttribute('data-tool', tool);
    buttons.set(tool, b);
    host.append(b);
  }
  paintTools();
  const swatches = createSwatches(ctx, draw);
  const history = createHistoryActions(ctx);
  host.append(h(env.doc, 'span', { class: 'pnx-sep' }), swatches.el, history.el);
  return {
    setTool,
    leave: () => {
      if (draw.tool !== 'pointer' && draw.tool !== 'none') setTool(draw.tool, true);
    },
    undo: history.undo,
    redo: history.redo,
    clear: history.clear,
    setColor: swatches.setColor,
    repaint: swatches.repaint,
    onTool: (fn) => void listeners.push(fn),
  };
}
