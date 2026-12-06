// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { VisualCode } from './codes';

/** Messages for charts, diagrams, inline icons, step highlighting and per-slide language. */
export const VISUAL_MESSAGES: Record<VisualCode, MessageEntry> = {
  E_SCHEMA_CHART_POINTS: {
    message: 'Series {series} has {count} values but the chart has {labels} labels.',
    fix: 'Give every series exactly one value per label.',
  },
  E_SCHEMA_CHART_VALUE: {
    message: 'The value "{value}" {reason}.',
    fix: 'Write a plain number such as 12 or 12.5. Quote nothing but numbers, and leave out thousands separators and units (use "unit").',
  },
  E_SCHEMA_CHART_SHAPE: {
    message: 'This chart is not valid: {reason}.',
    fix: 'Change the chart as the reason says, or choose another "kind".',
  },
  E_SCHEMA_CHART_HIGHLIGHT: {
    message: 'The highlight "{highlight}" matches nothing in the chart.',
    fix: 'Use {options}.',
  },
  E_SCHEMA_DIAGRAM_KIND: {
    message: 'The diagram starts with "{found}", which is not an allowed kind.',
    fix: 'Start the source with one of {allowed}.',
  },
  E_SCHEMA_DIAGRAM_FORBIDDEN: {
    message: 'The diagram source contains {what}.',
    fix: 'Remove it. The deck theme styles diagrams, and a source cannot set themes, styles, links or scripts.',
  },
  E_SCHEMA_DIAGRAM_TOO_BIG: {
    message: 'The diagram is too big: {detail}.',
    fix: 'Split it into two slides or leave out detail.',
  },
  E_SCHEMA_HIGHLIGHT_SPEC: {
    message: 'The highlight steps are not valid: {reason}.',
    fix: 'Write steps like "1-3|5|7-9": ranges with "-", several parts with ",", the next step after "|".',
  },
  E_SCHEMA_ICON_INVALID: {
    message: 'The icon "{icon}" is not written as :icon{name} or :icon{pack:name}.',
    fix: 'Use lower-case letters, digits and hyphens, for example :icon{lucide:rocket}.',
  },
  E_SCHEMA_LANG_INVALID: {
    message: 'The language tag "{lang}" is not valid.',
    fix: 'Use a BCP 47 tag such as "de", "en-GB" or "ru".',
  },
  E_RENDER_ICON_UNKNOWN: {
    message: 'The icon "{icon}" is not in the icon registry.{suggestion}',
    fix: 'Pick a name from the icon list, or add a pack under "icons/" in the project.',
  },
  E_RENDER_DIAGRAM_NO_RENDERER: {
    message:
      'This diagram slide has no picture, because no diagram renderer is available: {detail}',
    fix: 'Install Playwright and Mermaid (npm install --save-dev playwright mermaid), then build again. A built deck needs neither.',
  },
  E_RENDER_DIAGRAM_FAILED: {
    message: 'Mermaid could not draw the diagram: {detail}',
    fix: 'Fix the syntax of the source, and check it in the Mermaid live editor.',
  },
  E_RENDER_DIAGRAM_UNSAFE: {
    message: 'The diagram image has content that is not allowed: {detail}.',
    fix: 'Draw the diagram again with the pnyx diagram renderer. Do not paste SVG from another tool.',
  },
};
