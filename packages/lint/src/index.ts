// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/lint`. Measures a rendered deck in Chromium and judges it in Node.
export { createBrowserLint } from './adapter/lint';
export type { BrowserLint, BrowserLintDeps } from './adapter/lint';
export type { LintOptions, ScreenshotOptions, Screenshots, Shot } from './adapter/types';
export { createNodeFs } from './adapter/node-fs';
export { createPlaywrightPort } from './adapter/playwright';
export type { PlaywrightOptions } from './adapter/playwright';
export { BrowserUnavailableError } from './adapter/ports';
export type { BrowserPort, FsPort, OpenOptions, PageSession } from './adapter/ports';
export { composeSheet } from './png/sheet';
export type { SheetLayout } from './png/sheet';
export { THRESHOLDS } from './config/thresholds';
export { RULES } from './rules/index';
export { runRules } from './report/run';
export { renderRulesDoc } from './docs/rules-doc';
export type {
  Finding,
  LintFinding,
  LintReport,
  Measurements,
  Rule,
  SlideMeasure,
  Tag,
  TextBlock,
} from './types';
