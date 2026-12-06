// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Rule } from '../types';
import { assetBlocked, assetMissing, imageDistortion, imageResolution } from './images';
import { cardHeight, gridSnap, titlePosition } from './align';
import { columnBalance, density, fill } from './balance';
import { contrast, tokenColours } from './colour';
import { overflow, overlap, safeArea } from './frame';
import { notesLength, notesMissing, notesPace } from './notes';
import { placeholderText } from './placeholder';
import { cspMissing, customCode, externalUrl, reservedName } from './safety';
import { heroStreak, motionReduced, noVisual, presenterText, repeatedLayout } from './sequence';
import { fontFamilies, fontSizes } from './fonts';
import { centredBody, cyrillic, emoji, minFont, orphan, titleWraps } from './type';

/** Every rule, in the order the reference lists them. */
export const RULES: readonly Rule[] = [
  overflow,
  safeArea,
  overlap,
  minFont,
  contrast,
  orphan,
  titleWraps,
  centredBody,
  emoji,
  cyrillic,
  fontFamilies,
  fontSizes,
  tokenColours,
  imageResolution,
  imageDistortion,
  assetMissing,
  assetBlocked,
  titlePosition,
  gridSnap,
  cardHeight,
  density,
  fill,
  columnBalance,
  repeatedLayout,
  heroStreak,
  noVisual,
  presenterText,
  notesMissing,
  placeholderText,
  notesLength,
  notesPace,
  motionReduced,
  reservedName,
  customCode,
  externalUrl,
  cspMissing,
];
