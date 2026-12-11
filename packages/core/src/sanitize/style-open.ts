// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/**
 * The open part of an inline style: an author's own custom properties with a plain number or
 * length, and the motion path properties. These let an `html` slide or a layout give each element
 * its own delay (`--i: 3`) or its own path, which author CSS reads, while no value can carry a
 * function, a quote or a url.
 */

/** A custom property of the author. `--pnx-` belongs to pnyx and goes through its own rule. */
const AUTHOR_VAR = /^--(?!pnx-)[a-z][a-z0-9-]{0,24}$/;
/** A number with an optional unit: what a delay, an index or a size needs, nothing more. */
const NUMBER =
  /^-?(?:\d{1,6}(?:\.\d{1,4})?|\.\d{1,4})(?:px|%|ms|s|deg|turn|em|rem|ch|vw|vh|cqw|cqh|fr)?$/;
/** A colour as a hex value or an rgb() or hsl() of plain numbers, for a custom property. */
const COLOUR =
  /^(?:#[0-9a-f]{3,8}|(?:rgb|rgba|hsl|hsla)\(\s*[-\d.%\s,/]{1,60}(?:deg)?[-\d.%\s,/]{0,40}\))$/i;
/** Positioning without `fixed`, which would escape the slide and cover the chrome. */
const POSITION = /^(?:static|relative|absolute|sticky)$/;

/** Path data: commands, numbers, signs, dots, commas and spaces. */
const PATH = /^path\(\s*(['"])[MmLlHhVvCcSsQqTtAaZz0-9\s,.eE+-]{1,1000}\1\s*\)$/;
const ROTATE = /^(?:auto|reverse)?\s*(?:-?\d{1,4}(?:\.\d{1,3})?deg)?$/;

/** Motion properties and the shape of value each one takes. */
const MOTION: Readonly<Record<string, (value: string) => boolean>> = {
  'offset-path': (v) => v === 'none' || PATH.test(v),
  'offset-distance': (v) => NUMBER.test(v),
  'offset-rotate': (v) => v !== '' && ROTATE.test(v),
};

/** The verdict on one declaration of the open part, or undefined when it is not one of them. */
export function openDeclaration(
  prop: string,
  rawValue: string,
): { value: string } | { reason: string } | undefined {
  const value = rawValue.trim();
  if (AUTHOR_VAR.test(prop))
    return NUMBER.test(value) || COLOUR.test(value)
      ? { value }
      : { reason: 'a custom property takes a number, a length or a colour' };
  if (prop === 'position')
    return POSITION.test(value)
      ? { value }
      : { reason: 'position takes static, relative, absolute or sticky' };
  const check = MOTION[prop];
  if (check === undefined) return undefined;
  return check(value) ? { value } : { reason: 'the value is not a path, a length or an angle' };
}

/** The open part in words, for the generated sanitizer reference. */
export const OPEN_STYLE_RULES: readonly { readonly property: string; readonly accepts: string }[] =
  [
    {
      property: '--name (not --pnx-)',
      accepts: 'a number with an optional unit, a hex colour, or rgb() or hsl() of plain numbers',
    },
    { property: 'position', accepts: 'static, relative, absolute or sticky, never fixed' },
    { property: 'offset-path', accepts: "none or path('...') with path data only" },
    { property: 'offset-distance', accepts: 'a number with an optional unit' },
    { property: 'offset-rotate', accepts: 'auto, reverse and an angle in deg' },
  ];
