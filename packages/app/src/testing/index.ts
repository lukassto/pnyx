// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/app/testing`: in-memory ports and fakes for tests. Not for production code.
export { fakeAgents } from './agents';
export type { FakeAgentsOptions } from './agents';
export { VALID_DECK, makeDeps } from './deps';
export { fakeBrowser, fakePdf } from './fake-browser';
export { memoryLayoutFiles } from './layout-files';
export type { MemoryLayoutFilesInput } from './layout-files';
export { finding, report } from './lint-report';
export { memoryFs } from './memory-fs';
export { syntheticFormats } from './synthetic-formats';
export { fakeLauncher } from './window-launcher';
export type { FakeLauncherOptions } from './window-launcher';
