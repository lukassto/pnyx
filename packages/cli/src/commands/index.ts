// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { diff } from './handlers/diff';
import { exportBundle, exportHandout, exportPptx } from './handlers/exports';
import { exportNotes, exportPdf, exportPng, exportScript, lint, render } from './handlers/output';
import {
  applyCmd,
  componentNewCmd,
  iconsAddCmd,
  layoutListCmd,
  layoutShowCmd,
  layoutNewCmd,
  schemaCmd,
} from './handlers/library';
import {
  completionCmd,
  doctorCmd,
  mcpCmd,
  mcpConfigCmd,
  migrateCmd,
  updateCmd,
} from './handlers/lifecycle';
import {
  templateApplyCmd,
  templateListCmd,
  templateSaveCmd,
  templateShowCmd,
} from './handlers/templates';
import {
  themeApplyCmd,
  themeImportCmd,
  themeListCmd,
  themeNewCmd,
  themeShowCmd,
} from './handlers/themes';
import { init } from './handlers/connect';
import { skillInstallCmd } from './handlers/skill';
import { newDeck } from './handlers/new';
import { recipesCmd, sceneCheckCmd } from './handlers/scene';
import { build, validate } from './handlers/project';
import { dev, present, serve } from './handlers/serving';
import type { Handler } from './types';

/** The handler of each command in the table. A drift test checks that no command is missing. */
export const HANDLERS: Readonly<Record<string, Handler>> = {
  new: newDeck,
  init,
  'skill install': skillInstallCmd,
  validate,
  build,
  dev,
  present,
  serve,
  lint,
  render,
  'export pdf': exportPdf,
  'export png': exportPng,
  'export handout': exportHandout,
  'export pptx': exportPptx,
  'export bundle': exportBundle,
  diff,
  'export notes': exportNotes,
  'export script': exportScript,
  'template list': templateListCmd,
  'template show': templateShowCmd,
  'template save': templateSaveCmd,
  'template apply': templateApplyCmd,
  'theme list': themeListCmd,
  'theme show': themeShowCmd,
  'theme apply': themeApplyCmd,
  'theme new': themeNewCmd,
  'theme import': themeImportCmd,
  'layout list': layoutListCmd,
  'layout show': layoutShowCmd,
  'layout new': layoutNewCmd,
  'component new': componentNewCmd,
  'icons add': iconsAddCmd,
  apply: applyCmd,
  schema: schemaCmd,
  doctor: doctorCmd,
  mcp: mcpCmd,
  'mcp config': mcpConfigCmd,
  update: updateCmd,
  migrate: migrateCmd,
  completion: completionCmd,
  recipes: recipesCmd,
  'scene check': sceneCheckCmd,
};
