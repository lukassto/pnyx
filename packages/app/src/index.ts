// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point `@pnyx/app`: the services behind the CLI and the MCP server, over ports. Nothing here reads `process` or prints.
export { APP_DEFAULTS } from './config/defaults';
export { SKILL_DEFAULTS } from './config/connect-defaults';
export { planLines, serverFailText } from './connect/render';
export type { Status } from './connect/types';
export { failWith, makeProblem, problem } from './errors';
export type { Problem, Res } from './errors';
export { isEmptyDiff } from './export/deck-diff';
export { diffLines } from './export/diff-lines';
export { APP_CATALOG } from './messages/catalog';
export type { MessageEntry } from './messages/catalog';
export { conn } from './messages/connect';
export type { ConnectKey } from './messages/connect';
export { fill } from './messages/fill';
export type { Params } from './messages/fill';
export { dirname, extname, join, relativeToRoot } from './paths';
export type { PathApi } from './paths';
export type {
  AgentsPort,
  BrowserPort,
  BrowserProcess,
  ClockPort,
  DiagramDrawPort,
  EditHandlers,
  EditReply,
  FsPort,
  GitPort,
  HandoutLayout,
  LayoutFilesPort,
  LayoutHandlers,
  LayoutScope,
  LintPort,
  LogPort,
  MarkingPort,
  McpPort,
  NetworkPort,
  OpenerPort,
  PdfPort,
  RendererPort,
  RunResult,
  RunningServer,
  ServeDeps,
  ServeOptions,
  ServerPort,
  ServerSession,
  ServiceDeps,
  SystemPort,
  TerminalInfo,
  TerminalPort,
  WatchPort,
  WindowLauncherPort,
} from './ports';
export type { RegistryPort } from './ports-serve';
export type { TrustPort } from './ports-trust';
export { agentSessionOf, refuseInAgentSession } from './services/agent-session';
export { applyBatchService, applyOperationsService } from './services/apply';
export type {
  ApplyBatchInput,
  ApplyBatchOutput,
  ApplyOperationsInput,
  ApplyOperationsOutput,
} from './services/apply';
export { buildService } from './services/build';
export type { BuildInput, BuildOutput } from './services/build';
export { connectService } from './services/connect';
export type { ConnectOutput } from './services/connect';
export { initExtrasService } from './services/init-extras';
export type { BrowserRun, ExtraMode, ExtrasOutput, SkillRun } from './services/init-extras';
export { skillInstallService } from './services/skill-install';
export type { SkillInstallOutput } from './services/skill-install';
export { skillClients } from './clients/skill-dirs';
export type { SkillScope } from './clients/skill-dirs';
export { loadDeck } from './services/deck';
export type { LoadedDeck } from './services/deck';
export { devService } from './services/dev';
export type { BuildEvent, DevInput } from './services/dev';
export { diffService } from './services/diff-decks';
export type { DiffOutput, DiffRequest } from './services/diff-decks';
export { splitGitSpec } from './services/diff-source';
export { CHECKS, doctorService } from './services/doctor';
export { exportBundleService } from './services/export-bundle';
export type { BundleOutput, BundleRequest } from './services/export-bundle';
export { exportHandoutService } from './services/export-handout';
export type { HandoutOutput, HandoutRequest } from './services/export-handout';
export { exportPdfService } from './services/export-pdf';
export type { PdfInput, PdfOutput } from './services/export-pdf';
export { exportPptxService } from './services/export-pptx';
export type { PptxOutput, PptxRequest } from './services/export-pptx';
export { exportTextService } from './services/export-text';
export { iconsAdd, layoutList, scaffoldService } from './services/extensions';
export type { FileEntry } from './services/fs-util';
export { initService } from './services/init';
export type { InitInput, InitOutput } from './services/init';
export { lintService } from './services/lint';
export type { LintOutput } from './services/lint';
export { createAccept } from './services/accept';
export { createTrust, relaxForFreeMode } from './services/trust';
export { listRecipes, recipeOf, sceneCheckService } from './services/recipes';
export type { SceneReport } from './services/recipes';
export type { Recipe } from './services/recipes-data';
export { createMarking } from './services/marking';
export type { MarkingSettings } from './services/marking';
export { mcpConfigService } from './services/mcp-config';
export { migrateService } from './services/migrate';
export type { MigrateMode } from './services/migrate';
export { scanProject } from './services/scan';
export { BROWSER_CHOICES } from './present/browsers';
export { PRESENT_LAYOUTS } from './present/layouts';
export type { BrowserChoice } from './present/browsers';
export type { WindowRequest } from './present/plan';
export { presentService } from './services/present';
export type { PresentInput } from './services/present';
export { serveService } from './services/serve';
export type { ServeInfo } from './services/serve';
export { renderImagesService } from './services/render-images';
export type { RenderImagesInput, RenderImagesOutput } from './services/render-images';
export { shotsService } from './services/shots';
export type { ShotsInput, ShotsOutput } from './services/shots';
export { parseViewport, VIEWPORT_LIMITS } from './services/viewport';
export { layoutShow } from './services/layout-show';
export type { LayoutDetail } from './services/layout-show';
export type { Viewport } from './services/viewport';
export { STDOUT_PATH, captureStdout } from './services/stdout-capture';
export { templateApply, templateList, templateSave, templateShow } from './services/template';
export { listTemplates } from './services/template-store';
export { themeApply, themeList, themeNew, themeShow } from './services/theme';
export { themeImport } from './services/theme-import/index';
export type { ThemeImportInput, ThemeImportResult } from './services/theme-import/index';
export { updateService } from './services/update';
export { validateService } from './services/validate';
export type { SlideSummary, ValidateOutput } from './services/validate';
export { handoffPrompt } from './templates/agents-md';
