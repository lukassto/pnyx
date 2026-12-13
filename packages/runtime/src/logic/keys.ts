// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export type ToolName = 'pointer' | 'laser' | 'pen' | 'highlighter' | 'eraser' | 'mark';

export type Page = 'deck' | 'notes';

export type KeyAction =
  /** `via` names the key when Enter or Backspace is also part of typing a slide number. */
  | { t: 'nav'; to: 'next' | 'prev' | 'first' | 'last'; via?: 'enter' | 'backspace' | 'page' }
  /** Scroll the notes by a page. */
  | { t: 'notesScroll'; dir: 1 | -1 }
  | { t: 'digit'; d: number }
  | { t: 'blackout'; mode: 'black' | 'white' }
  | { t: 'fullscreen' }
  | { t: 'overview' }
  | { t: 'help' }
  | { t: 'escape' }
  | { t: 'speaker' }
  | { t: 'tool'; tool: ToolName }
  | { t: 'undo' }
  | { t: 'redo' }
  | { t: 'clear' }
  /** Delete the selected mark (Backspace does it too, through its own check). */
  | { t: 'unmark' }
  | { t: 'color'; index: number }
  | { t: 'font'; dir: 1 | -1 }
  | { t: 'timer'; op: 'toggle' | 'reset' }
  | { t: 'view' }
  | { t: 'pins' }
  | { t: 'edit' }
  /** Open or close the demo of the slide on show. */
  | { t: 'demo' }
  /** Play or pause the video of the slide on show. */
  | { t: 'media' }
  /** Pause or resume the motion of the slides. */
  | { t: 'motion' }
  | { t: 'tab'; index: number }
  /** The command palette, Ctrl or Cmd+K. */
  | { t: 'palette' }
  /** The settings of the speaker page: comma, or Ctrl or Cmd+comma. */
  | { t: 'settings' }
  /** Cycle the themes of the speaker page, Shift+D. */
  | { t: 'theme' }
  /** Flip between the Notes first and Mark modes. */
  | { t: 'mode' }
  /** Remove every mark of the slide on show, with undo. */
  | { t: 'clearMarks' }
  /** The Layout modal: presets, my layouts, panels and view. */
  | { t: 'layouts' }
  /** The arrangement of the speaker page: next preset, swap sides, preview width, next slide on or off. */
  | { t: 'layout'; op: 'cycle' | 'swap' | 'narrower' | 'wider' | 'nextPreview' };

export interface KeyInfo {
  readonly key: string;
  readonly shiftKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  /** Physical key, used for Alt+digit because Option changes `key` on macOS. */
  readonly code?: string;
}

const NAV: Record<string, 'next' | 'prev' | 'first' | 'last'> = {
  ArrowRight: 'next',
  ArrowDown: 'next',
  PageDown: 'next',
  Enter: 'next',
  ArrowLeft: 'prev',
  ArrowUp: 'prev',
  PageUp: 'prev',
  Backspace: 'prev',
  Home: 'first',
  End: 'last',
};

const TOOLS = {
  p: 'pointer',
  l: 'laser',
  d: 'pen',
  h: 'highlighter',
  e: 'eraser',
  m: 'mark',
} as const;

const isDigit = (k: string): boolean => /^[0-9]$/.test(k);

function navAction(k: string): KeyAction | null {
  const to = NAV[k];
  if (to === undefined) return null;
  if (k === 'Enter') return { t: 'nav', to, via: 'enter' };
  if (k === 'Backspace') return { t: 'nav', to, via: 'backspace' };
  // A clicker sends these, and the speaker page may use them to scroll long notes first.
  if (k === 'PageDown' || k === 'PageUp') return { t: 'nav', to, via: 'page' };
  return { t: 'nav', to };
}

/** Keys with one meaning on both pages, by lower-cased key. */
const SHARED: Readonly<Record<string, KeyAction>> = {
  escape: { t: 'escape' },
  '?': { t: 'help' },
  f1: { t: 'help' },
  f5: { t: 'fullscreen' },
  f: { t: 'fullscreen' },
  '.': { t: 'blackout', mode: 'black' },
  b: { t: 'blackout', mode: 'black' },
  ',': { t: 'blackout', mode: 'white' },
  w: { t: 'blackout', mode: 'white' },
  g: { t: 'overview' },
  o: { t: 'overview' },
  v: { t: 'view' },
  u: { t: 'demo' },
  k: { t: 'media' },
  pause: { t: 'motion' },
};

/** Keys of the speaker page that do not depend on Shift, by lower-cased key. */
const NOTES: Readonly<Record<string, KeyAction>> = {
  delete: { t: 'unmark' },
  y: { t: 'redo' },
  x: { t: 'pins' },
  c: { t: 'clear' },
  t: { t: 'timer', op: 'toggle' },
  r: { t: 'timer', op: 'reset' },
  a: { t: 'layout', op: 'cycle' },
  s: { t: 'mode' },
  n: { t: 'layout', op: 'nextPreview' },
  // The angle brackets are the same keys on layouts where a bracket needs AltGr, which Alt rules out.
  '[': { t: 'layout', op: 'narrower' },
  '<': { t: 'layout', op: 'narrower' },
  ']': { t: 'layout', op: 'wider' },
  '>': { t: 'layout', op: 'wider' },
  '+': { t: 'font', dir: 1 },
  '=': { t: 'font', dir: 1 },
  '-': { t: 'font', dir: -1 },
  _: { t: 'font', dir: -1 },
};

const lookup = (table: Readonly<Record<string, KeyAction>>, key: string): KeyAction | null =>
  Object.hasOwn(table, key) ? (table[key] ?? null) : null;

/** Keys of the speaker page that need Shift, by lower-cased key. L alone is the laser; with Shift it opens the layouts. */
const SHIFTED: Readonly<Record<string, KeyAction>> = {
  e: { t: 'edit' },
  a: { t: 'layout', op: 'swap' },
  t: { t: 'timer', op: 'reset' },
  delete: { t: 'clearMarks' },
  l: { t: 'layouts' },
  d: { t: 'theme' },
};

function notesAction(k: string, low: string, shift: boolean): KeyAction | null {
  if (shift && Object.hasOwn(SHIFTED, low)) return SHIFTED[low] ?? null;
  if (low === 'z') return shift ? { t: 'redo' } : { t: 'undo' };
  const tool = (TOOLS as Record<string, ToolName | undefined>)[low];
  if (tool !== undefined) return { t: 'tool', tool };
  if (/^[1-4]$/.test(k)) return { t: 'color', index: Number(k) - 1 };
  if (isDigit(k)) return { t: 'digit', d: Number(k) };
  return lookup(NOTES, low);
}

function deckAction(k: string, low: string): KeyAction | null {
  if (isDigit(k)) return { t: 'digit', d: Number(k) };
  return low === 's' ? { t: 'speaker' } : null;
}

function modAction(e: KeyInfo): KeyAction | null {
  if (e.altKey === true) return null;
  const low = e.key.toLowerCase();
  if (low === 'k') return { t: 'palette' };
  if (low === ',') return { t: 'settings' };
  if (low === 'z') return e.shiftKey === true ? { t: 'redo' } : { t: 'undo' };
  return null;
}

function altAction(e: KeyInfo): KeyAction | null {
  const tab = /^Digit([1-3])$/.exec(e.code ?? '');
  return tab ? { t: 'tab', index: Number(tab[1]) - 1 } : null;
}

type PageKeys = (k: string, low: string, shift: boolean) => KeyAction | null;

function mapWith(e: KeyInfo, own: PageKeys): KeyAction | null {
  const k = e.key;
  const shift = e.shiftKey === true;
  if (k === ' ') return { t: 'nav', to: shift ? 'prev' : 'next' };
  const low = k.toLowerCase();
  // Shift+P pauses the motion on both pages; P alone is the pointer of the speaker page.
  if (low === 'p' && shift) return { t: 'motion' };
  return navAction(k) ?? lookup(SHARED, low) ?? own(k, low, shift);
}

/** The key map of the audience page alone, so the deck bundle carries no speaker shortcuts. */
export const mapDeckKey = (e: KeyInfo): KeyAction | null =>
  e.ctrlKey === true || e.metaKey === true || e.altKey === true ? null : mapWith(e, deckAction);

/**
 * Key map shared by both pages. Clickers send PageUp, PageDown, arrows or Space, many also
 * send `.` or `b` for black screen, `F5` to start the show and `Escape` to end it.
 * Returns null for keys that have no meaning, so the browser keeps its default.
 */
export function mapKey(e: KeyInfo, page: Page): KeyAction | null {
  if (page === 'deck') return mapDeckKey(e);
  // The palette and undo are the Ctrl or Cmd shortcuts, as in editors; every other one stays the browser's.
  if (e.ctrlKey === true || e.metaKey === true) return modAction(e);
  if (e.altKey === true) return altAction(e);
  if (e.shiftKey === true && (e.key === 'PageDown' || e.key === 'PageUp'))
    return { t: 'notesScroll', dir: e.key === 'PageDown' ? 1 : -1 };
  // The speaker page opens its settings on comma; W stays the white screen there.
  if (e.key === ',') return { t: 'settings' };
  return mapWith(e, notesAction);
}

const VIDEO_KEYS: readonly string[] = [' ', 'ArrowLeft', 'ArrowRight'];

export interface KeyGuard {
  readonly key: string;
  readonly isComposing?: boolean;
  readonly keyCode?: number;
}

/**
 * Shortcuts stand down while the user types (inputs, editable content), while an IME composes
 * (keyCode 229), and for Enter and Space when a button or link has focus, since those keys
 * activate it. Arrow keys still navigate with a focused button. A focused video keeps Space and
 * the left and right arrows for itself.
 */
export function shouldIgnoreKey(e: KeyGuard, tag: string, editable: boolean): boolean {
  if (e.isComposing === true || e.keyCode === 229) return true;
  if (editable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  // A focused video uses these keys to play and to seek, so they must not also move the deck.
  if (tag === 'VIDEO' && VIDEO_KEYS.includes(e.key)) return true;
  return (tag === 'BUTTON' || tag === 'A') && (e.key === 'Enter' || e.key === ' ');
}
