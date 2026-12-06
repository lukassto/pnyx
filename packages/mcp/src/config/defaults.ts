// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_FILES, ENV_TEMP_DIR } from './generated';

/** The one place for every default value, file name and limit of the MCP server. */
export const MCP_DEFAULTS = {
  server: { name: 'pnyx', title: 'pnyx deck maker' },
  env: { root: 'PNYX_MCP_ROOT', maxTrust: 'PNYX_MCP_MAX_TRUST' },
  /**
   * Highest trust level an agent can reach through this server, even with `confirmTrust`. It is
   * `strict` until the person raises it out of band with the environment variable.
   */
  trustCeiling: 'strict',
  files: {
    deck: ENV_FILES.deck,
    outputDir: ENV_FILES.outputDir,
    shotsDir: ENV_FILES.shotsDir,
    templatesDir: ENV_FILES.templatesDir,
  },
  /** Folder for the images of one render call. It lives under the workspace root and is removed after. */
  tempDir: ENV_TEMP_DIR,
  /** Subfolders of a deck folder that hold source files. Output never goes into or below them. */
  sourceFolders: [
    ENV_FILES.assetsDir,
    ENV_FILES.templatesDir,
    ENV_FILES.themesDir,
    ENV_FILES.layoutsDir,
    ENV_FILES.iconsDir,
  ],
  /** Template that `deck_new` uses when none is named: a title and a closing slide, no sample text. */
  defaultTemplate: 'blank',
  /** Findings that the core checks and the browser lint both report. Listed once per slide. */
  sharedCodes: ['E_LINT_MISSING_NOTES', 'E_LINT_PLACEHOLDER_TEXT', 'E_RENDER_IMAGE_MISSING'],
  limits: {
    /** Characters of text in one tool result. Larger results are cut with a note. */
    maxResultChars: 60_000,
    /** Findings listed in one result. The count is always complete. */
    maxProblems: 100,
    /** The most slide images one `deck_render` call returns. */
    maxImages: 8,
    /** Bytes of one PNG and of all PNGs of one call that go into a result. */
    maxImageBytes: 2_500_000,
    maxImageBytesTotal: 8_000_000,
    maxIcons: 200,
    maxTemplates: 50,
  },
  /** The sections `deck_catalog` can return. */
  layoutSections: ['layouts', 'themes', 'icons', 'animations', 'limits', 'workflow'],
} as const;

export type TrustCeiling = 'strict' | 'extended' | 'custom';
