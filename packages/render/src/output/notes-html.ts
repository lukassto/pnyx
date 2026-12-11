// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { escapeHtml, parseNotes } from '@pnyx/core';
import type { NoteSegment } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { inline } from '../html/inline';
import { withDefaultIcons } from '../html/inline-icons';

const paragraphs = (text: string): string[] =>
  text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '')
    .map((paragraph) => `<p>${withDefaultIcons(inline(paragraph, { breaks: true }))}</p>`);

/**
 * A cue is a paragraph of its own. The kind is one of a closed set and the argument passed a strict
 * pattern in core, and both are escaped anyway. The label word comes from the speaker page, which
 * knows the language of its interface.
 */
function cue(segment: Extract<NoteSegment, { kind: 'cue' }>): string {
  const label = `<span class="pnx-cue-label">${escapeHtml(segment.arg ?? '')}</span>`;
  const body =
    segment.text === ''
      ? ''
      : `<span class="pnx-cue-text">${withDefaultIcons(inline(segment.text))}</span>`;
  return `<p class="pnx-cue pnx-cue-${segment.cue}">${label}${body}</p>`;
}

/**
 * Notes as safe paragraphs. Only the inline allowlist (strong, em, code, a, br) can appear in text,
 * and cue lines become marked paragraphs. Notes without cues give the same paragraphs as plain text.
 */
export function notesHtml(notes: string): string {
  return parseNotes(notes)
    .segments.flatMap((segment) =>
      segment.kind === 'text' ? paragraphs(segment.text) : [cue(segment)],
    )
    .slice(0, RENDER_DEFAULTS.notes.maxParagraphs)
    .join('');
}
