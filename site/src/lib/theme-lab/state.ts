import { DEFAULTS } from '@pnyx/core';
import { findPairing } from './pairings.ts';

export type ThemeId = (typeof DEFAULTS.theme.builtIn)[number];
export type Aspect = (typeof DEFAULTS.theme.aspectRatios)[number];

/** The six colours a person edits. The other five are derived (see derive.ts). */
export const EDIT_KEYS = ['bg', 'surface', 'ink', 'muted', 'accent', 'accentAlt'] as const;
export type EditKey = (typeof EDIT_KEYS)[number];

export const LABELS: Readonly<Record<EditKey, string>> = {
  bg: 'Background',
  surface: 'Surface',
  ink: 'Text',
  muted: 'Muted text',
  accent: 'Accent',
  accentAlt: 'Accent 2',
};

export const RADIUS = { min: 0, max: 48 } as const;

/** What the editor changed on top of a built-in theme. Everything else is the theme's own value. */
export interface EditorState {
  base: ThemeId;
  colors: Partial<Record<EditKey, string>>;
  pairing: string | null;
  radius: number | null;
  aspect: Aspect;
}

export const DEFAULT_THEME: ThemeId = 'cyan-mint';

export const initialState = (base: ThemeId = DEFAULT_THEME): EditorState => ({
  base,
  colors: {},
  pairing: null,
  radius: null,
  aspect: '16:9',
});

export const isThemeId = (value: unknown): value is ThemeId =>
  typeof value === 'string' && (DEFAULTS.theme.builtIn as readonly string[]).includes(value);
export const isAspect = (value: unknown): value is Aspect =>
  typeof value === 'string' && (DEFAULTS.theme.aspectRatios as readonly string[]).includes(value);

export const isModified = (s: EditorState): boolean =>
  Object.keys(s.colors).length > 0 || s.pairing !== null || s.radius !== null;

export function withColor(s: EditorState, key: EditKey, value: string): EditorState {
  return { ...s, colors: { ...s.colors, [key]: value } };
}

export function withPairing(s: EditorState, id: string | null): EditorState {
  return { ...s, pairing: findPairing(id) ? id : null };
}

export const withRadius = (s: EditorState, radius: number | null): EditorState => ({ ...s, radius });
export const withAspect = (s: EditorState, aspect: Aspect): EditorState => ({ ...s, aspect });
/** Switching the theme drops edits: they describe a different starting point. */
export const withBase = (s: EditorState, base: ThemeId): EditorState => ({ ...initialState(base), aspect: s.aspect });
