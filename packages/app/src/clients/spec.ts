// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from './types';

const PACKAGE = '@pnyx/cli';

/**
 * The server entry of every client config. With a version the package is pinned, which is the
 * recommended setup: npx then never runs code that was not reviewed.
 */
export function serverSpec(version?: string): ServerSpec {
  const pkg = version === undefined || version === '' ? PACKAGE : `${PACKAGE}@${version}`;
  return { name: 'pnyx', command: 'npx', args: ['-y', pkg, 'mcp'] };
}

/** The `{ command, args }` object most clients use, with env only when there is some. */
export function entry(spec: ServerSpec): {
  command: string;
  args: string[];
  env?: Record<string, string>;
} {
  return {
    command: spec.command,
    args: [...spec.args],
    ...(spec.env === undefined || Object.keys(spec.env).length === 0
      ? {}
      : { env: { ...spec.env } }),
  };
}
