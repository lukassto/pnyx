// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CONNECT_DEFAULTS } from './connect-defaults';
import {
  ENV_BROWSER,
  ENV_CLIENT_TIMEOUT_SEC,
  ENV_DEV_FILES,
  ENV_DEV_PATHS,
  ENV_FILES,
  ENV_GIT_TIMEOUT_MS,
  ENV_HOSTS,
  ENV_MCP_CONFIG_FILES,
  ENV_NAMES,
  ENV_PAGES,
  ENV_PATHS,
  ENV_PRESENT,
  ENV_SERVER,
  ENV_UPDATE,
  ENV_USER_DIRS,
  LOOK_HANDOUT,
  LOOK_SHEET,
  LOOK_TOAST,
} from './generated';

const H = ENV_HOSTS;
/** The folder of the sync paths. The dev server answers below it as well. */
const DIR = ENV_PATHS.capabilities.slice(0, ENV_PATHS.capabilities.lastIndexOf('/'));
const F = ENV_FILES;

/** The one place for every default value, file name and limit of the service layer. */
export const APP_DEFAULTS = {
  bin: 'pnyx',
  files: {
    deck: F.deck,
    config: ENV_NAMES.config,
    theme: ENV_NAMES.theme,
    layoutDef: ENV_NAMES.layoutDef,
    agents: ENV_NAMES.agents,
    gitignore: ENV_NAMES.gitignore,
    templateManifest: ENV_NAMES.templateManifest,
    assetsDir: F.assetsDir,
    outputDir: F.outputDir,
    templatesDir: F.templatesDir,
    layoutsDir: F.layoutsDir,
    componentsDir: ENV_NAMES.componentsDir,
    iconsDir: F.iconsDir,
    shotsDir: F.shotsDir,
    page: ENV_PAGES.deck,
    notesPage: ENV_PAGES.notes,
    contactSheet: ENV_NAMES.contactSheet,
    script: ENV_NAMES.script,
    pdf: ENV_NAMES.pdf,
    handout: ENV_NAMES.handout,
    pptx: ENV_NAMES.pptx,
    bundle: ENV_NAMES.bundle,
    diffImage: ENV_NAMES.diffImage,
    customCss: ENV_NAMES.customCss,
    marksSuffix: ENV_NAMES.marksSuffix,
    presenterLayoutsDir: ENV_NAMES.presenterLayoutsDir,
    session: `${F.stateDir}/${ENV_NAMES.session}`,
    customScript: ENV_NAMES.customScript,
    scriptsDir: ENV_NAMES.scriptsDir,
    themesDir: F.themesDir,
    /** The diagram pictures that are cached, below the state folder. */
    diagramCache: `${F.stateDir}/${ENV_NAMES.diagramCache}`,
  },
  /** The presenter page may add a slide of this type after the current one. */
  edit: { newSlideType: 'section' },
  /**
   * Environment variables that agent clients set in the shell they start. A second line of
   * defence, not a boundary: a process can unset them. Documented in docs/agents/safety.md.
   */
  agent: {
    markers: [
      { client: 'Claude Code', names: ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT'] },
      { client: 'Codex CLI', names: ['CODEX_SANDBOX', 'CODEX_SANDBOX_NETWORK_DISABLED'] },
      { client: 'Gemini CLI', names: ['GEMINI_CLI'] },
      { client: 'Cursor', names: ['CURSOR_AGENT'] },
      { client: 'OpenCode', names: ['OPENCODE'] },
      { client: 'Goose', names: ['GOOSE_TERMINAL'] },
      { client: 'any agent', names: ['AGENT', 'PNYX_AGENT_SESSION'] },
    ],
    /** The user sets this on purpose to run a guarded command from such a shell. */
    allowEnv: 'PNYX_ALLOW_IN_AGENT_SESSION',
  },
  update: {
    registry: ENV_UPDATE.registry,
    package: '@pnyx/cli',
    changelog: ENV_UPDATE.changelog,
    releases: ENV_UPDATE.releases,
    timeoutMs: ENV_UPDATE.timeoutMs,
    maxBytes: 4_000_000,
    /** Words in a changelog line that mark it as security relevant. */
    securityWords: ['security', 'vulnerab', 'CVE-', 'advisory'],
  },
  /** Where an installed pnyx skill may be found inside a project. */
  skillDirs: ENV_NAMES.skillDirs,
  /** MCP client config files the doctor reads, client id and project path. */
  mcpConfigFiles: ENV_MCP_CONFIG_FILES,
  /** Folders and files that count as a pnyx project when the doctor and migrate look around. */
  scan: { maxFiles: 400, maxDepth: 4, skip: [F.depsDir, F.gitDir, F.outputDir, F.stateDir] },
  /** Permission bits of files with a token. */
  sessionMode: 0o600,
  /** Folder names for per-user data: below the XDG folders, %APPDATA% and %LOCALAPPDATA%. */
  userDirs: ENV_USER_DIRS,
  /** Deck checks that count as errors for `build` unless the lint gate is skipped. */
  gatedCodes: ['E_LINT_PLACEHOLDER_TEXT'],
  /** Lint findings about fit and density that free mode reports as warnings instead of errors. */
  freeModeWarnings: [
    'E_LINT_OVERFLOW',
    'E_LINT_OUTSIDE_SAFE_AREA',
    'E_LINT_TEXT_OVERLAP',
    'E_LINT_TOO_DENSE',
    'E_LINT_TITLE_WRAPS',
    'E_LINT_LOW_FILL',
    'E_LINT_COLUMN_IMBALANCE',
  ],
  /** Seconds that an MCP client waits for the server to answer a call. */
  clientTimeoutSec: ENV_CLIENT_TIMEOUT_SEC,
  connect: CONNECT_DEFAULTS,
  /** `pnyx present`: the known browsers, their install paths, the window size and the timings. */
  present: ENV_PRESENT,
  server: {
    host: H.loopback,
    /** The name that reaches the same loopback server. */
    hostName: H.name,
    /** The IPv6 loopback name, without brackets. */
    hostV6: H.loopbackV6,
    /** Base that lets `new URL` parse the path of a request, which has no origin of its own. */
    parseBase: ENV_SERVER.parseBase,
    lanHost: H.any,
    port: ENV_SERVER.port,
    tokenBytes: 24,
    maxBodyBytes: 65_536,
    maxHeaderBytes: 16_384,
    heartbeatMs: ENV_SERVER.heartbeatMs,
    toastMs: ENV_SERVER.toastMs,
    /** Colours of the toast that the dev pages show after a rebuild. */
    toast: LOOK_TOAST,
    /** The speaker page sets this attribute on <html> while a field has unsaved text. */
    dirtyAttribute: 'data-pnx-dirty',
    paths: {
      events: ENV_PATHS.events,
      command: ENV_PATHS.command,
      capabilities: ENV_PATHS.capabilities,
      edit: `${DIR}/${ENV_DEV_PATHS.edit}`,
      editScript: `${DIR}/${ENV_DEV_FILES.editScript}`,
      marks: `${DIR}/${ENV_DEV_PATHS.marks}`,
      reload: `${DIR}/${ENV_DEV_PATHS.reload}`,
      live: `${DIR}/${ENV_DEV_FILES.live}`,
      sync: `${DIR}/${ENV_DEV_PATHS.sync}`,
      clicker: `${DIR}/${ENV_DEV_PATHS.clicker}`,
      clickerData: `${DIR}/${ENV_DEV_PATHS.clickerData}`,
      layouts: `${DIR}/${ENV_DEV_PATHS.layouts}`,
    },
    loopback: [H.loopback, H.loopbackV6, H.loopbackMapped],
    allowedHostNames: [H.name, H.loopback, `[${H.loopbackV6}]`],
  },
  limits: { maxReadBytes: 25_000_000, maxSlideShots: 60, maxPreviewsPerCall: 2 },
  // `hide=ui` keeps the runtime control pill out of screenshots and PDFs.
  browser: { ...ENV_BROWSER, captureQuery: 'static&hide=ui' },
  /** Handout PDF: sizes in PDF points (1/72 inch), colours as 0 to 1 grey values. */
  handout: {
    layouts: ['slides-notes', 'notes-only', 'grid'],
    defaultLayout: 'slides-notes',
    perPage: [2, 3, 4, 6],
    defaultPerPage: { 'slides-notes': 3, grid: 6, 'notes-only': 0 },
    papers: { a4: { w: 595.28, h: 841.89 }, letter: { w: 612, h: 792 } },
    defaultPaper: 'a4',
    margin: 40,
    headerHeight: 28,
    footerHeight: 24,
    gap: 16,
    thumbRatio: 0.46,
    notesPt: { max: 11, min: 7 },
    lineGap: 1.3,
    ruleLines: 6,
    titlePt: 11,
    footerPt: 9,
    jpegQuality: 85,
    ink: LOOK_HANDOUT.ink,
    muted: LOOK_HANDOUT.muted,
    frame: LOOK_HANDOUT.frame,
  },
  /** Metadata written into PDF files. */
  pdf: { producer: 'pnyx' },
  /** Image based PowerPoint: one image per slide, sizes in English metric units (EMU). */
  pptx: {
    jpegQuality: 90,
    slideWidthEmu: 12_192_000,
    notesWidthEmu: 6_858_000,
    notesHeightEmu: 9_144_000,
  },
  /** Phone clicker pace display and `diff` limits. */
  diff: {
    valueChars: 70,
    gitTimeoutMs: ENV_GIT_TIMEOUT_MS,
    maxGitBytes: 5_000_000,
    stripGap: 16,
    thumb: 640,
    label: 28,
  },
  /** Colours of the contact sheet and the diff strip pages that headless Chromium shoots. */
  sheet: LOOK_SHEET,
  qr: { dark: '█', light: ' ', half: ['▀', '▄'] },
  name: /^[a-z][a-z0-9-]{0,47}$/,
  /** The classic terminal size, for a stream that is not a terminal. */
  terminalSize: { columns: 80, rows: 24 },
} as const;
