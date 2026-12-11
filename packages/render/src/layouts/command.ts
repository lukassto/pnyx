// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';

/**
 * A shell command in an inset panel: one line per line of the value, each with a `$` prompt, and
 * a line that starts with a space as the continuation of the line before it. The text is escaped
 * and never read as markup. The prompt cannot be selected, so a copy takes the command only.
 */
export function commandPanel(value: string | undefined): Html {
  if (value === undefined) return NONE;
  const lines = value.replace(/\n$/, '').split('\n');
  return html`<pre class="pnx-cmd"><code>${join(
    lines.map((line) =>
      /^\s/.test(line)
        ? html`<span class="pnx-cmd-line" data-cont>${text(line.trimStart())}</span>`
        : html`<span class="pnx-cmd-line"
            ><span class="pnx-cmd-prompt" aria-hidden="true">$</span>${text(line)}</span
          >`,
    ),
  )}</code></pre>`;
}

/**
 * The panel's CSS, shared by every layout that shows a command. Wrapped lines hang under the first
 * character after the prompt, so a long line never leaves the panel. Layouts set the size.
 */
export const COMMAND_CSS = `
.pnx-cmd{margin:0;padding:18px 24px;border-radius:calc(var(--pnx-radius-card)*.6);background:var(--pnx-code-bg,var(--pnx-bg));border:var(--pnx-bd);font:22px/1.45 var(--pnx-font-mono);color:var(--pnx-code-plain,var(--pnx-ink));white-space:pre-wrap;overflow-wrap:break-word;text-align:left}
.pnx-cmd code{font:inherit;padding:0;background:none}
.pnx-cmd-line{display:block;padding-left:1.3em;text-indent:-1.3em}
.pnx-cmd-line[data-cont]{padding-left:2.6em;text-indent:0}
.pnx-cmd-prompt{display:inline-block;width:1.3em;text-indent:0;color:var(--pnx-accent);user-select:none}`;
