// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { deckApply } from './apply';
import { deckBuild } from './build';
import { deckGet } from './get';
import { deckNew } from './new';
import { deckCatalog } from './catalog';
import { deckRender } from './render';
import { deckTemplates } from './templates';
import type { AnyTool } from './types';
import { deckValidate } from './validate';

/** All tools in the order the call sequence uses them. The order is part of the contract. */
export const TOOLS: readonly AnyTool[] = [
  deckTemplates,
  deckNew,
  deckCatalog,
  deckGet,
  deckApply,
  deckValidate,
  deckRender,
  deckBuild,
];

export type { AnyTool, ToolContext, Outcome } from './types';
