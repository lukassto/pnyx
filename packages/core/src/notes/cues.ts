// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/** The closed vocabulary of cues. A line that starts with another word stays plain text. */
export const CUE_KINDS = ['do', 'demo', 'ask', 'point', 'pause', 'time'] as const;
export type CueKind = (typeof CUE_KINDS)[number];

/** What a cue takes inside its brackets, after the word. */
const ARGUMENTS: Readonly<Record<CueKind, 'none' | 'optional-duration' | 'item' | 'duration'>> = {
  do: 'none',
  demo: 'none',
  ask: 'none',
  point: 'item',
  pause: 'optional-duration',
  time: 'duration',
};

/** Cues that mean nothing without a text after them. */
const NEEDS_TEXT: ReadonlySet<CueKind> = new Set(['do', 'demo', 'ask', 'point']);

/** Whole seconds or minutes: `90s`, `2m`, `1m30s`. */
const DURATION = /^(?=\d)(\d{1,3}m)?(\d{1,3}s)?$/;
const ITEM = /^[1-9]\d?$/;
/** A line that looks like a cue: a lowercase word in brackets, not a link or a reference. */
const CUE_LINE = /^\[([A-Za-z][A-Za-z-]{0,15})(?:[ \t]+([^\]\s]{1,12}))?\](?![([:])[ \t]*(.*)$/;

/** One piece of the notes, in reading order. Text keeps its original characters. */
export type NoteSegment =
  | { readonly kind: 'text'; readonly text: string }
  | {
      readonly kind: 'cue';
      readonly cue: CueKind;
      /** The item number of `point`, or the duration of `pause` and `time`. */
      readonly arg?: string;
      readonly text: string;
    };

/** A cue-like line that does not work, so it stays plain text. */
interface CueProblem {
  readonly line: number;
  readonly reason: 'unknown' | 'argument' | 'empty';
  readonly word: string;
}

export interface ParsedNotes {
  readonly segments: readonly NoteSegment[];
  readonly problems: readonly CueProblem[];
}

const isKind = (word: string): word is CueKind => (CUE_KINDS as readonly string[]).includes(word);

function argumentOk(cue: CueKind, arg: string | undefined): boolean {
  const need = ARGUMENTS[cue];
  if (need === 'none') return arg === undefined;
  if (need === 'item') return arg !== undefined && ITEM.test(arg);
  if (need === 'duration') return arg !== undefined && DURATION.test(arg);
  return arg === undefined || DURATION.test(arg);
}

/**
 * Splits notes into text and cues. A cue is one line that starts with `[word]` or `[word arg]`,
 * so it sits after the sentence before it. The text segments joined by their line breaks give
 * the notes back, which keeps `deck.md` round trips exact.
 */
export function parseNotes(notes: string): ParsedNotes {
  const segments: NoteSegment[] = [];
  const problems: CueProblem[] = [];
  let pending: string[] = [];
  const flush = (): void => {
    if (pending.length > 0) segments.push({ kind: 'text', text: pending.join('\n') });
    pending = [];
  };
  notes.split('\n').forEach((line, index) => {
    const hit = CUE_LINE.exec(line);
    const word = hit?.[1] ?? '';
    const arg = hit?.[2];
    const text = (hit?.[3] ?? '').trim();
    if (hit === null) pending.push(line);
    else if (!isKind(word)) {
      problems.push({ line: index + 1, reason: 'unknown', word });
      pending.push(line);
    } else if (!argumentOk(word, arg)) {
      problems.push({ line: index + 1, reason: 'argument', word });
      pending.push(line);
    } else {
      if (NEEDS_TEXT.has(word) && text === '')
        problems.push({ line: index + 1, reason: 'empty', word });
      flush();
      segments.push({ kind: 'cue', cue: word, ...(arg === undefined ? {} : { arg }), text });
    }
  });
  flush();
  return { segments, problems };
}

/** Words the speaker says: the text of the notes without the cue lines. */
export function spokenWordCount(notes: string): number {
  return parseNotes(notes)
    .segments.filter((s) => s.kind === 'text')
    .map((s) => s.text.split(/\s+/).filter(Boolean).length)
    .reduce((a, b) => a + b, 0);
}

/** The most cues one slide should carry, so the cues stay a glance and not a second script. */
export const MAX_CUES = DEFAULTS.slide.maxNoteCues;
