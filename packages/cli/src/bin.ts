#!/usr/bin/env node
// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
import { enableCompileCache } from 'node:module';

// The compile cache must be on before the rest of the program loads, or it caches nothing: that is
// why the composition root lives in `start.ts` and is imported only now. It saves about 15 ms of
// the 80 ms start. A cache that cannot be written (read-only folder) is ignored.
try {
  enableCompileCache();
} catch {
  // Start without it.
}
await import('./start');
