// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// What counts as a literal colour in CSS text: a colour function with a number as its first
// argument, a named colour in a colour property, and a hex colour (stylesheets only, because a
// selector such as `#add` looks like one). `transparent`, `currentColor`, `inherit` and
// `var(...)` are not literals. Shared by the ESLint rule and by scripts/check-colours.mjs.

const NAMES =
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred
darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue
dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray
green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen
lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink
lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen
linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy
oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip
peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown
seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal
thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/);

/** Properties whose value can be a colour. A name in any other value (a font, a keyword) is not one. */
const COLOUR_PROPERTIES = String.raw`(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|text-decoration-color|caret-color|accent-color|filter|--[\w-]+)`;

const FUNCTION =
  /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[-+\d.]|(?<![\w-])color\(\s*(?!mix)[a-z-]+\s+[-+\d.]/i;
const NAMED = new RegExp(
  String.raw`(?:^|[;{\s])${COLOUR_PROPERTIES}\s*:[^;}]*(?<![\w-])(?:${NAMES.join('|')})(?![\w-])`,
  'i',
);
const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![0-9a-z-])/i;

/** Colour kinds that no string or stylesheet may contain, whatever it is: functions and named colours. */
export const COLOUR_KINDS = [
  ['colour function', FUNCTION],
  ['named colour', NAMED],
];

/** The literal colours of a stylesheet: the kinds above plus hex values inside declarations. */
export function stylesheetColours(css) {
  const text = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\([^)]*\)/gi, 'url()')
    .replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
  const found = [];
  const lineOf = (index) => text.slice(0, index).split('\n').length;
  // Declarations sit between braces and semicolons. Selectors and at-rule preludes are not scanned for hex.
  for (const match of text.matchAll(/[^{};]+:[^{};]+/g)) {
    const declaration = match[0];
    const line = lineOf(match.index + declaration.search(/\S/));
    if (HEX.test(declaration.split(':').slice(1).join(':')))
      found.push({ kind: 'hex colour', line, text: declaration.trim() });
    for (const [kind, re] of COLOUR_KINDS)
      if (re.test(declaration)) found.push({ kind, line, text: declaration.trim() });
  }
  return found;
}
