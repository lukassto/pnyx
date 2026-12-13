# Theme schema reference

A theme is a `theme.pnyx` file, see [pnyx files](pnyx-files.md#theme-files). Every value is validated against a strict pattern, so nothing unchecked reaches the generated CSS. The renderer turns the tokens into CSS custom properties with the prefix `--pnx-`.

The built-in themes are `cyan-mint`, `clean-light`, `warm-editorial`, `mono-terminal`, `bold-gradient` and `mono-bw`, described in the [themes reference](themes.md). A deck selects one with `theme:` in its frontmatter, or points to its own file with `theme: ./brand/theme.pnyx` (a local `.pnyx` file inside the deck folder). The file starts with the header `pnyx: theme` and `v: 1`, see [pnyx files](pnyx-files.md#theme-files) for a complete example and the editor setup.

## Example

```yaml
pnyx: theme
v: 1
name: my-theme
label: My theme
mode: dark
aspect: fill
colors:
  bg: '#06161B'
  bgAlt: '#0D2630'
  surface: '#0D2630'
  ink: '#E8F7F5'
  muted: '#8FB3B5'
  dim: '#5F8284'
  accent: '#2DD4BF'
  accentAlt: '#34D399'
  good: '#4ADE80'
  bad: '#FB7185'
  line: '#1B3A45'
fonts:
  body: { family: Geist, fallback: sans-serif, cyrillicFallback: Manrope }
  heading: { family: Geist, fallback: sans-serif, cyrillicFallback: Manrope }
  mono: { family: Geist Mono, fallback: monospace, cyrillicFallback: JetBrains Mono }
fontFiles:
  - { family: Geist, src: fonts/geist-latin.woff2, weight: 400, subsets: [latin] }
scale: { title: 1, body: 1 }
radius: { card: 1.25rem }
```

## Fields

| Field | Type | Rule |
| --- | --- | --- |
| `name` | slug | Required. Lowercase letters, digits and hyphens. |
| `label` | text | Optional display name, 40 characters. |
| `mode` | enum | Required: `light` or `dark`. The scheme that `colors` describes. |
| `aspect` | enum | Stage shape: `fill` (default, follows the browser window, see the [stage reference](stage.md)), or `16:9`, `16:10` and `4:3`, a fixed frame for older projectors or fixed-format exports. The deck field `aspect` wins over it. |
| `typeScale` | number | Optional. Text and layout size on the fill stage, 0.75 to 1.333, default 1. A deck's `density` or `typeScale` wins. |
| `colors` | object | Required. All eleven colour tokens below. |
| `colorsAlt` | object | Optional. Any of the colour tokens, for the other colour scheme. |
| `fonts` | object | Required. Roles `body`, `heading` and `mono`. |
| `fontFiles` | list | Optional, up to 8 local font files. |
| `scale` | object | Required. `title` and `body`, optional `notes`, each from 0.6 to 1.6. |
| `radius` | object | Required `card`, optional `image` and `button`. |
| `spacing` | object | Optional `gap` and `padding`. |
| `brand` | object | Optional `logo` (local file), `logoPosition` (`top-left`, `top-right`, `bottom-left`, `bottom-right`) and `footer` (80 characters), and the [slide number and progress bar](#slide-number-and-progress). |
| `layouts` | object | Optional per-slide-type options, see below. |
| `layers` | list | Optional, up to 3 pictures behind the content of every slide, see [layers](#layers). |
| `motion` | object | Optional motion defaults of the deck, see [motion](#motion). |

Unknown fields are errors.

### Colour tokens

`bg`, `bgAlt`, `surface`, `ink`, `muted`, `dim`, `accent`, `accentAlt`, `good`, `bad`, `line`.

A colour is one of:

- hex: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`
- `rgb()` or `rgba()` with three numbers or percentages and an optional alpha, comma-separated or space-separated with `/` before the alpha
- `hsl()` or `hsla()` in the same forms, where the first number may end in `deg`

Named colours, `var()`, `url()`, `calc()` and anything else are errors (`E_SCHEMA_INVALID_COLOR`).

### Fonts

Each role has three fields:

| Field | Rule |
| --- | --- |
| `family` | Font family name: letters, digits, spaces and hyphens, 40 characters. No quotes, commas or semicolons. |
| `fallback` | `sans-serif`, `serif` or `monospace`. |
| `cyrillicFallback` | Family used for Cyrillic text when `family` has no Cyrillic glyphs. Same rule as `family`. |

Entries in `fontFiles` have `family`, `src` (a local `.woff2` or `.woff` file inside the theme folder, never a URL), optional `weight` (100 to 900 in steps of 100), optional `style` (`normal` or `italic`) and optional `subsets` (`latin`, `cyrillic`). Fonts are embedded in the output, never loaded from a network.

### Lengths

A length is `0` or a number with `rem`, `em` or `px`, for example `0.75rem` or `12px`. Other units and expressions are errors (`E_SCHEMA_INVALID_LENGTH`).

### Layout options

`layouts` accepts one entry per built-in slide type (`title`, `section`, `agenda`, `statement`, `stat`, `cards`, `compare`, `steps`, `table`, `timeline`, `quote`, `code`, `image`, `chart`, `diagram`, `links`, `qr`, `video`, `demo`, `closing`), see [slide types](slide-types.md). Each entry may set:

| Option | Values |
| --- | --- |
| `align` | `left`, `center` |
| `density` | `compact`, `comfortable`, `spacious` |
| `accent` | boolean, emphasises the accent colour |

### Layers

Each entry has the fields of a slide layer, see [layers](format.md#layers): `image` (a file of the theme pack's `assets/` or of the deck folder), `position`, `size`, `opacity`, `fade`, `blur`, `scrim` and `on`. `on` names where the layer shows: `all`, `content` or slide types, so one picture can show faint on content slides and stronger on `title` and `section`. A slide that sets its own `layers` (or `layers: none`) shows those instead. A slide type in `on` that does not exist is `E_SCHEMA_LAYER_TYPE`. A theme names built-in types only, a slide may also name `html` and `custom`.

### Slide number and progress

Both are off unless the theme or the deck turns them on. The deck's `brand` wins over the theme's.

| Field | Rule |
| --- | --- |
| `slideNumber` | `true` (`{n} / {total}`), `false` or a format with the tokens `{n}`, `{nn}` and `{total}`, 24 characters (`E_SCHEMA_SLIDE_NUMBER_FORMAT`). |
| `slideNumberPosition` | `bottom-right` (default) or `bottom-left`. With the pnyx mark on, the number sits beside the mark in its corner, so the deck controls keep the other corner. |
| `progress` | `bar` or `none`. The deck page hides its own progress bar when the slides draw one. |
| `progressPosition` | `top` (default) or `bottom`. |
| `progressSize` | Height in px, 2 to 12. Default 4. |

The number uses the mono font and the `muted` colour, the bar runs from `accent` to `accentAlt` on a faint `ink` track.

### Motion

| Field | Rule |
| --- | --- |
| `transition` | `fade`, `slide`, `rise`, `zoom`, `wipe`, `iris`, `diag`, `scan`, `flip`, `glitch`, `morph` or `none`: the transition between slides where a slide names none, see [add animations](../how-to/add-animations.md). Going back runs it the other way. |
| `enter` | The entrance preset of layout elements where a slide sets no `anim`, such as `fade-up` or `blur-in`. |
| `stagger` | Milliseconds between elements, 0 to 300. Default 70. |
| `duration` | Milliseconds of each entrance, 150 to 1200. |

Reduced motion, `?static` and print switch all of it off. See [add animations](../how-to/add-animations.md).

## Templates

Template files are described in the [deck format reference](format.md#templates). A template may name a theme with the same rules as a deck.
