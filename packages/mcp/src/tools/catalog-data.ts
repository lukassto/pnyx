// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { BUILTIN_THEMES, KNOWN_PRESETS, LUCIDE_PACK } from '@pnyx/render';
import { MCP_DEFAULTS } from '../config/defaults';
import { TEXT } from '../messages/text';

/** Themes with the facts an agent needs to choose one. */
export const themeList = (): { name: string; label: string; mode: string }[] =>
  Object.values(BUILTIN_THEMES)
    .map((t) => ({ name: t.name, label: t.label ?? t.name, mode: t.mode }))
    .sort((a, b) => a.name.localeCompare(b.name));

export const iconNames = (): string[] =>
  Object.keys(LUCIDE_PACK).sort().slice(0, MCP_DEFAULTS.limits.maxIcons);

export const animationNames = (): string[] => [...KNOWN_PRESETS].sort();

/** The content limits of the format, read from core so they cannot drift. */
export function limitsOf(): Record<string, unknown> {
  return {
    maxSlides: DEFAULTS.deck.maxSlides,
    maxOperationsPerCall: DEFAULTS.ops.maxOperations,
    maxNotesCharacters: DEFAULTS.slide.maxNotesLength,
    textCharacters: DEFAULTS.text,
    words: DEFAULTS.words,
    items: DEFAULTS.items,
    trustLevels: DEFAULTS.extend.trust,
    notesAdvice: 'Cue, not script: 150 to 300 words per slide at most.',
  };
}

export const workflowSteps = (): string[] => [...TEXT.workflow];
