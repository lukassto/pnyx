// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { barButton } from './bar-button';
import type { Tool } from './draw';
import { toolKey } from './layout';
import type { Toolbar } from './toolbar';

/** The marking tools that the bar offers in one click from any arrangement, with their keys. */
const BAR_TOOLS = [
  ['pointer', 'P'],
  ['laser', 'L'],
  ['pen', 'D'],
  ['highlighter', 'H'],
  ['mark', 'M'],
] as const;

/** The tool group of the bar. It mirrors the tool row under the slide, so either shows the tool in hand. */
export function createBarTools(ctx: Ctx, bar: Toolbar): HTMLElement {
  const { env, t } = ctx;
  const buttons = BAR_TOOLS.map(([tool, key]) => {
    const b = barButton(ctx, {
      icon: tool,
      label: t(toolKey(tool)),
      keys: key,
      run: () => bar.setTool(tool),
      cls: 'pnx-bar-tool',
    });
    b.setAttribute('data-tool', tool);
    return b;
  });
  const paint = (tool: Tool): void =>
    buttons.forEach((b) => {
      const on = b.getAttribute('data-tool') === tool;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  bar.onTool(paint);
  paint('pointer');
  return h(
    env.doc,
    'div',
    { class: 'pnx-bar-group pnx-bar-tools', role: 'group', 'aria-label': t('tools.label') },
    ...buttons,
  );
}
