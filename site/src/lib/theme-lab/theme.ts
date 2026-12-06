import { validateTheme } from '@pnyx/core';
import type { Theme } from '@pnyx/core';
import { BUILTIN_THEMES } from '@pnyx/render';
import { deriveColors } from './derive.ts';
import { fontId, findPairing } from './pairings.ts';
import { EDIT_KEYS, isModified } from './state.ts';
import type { EditorState, EditKey } from './state.ts';

const baseTheme = (id: EditorState['base']): Theme => BUILTIN_THEMES[id];

/** The theme the editor describes: the built-in base with the edits on top, as a plain theme value. */
export function buildTheme(s: EditorState): Theme {
  const base = baseTheme(s.base);
  const pairing = findPairing(s.pairing);
  const fonts = pairing ? { body: pairing.body, heading: pairing.heading, mono: pairing.mono } : base.fonts;
  const families = [...new Set(Object.values(fonts).flatMap((r) => [r.family]))];
  const radius = s.radius === null ? base.radius : { ...base.radius, card: `${s.radius}px`, image: `${Math.round(s.radius * 0.7)}px` };
  const modified = isModified(s);
  return {
    ...base,
    name: modified ? `${base.name}-custom` : base.name,
    label: modified ? `${base.label ?? base.name} custom` : base.label,
    aspect: s.aspect,
    colors: deriveColors(base.colors, s.colors),
    fonts,
    radius,
    fontFiles: pairing
      ? families.map((family) => ({ family, src: `fonts/${fontId(family)}.woff2`, subsets: ['latin' as const, 'cyrillic' as const] }))
      : base.fontFiles,
  };
}

export interface FieldError {
  field: EditKey;
  message: string;
}

/** Checks one colour value with the schema of the core, the same rule `pnyx theme apply` uses. */
export function colorError(s: EditorState, key: EditKey, value: string): string | undefined {
  const candidate = buildTheme({ ...s, colors: { ...s.colors, [key]: value } });
  const checked = validateTheme(candidate);
  if (checked.ok) return undefined;
  return checked.error.find((issue) => issue.path.includes(key))?.message ?? checked.error[0]?.message;
}

/** Errors of the six colour fields. Empty when the whole theme validates. */
export function fieldErrors(s: EditorState): FieldError[] {
  const theme = buildTheme(s);
  return EDIT_KEYS.flatMap((field) => {
    const message = colorError(s, field, theme.colors[field]);
    return message === undefined ? [] : [{ field, message }];
  });
}

export const isValid = (s: EditorState): boolean => validateTheme(buildTheme(s)).ok;
