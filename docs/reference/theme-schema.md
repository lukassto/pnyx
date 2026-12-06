# Theme schema reference

A theme is a `theme.pnyx` file, see [pnyx files](pnyx-files.md#theme-files). Every value is validated against a strict pattern, so nothing unchecked reaches the generated CSS. The renderer turns the tokens into CSS custom properties with the prefix `--pnx-`.

Built-in themes are `cyan-mint`, `clean-light`, `warm-editorial`, `mono-terminal`, `bold-gradient` and `mono-bw`. A deck selects one with `theme:` in its frontmatter, or points to its own file with `theme: ./brand/theme.pnyx` (a local `.pnyx` file inside the deck folder). The file starts with the header `pnyx: theme` and `v: 1`, see [pnyx files](pnyx-files.md#theme-files) for a complete example and the editor setup.

## Example

```yaml
pnyx: theme
v: 1
name: my-theme
label: My theme
mode: dark
aspect: '16:9'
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
| `aspect` | enum | Stage aspect ratio: `16:9` (default), `16:10` or `4:3`. |
| `colors` | object | Required. All eleven colour tokens below. |
| `colorsAlt` | object | Optional. Any of the colour tokens, for the other colour scheme. |
| `fonts` | object | Required. Roles `body`, `heading` and `mono`. |
| `fontFiles` | list | Optional, up to 8 local font files. |
| `scale` | object | Required. `title` and `body`, optional `notes`, each from 0.6 to 1.6. |
| `radius` | object | Required `card`, optional `image` and `button`. |
| `spacing` | object | Optional `gap` and `padding`. |
| `brand` | object | Optional `logo` (local file), `logoPosition` (`top-left`, `top-right`, `bottom-left`, `bottom-right`) and `footer` (80 characters). |
| `layouts` | object | Optional per-slide-type options, see below. |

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

`layouts` accepts one entry per slide type (`title`, `agenda`, `section`, `statement`, `stat`, `cards`, `compare`, `steps`, `table`, `timeline`, `quote`, `code`, `image`, `links`, `qr`, `closing`). Each entry may set:

| Option | Values |
| --- | --- |
| `align` | `left`, `center` |
| `density` | `compact`, `comfortable`, `spacious` |
| `accent` | boolean, emphasises the accent colour |

## Templates

Template files are described in the [deck format reference](format.md#templates). A template may name a theme with the same rules as a deck.
