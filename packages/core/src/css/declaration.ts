// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Checks one `property: value` pair of an author stylesheet. */

const PROPERTY = /^(?:--[\w-]{1,48}|-?[a-z][a-z0-9-]{0,48})$/;
const DENIED_PROPERTIES = new Set(['behavior', '-moz-binding', 'src', 'content-visibility']);
const DENIED_VALUE =
  /expression\s*\(|javascript:|vbscript:|@import|image-set\s*\(|image\s*\(|element\s*\(|src\s*\(|attr\s*\(|[\\<{}]/i;
const URL_CALL = /url\s*\(\s*([^)]*)\)/gi;
const LOCAL_URL =
  /^(?:#[\w-]{1,48}|(['"]?)data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}\1)$/;

/** The cleaned `property:value` text, or why the declaration was refused. */
export type Checked = { value: string } | { reason: string };

/** The reason a `url()` in the value is unsafe, or undefined. */
function urlProblem(property: string, value: string): string | undefined {
  for (const match of value.matchAll(URL_CALL)) {
    if (!LOCAL_URL.test((match[1] ?? '').trim())) return `external or unsafe url() in ${property}`;
  }
  // A `url(` without a closing bracket is still a url token to a browser: it runs to the end of
  // the stylesheet and is fetched. Everything that is left after the checked calls must be free of it.
  if (/url\s*\(/i.test(value.replace(URL_CALL, ''))) return `unterminated url() in ${property}`;
  return undefined;
}

/** The reason the property or value is refused, or undefined. */
function valueProblem(property: string, value: string): string | undefined {
  if (!PROPERTY.test(property) || DENIED_PROPERTIES.has(property))
    return `property "${property.slice(0, 40)}" is not allowed`;
  if (property === 'position' && /fixed/i.test(value))
    return 'position: fixed would leave the slide';
  if (DENIED_VALUE.test(value)) return `the value of ${property} is not allowed`;
  return urlProblem(property, value);
}

/** `frameName` returns the renamed keyframes for a name, or undefined when it is not one. */
export function checkDeclaration(
  part: string,
  frameName: (name: string) => string | undefined,
): Checked {
  const colon = part.indexOf(':');
  if (colon < 0) return { reason: `"${part.slice(0, 40)}" is not a declaration` };
  const property = part.slice(0, colon).trim().toLowerCase();
  const value = part.slice(colon + 1).trim();
  const reason = valueProblem(property, value);
  if (reason !== undefined) return { reason };
  const renamed =
    property === 'animation' || property === 'animation-name'
      ? value.replace(/[a-zA-Z_][\w-]*/g, (word) => frameName(word) ?? word)
      : value;
  return { value: `${property}:${renamed}` };
}
