// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '@pnyx/app';
import type { McpPort } from '@pnyx/app';

/** Loads a package by name from this package. The name is a variable, so the graph has no import of `@pnyx/mcp`. */
type Importer = (name: string) => Promise<unknown>;
const importByName: Importer = (name) => import(name) as Promise<unknown>;

/** `@pnyx/mcp` exports `startServer()`, which serves MCP over stdio until the input closes. */
export function createMcpLoader(importer: Importer = importByName): McpPort {
  return {
    async start() {
      const mod = await importer('@pnyx/mcp').then(
        (loaded) => loaded as { startServer?: () => Promise<void> },
        () => undefined,
      );
      if (mod?.startServer === undefined) return failWith('E_CLI_DEP_MCP');
      await mod.startServer();
      return ok(undefined);
    },
  };
}
