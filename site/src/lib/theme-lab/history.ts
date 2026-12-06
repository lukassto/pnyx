const LIMIT = 50;

/** Undo stack of editor states. Pure: every call returns a new history. */
export interface History<T> {
  past: readonly T[];
  present: T;
}

export const createHistory = <T>(present: T): History<T> => ({ past: [], present });

export function push<T>(h: History<T>, next: T): History<T> {
  if (JSON.stringify(next) === JSON.stringify(h.present)) return h;
  return { past: [...h.past, h.present].slice(-LIMIT), present: next };
}

export function undo<T>(h: History<T>): History<T> {
  const previous = h.past.at(-1);
  return previous === undefined ? h : { past: h.past.slice(0, -1), present: previous };
}

export const canUndo = <T>(h: History<T>): boolean => h.past.length > 0;
