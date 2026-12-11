# HTML sanitizer reference

This page is generated from the allowlists of the sanitizer in `packages/core/src/sanitize`. Do not edit it by hand. The sanitizer cleans the HTML of `html` slides, layout templates and SVG icon packs at `trust: extended`. Whatever is not listed here is removed, and the build reports it as `E_TRUST_HTML_TAG`, `E_TRUST_HTML_ATTR` or `E_TRUST_HTML_STYLE`. The [trust levels](../how-to/trust-levels.md#known-limits-of-html-slides) page explains what that means for a deck.

## Tags that are kept

HTML: `div`, `span`, `p`, `br`, `hr`, `h1`, `h2`, `h3`, `h4`, `h5`, `h6`, `ul`, `ol`, `li`, `strong`, `em`, `b`, `i`, `u`, `s`, `small`, `sub`, `sup`, `mark`, `code`, `pre`, `blockquote`, `figure`, `figcaption`, `img`, `a`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `dl`, `dt`, `dd`, `article`, `section`, `aside`.

SVG: `svg`, `g`, `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `defs`, `stop`, `linearGradient`, `radialGradient`, `clipPath`, `mask`, `text`, `tspan`, `marker`, `title`, `desc`.

## Tags that are removed

These are removed together with everything inside them: `a:svg`, `animate`, `applet`, `audio`, `base`, `button`, `canvas`, `dialog`, `embed`, `footer`, `foreignobject`, `form`, `frame`, `frameset`, `head`, `header`, `iframe`, `image`, `input`, `link`, `math`, `meta`, `noembed`, `noframes`, `noscript`, `object`, `option`, `plaintext`, `portal`, `script`, `select`, `set`, `slot`, `source`, `style`, `template`, `textarea`, `title`, `track`, `use`, `video`, `xmp`.

Every other tag is removed and its text stays, for example `kbd`, `tfoot`, `caption`, `details`, `summary`, `abbr`, `cite`, `q`, `time`.

## Attributes

An attribute that is not listed is removed with `E_TRUST_HTML_ATTR`. Attributes of SVG elements are matched in lower case and written in the case SVG needs.

| Attribute | On | Accepts |
| --- | --- | --- |
| `class` | every HTML element | plain class names, none that start with pnx- or s- (the public hooks excepted) |
| `id` | every HTML element | a plain id, not starting with pnx- or s- |
| `style` | every HTML element | declarations of the style property list, never url() |
| `title` | every HTML element | plain text without hidden characters |
| `lang` | every HTML element | plain text without hidden characters |
| `dir` | every HTML element | ltr, rtl or auto |
| `aria-label` | every HTML element | plain text without hidden characters |
| `aria-hidden` | every HTML element | plain text without hidden characters |
| `role` | every HTML element | plain text without hidden characters |
| `data-anim` | every HTML element | a preset name |
| `data-delay` | every HTML element | whole milliseconds, up to five digits |
| `data-duration` | every HTML element | whole milliseconds, up to five digits |
| `data-from` | every HTML element | a number with up to four decimals |
| `data-ease` | every HTML element | linear, ease-in, ease-out or ease-in-out |
| `data-stagger` | every HTML element | whole milliseconds, up to five digits |
| `data-trigger` | every HTML element | enter, build or hover |
| `data-build` | every HTML element | a build step, one or two digits |
| `data-morph` | every HTML element | a lower-case slug that names the element for the morph transition |
| `href` | `a` | https, mailto, a fragment or a relative path |
| `src` | `img` | a relative path or a base64 raster data image |
| `alt` | `img` | plain text without hidden characters |
| `width` | `img` | a whole number of up to four digits |
| `height` | `img` | a whole number of up to four digits |
| `colspan` | `td` | a whole number of up to four digits |
| `rowspan` | `td` | a whole number of up to four digits |
| `colspan` | `th` | a whole number of up to four digits |
| `rowspan` | `th` | a whole number of up to four digits |
| `start` | `ol` | a whole number of up to four digits |
| `viewBox` | SVG elements | numbers, units and separators only |
| `width` | SVG elements | numbers, units and separators only |
| `height` | SVG elements | numbers, units and separators only |
| `d` | SVG elements | SVG path data |
| `points` | SVG elements | numbers, units and separators only |
| `x` | SVG elements | numbers, units and separators only |
| `y` | SVG elements | numbers, units and separators only |
| `x1` | SVG elements | numbers, units and separators only |
| `y1` | SVG elements | numbers, units and separators only |
| `x2` | SVG elements | numbers, units and separators only |
| `y2` | SVG elements | numbers, units and separators only |
| `cx` | SVG elements | numbers, units and separators only |
| `cy` | SVG elements | numbers, units and separators only |
| `r` | SVG elements | numbers, units and separators only |
| `rx` | SVG elements | numbers, units and separators only |
| `ry` | SVG elements | numbers, units and separators only |
| `fill` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `stroke` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `stroke-width` | SVG elements | numbers, units and separators only |
| `stroke-linecap` | SVG elements | plain text without hidden characters |
| `stroke-linejoin` | SVG elements | plain text without hidden characters |
| `stroke-dasharray` | SVG elements | numbers, units and separators only |
| `stroke-dashoffset` | SVG elements | numbers, units and separators only |
| `fill-opacity` | SVG elements | numbers, units and separators only |
| `stroke-opacity` | SVG elements | numbers, units and separators only |
| `opacity` | SVG elements | numbers, units and separators only |
| `transform` | SVG elements | numbers, units and separators only |
| `offset` | SVG elements | numbers, units and separators only |
| `stop-color` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `stop-opacity` | SVG elements | numbers, units and separators only |
| `gradientUnits` | SVG elements | plain text without hidden characters |
| `gradientTransform` | SVG elements | numbers, units and separators only |
| `clip-path` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `mask` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `font-size` | SVG elements | numbers, units and separators only |
| `text-anchor` | SVG elements | plain text without hidden characters |
| `font-weight` | SVG elements | numbers, units and separators only |
| `fill-rule` | SVG elements | plain text without hidden characters |
| `clip-rule` | SVG elements | plain text without hidden characters |
| `preserveAspectRatio` | SVG elements | plain text without hidden characters |
| `pathLength` | SVG elements | numbers, units and separators only |
| `markerWidth` | SVG elements | numbers, units and separators only |
| `markerHeight` | SVG elements | numbers, units and separators only |
| `markerUnits` | SVG elements | plain text without hidden characters |
| `refX` | SVG elements | numbers, units and separators only |
| `refY` | SVG elements | numbers, units and separators only |
| `orient` | SVG elements | plain text without hidden characters |
| `marker-start` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `marker-mid` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `marker-end` | SVG elements | a colour, none, currentColor or a local url(#id) |
| `dx` | SVG elements | numbers, units and separators only |
| `dy` | SVG elements | numbers, units and separators only |
| `dominant-baseline` | SVG elements | plain text without hidden characters |
| `font-style` | SVG elements | plain text without hidden characters |
| `stroke-miterlimit` | SVG elements | numbers, units and separators only |
| `aria-roledescription` | SVG elements | plain text without hidden characters |

## Style properties

An inline `style` keeps these properties: `color`, `background-color`, `opacity`, `font-size`, `font-weight`, `font-style`, `font-family`, `letter-spacing`, `line-height`, `text-align`, `text-transform`, `text-decoration`, `text-shadow`, `white-space`, `margin`, `margin-top`, `margin-right`, `margin-bottom`, `margin-left`, `padding`, `padding-top`, `padding-right`, `padding-bottom`, `padding-left`, `width`, `height`, `min-width`, `max-width`, `min-height`, `max-height`, `display`, `flex`, `flex-direction`, `flex-wrap`, `flex-grow`, `flex-shrink`, `gap`, `row-gap`, `column-gap`, `align-items`, `align-self`, `justify-content`, `justify-self`, `grid-template-columns`, `grid-template-rows`, `grid-column`, `grid-row`, `place-items`, `border`, `border-top`, `border-right`, `border-bottom`, `border-left`, `border-color`, `border-width`, `border-style`, `border-radius`, `box-shadow`, `background`, `background-image`, `transform`, `transform-origin`, `filter`, `backdrop-filter`, `object-fit`, `object-position`, `aspect-ratio`, `overflow`, `vertical-align`, `list-style`, `stroke`, `fill`, `stroke-width`, `mix-blend-mode`, `z-index`, `clip-path`, `left`, `top`, `right`, `bottom`, `inset`, `font`, `animation-delay`, `animation-duration`. A custom property that starts with `--pnx-` passes too. A value may use only a short list of functions (colour, calc, min, max, clamp, var, gradient, transform and filter functions) and never `url()`. A refused declaration is dropped alone and reported as `E_TRUST_HTML_STYLE`, the other declarations stay.

These properties have a value rule of their own, so a layout or an `html` slide can give each element its own number, colour or motion path for its CSS:

| Property | Accepts |
| --- | --- |
| `--name (not --pnx-)` | a number with an optional unit, a hex colour, or rgb() or hsl() of plain numbers |
| `position` | static, relative, absolute or sticky, never fixed |
| `offset-path` | none or path('...') with path data only |
| `offset-distance` | a number with an optional unit |
| `offset-rotate` | auto, reverse and an angle in deg |

## Limits

| Limit | Value |
| --- | --- |
| Characters of the HTML of one `html` slide | 6000 |
| Characters the sanitizer reads at most | 40000 |
| Nesting depth | 24 |
| Characters of one attribute value | 400 |
| Declarations of one `style` | 24 |
