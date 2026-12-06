import { colorError } from './theme.ts';
import { findPairing } from './pairings.ts';
import { EDIT_KEYS, RADIUS, initialState, isAspect, isThemeId } from './state.ts';
import type { EditorState } from './state.ts';

const STORAGE_KEY = 'pnyx-theme-lab';

/** Turns stored JSON into a valid state. Anything unknown or invalid is dropped, never trusted. */
export function sanitize(raw: unknown): EditorState {
  // Stored text can be edited by hand or come from another build, so each field is accepted on its own and a bad one cannot reset the rest.
  if (typeof raw !== 'object' || raw === null) return initialState();
  const r = raw as Record<string, unknown>;
  let state = initialState(isThemeId(r.base) ? r.base : undefined);
  if (isAspect(r.aspect)) state = { ...state, aspect: r.aspect };
  if (typeof r.pairing === 'string' && findPairing(r.pairing)) state = { ...state, pairing: r.pairing };
  if (typeof r.radius === 'number' && r.radius >= RADIUS.min && r.radius <= RADIUS.max) state = { ...state, radius: Math.round(r.radius) };
  const colors = typeof r.colors === 'object' && r.colors !== null ? (r.colors as Record<string, unknown>) : {};
  for (const key of EDIT_KEYS) {
    const value = colors[key];
    if (typeof value === 'string' && colorError(state, key, value) === undefined) state = { ...state, colors: { ...state.colors, [key]: value } };
  }
  return state;
}

export function load(store: Pick<Storage, 'getItem'> | undefined): EditorState {
  try {
    const text = store?.getItem(STORAGE_KEY);
    return text ? sanitize(JSON.parse(text)) : initialState();
  } catch {
    return initialState();
  }
}

export function save(store: Pick<Storage, 'setItem'> | undefined, state: EditorState): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Storage can be blocked: the editor still works for this visit. */
  }
}
