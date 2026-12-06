// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { configJsonSchema } from '../config/schema';

const E = CLI_DEFAULTS.exit;
export const EXIT_ROWS: string[][] = [
  [String(E.ok), 'Success. Warnings may be printed.'],
  [
    String(E.failure),
    'A runtime failure, such as an unreadable file, an unreachable registry or a failed export. Also every code that has no class of its own.',
  ],
  [
    String(E.usage),
    'Wrong command line, value or config: an unknown command or option, a bad number or range, a folder or name that does not exist.',
  ],
  [
    String(E.invalid),
    'The deck, a template or a data file is invalid, or the lint gate stopped the build.',
  ],
  [
    String(E.environment),
    'An optional tool is missing: Playwright, a browser, pdf-lib, `@pnyx/lint` or `@pnyx/mcp`.',
  ],
  [String(E.security), 'A path left the project folder, directly or through a link.'],
];

export function configRows(): string[][] {
  const props = (
    configJsonSchema() as {
      properties: Record<
        string,
        {
          description?: string;
          type?: string;
          properties?: Record<string, { description?: string; type?: string }>;
        }
      >;
    }
  ).properties;
  return Object.entries(props).flatMap(([key, def]) =>
    def.properties === undefined
      ? [[`\`${key}\``, def.type ?? '', def.description ?? '']]
      : Object.entries(def.properties).map(([sub, d]) => [
          `\`${key}.${sub}\``,
          d.type ?? '',
          d.description ?? '',
        ]),
  );
}
