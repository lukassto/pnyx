#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import process from 'node:process';
import { startServer } from './main';

startServer().catch((error: unknown) => {
  process.stderr.write(`pnyx-mcp: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
