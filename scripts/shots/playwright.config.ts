// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Screenshot scripts for visual review. They assert nothing, so they are not part of `pnpm e2e`.
// Run: PNYX_SHOTS=/some/folder pnpm shots
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
});
