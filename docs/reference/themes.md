# Themes reference

pnyx ships six themes as data. Each one is a validated [theme file](theme-schema.md) written in TypeScript, so a deck can select one by name and a project can start from one with `resolveTheme(name, overrides)`. The theme compiler turns the tokens into CSS custom properties with the prefix `--pnx-` and writes colours in OKLCH. Every colour pair listed below is checked by a unit test against WCAG 2.2, and the test fails when a value falls below its threshold.

## Themes at a glance

| Theme | Mode | Fonts (heading, body, code) | Card radius | Signature element |
| --- | --- | --- | --- | --- |
| `cyan-mint` | dark | Geist, Geist, Geist Mono | 20px | A breathing teal glow in two corners, hairline cards with a lit top edge and a gradient on emphasised words. |
| `clean-light` | light (plus alternate) | Inter, Inter, JetBrains Mono | 14px | A 16 px accent bar on the left edge and soft layered shadows on cards. `colorsAlt` gives a matching dark scheme. |
| `warm-editorial` | light | Source Serif 4, Source Sans 3, Source Code Pro | 4px | Serif numerals and dates, 2 px ink rules instead of boxes, italic quotes and a 3% paper grain. |
| `mono-terminal` | dark | JetBrains Mono, JetBrains Mono, JetBrains Mono | 2px | A `$` prompt before every title, a blinking caret after the title slide, `//` before kickers and a 4% scanline with a soft vignette. |
| `bold-gradient` | dark | Space Grotesk, Space Grotesk, JetBrains Mono | 28px | A conic gradient that turns once per minute (a registered `@property` angle) and glass cards with a backdrop blur. |
| `mono-bw` | dark | Inter, Inter, Geist Mono | 0 | Giant tight type, 2 px rules, outlined square blocks and inverted labels. Emphasis is an underline. |

## Colour tokens

Hex values as written in the theme files. The runtime and the CSS read them through `--pnx-bg`, `--pnx-bg-alt`, `--pnx-surface`, `--pnx-ink`, `--pnx-muted`, `--pnx-dim`, `--pnx-accent`, `--pnx-accent-alt`, `--pnx-good`, `--pnx-bad` and `--pnx-line`. The compiler adds `--pnx-on-accent`, the better of `bg` and `ink` on top of `accent`.

| Token | `cyan-mint` | `clean-light` | `warm-editorial` | `mono-terminal` | `bold-gradient` | `mono-bw` |
| --- | --- | --- | --- | --- | --- | --- |
| `bg` | `#06161B` | `#FFFFFF` | `#FBF6EE` | `#0A0A0A` | `#0B0720` | `#000000` |
| `bgAlt` | `#0A1F27` | `#F4F6F8` | `#F4ECDD` | `#101010` | `#130C33` | `#0A0A0A` |
| `surface` | `#0D2630` | `#F4F6F8` | `#F2E9DA` | `#141414` | `#1A1238` | `#111111` |
| `ink` | `#E8F7F5` | `#0F172A` | `#231A12` | `#E5E5E5` | `#FFFFFF` | `#FFFFFF` |
| `muted` | `#8FB3B5` | `#566274` | `#66564A` | `#9A9A9A` | `#C3BDE3` | `#A3A3A3` |
| `dim` | `#5F8A8C` | `#8A94A3` | `#9A8A78` | `#5F5F5F` | `#8680B5` | `#6B6B6B` |
| `accent` | `#2DD4BF` | `#2563EB` | `#A83E1A` | `#A3E635` | `#FF5CA8` | `#FFFFFF` |
| `accentAlt` | `#34D399` | `#7C3AED` | `#2F5D50` | `#22D3EE` | `#9B82FF` | `#A3A3A3` |
| `good` | `#4ADE80` | `#15803D` | `#356B44` | `#4ADE80` | `#34D399` | `#FFFFFF` |
| `bad` | `#FB7185` | `#C62828` | `#B91C1C` | `#F87171` | `#FF6B6B` | `#A3A3A3` |
| `line` | `#1B3A45` | `#DDE3EA` | `#D9CBB3` | `#2A2A2A` | `#34295F` | `#333333` |

## Contrast ratios

Ratios of the final values for the primary colour scheme, computed by `checkContrast`. Body text needs 7 for `ink` and 4.5 for `muted`, `accent`, `good` and `bad`. Large text and decoration need 3. `dim` never carries information: it is used for line numbers, decorative marks and inactive items only.

| Pair | Minimum | `cyan-mint` | `clean-light` | `warm-editorial` | `mono-terminal` | `bold-gradient` | `mono-bw` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ink on bg | 7 | 16.74 | 17.85 | 15.90 | 15.72 | 19.71 | 21.00 |
| ink on surface | 7 | 14.25 | 16.48 | 14.21 | 14.62 | 17.68 | 18.88 |
| muted on bg | 4.5 | 8.16 | 6.19 | 6.52 | 7.04 | 10.99 | 8.33 |
| muted on surface | 4.5 | 6.94 | 5.71 | 5.82 | 6.55 | 9.86 | 7.49 |
| accent on bg | 4.5 | 9.91 | 5.17 | 5.79 | 13.13 | 6.90 | 21.00 |
| accent on surface | 4.5 | 8.44 | 4.77 | 5.18 | 12.22 | 6.19 | 18.88 |
| accentAlt on bg | 3 | 9.60 | 5.70 | 6.96 | 10.96 | 6.60 | 8.33 |
| good on surface | 4.5 | 9.01 | 4.63 | 5.23 | 10.57 | 9.20 | 18.88 |
| bad on surface | 4.5 | 5.84 | 5.19 | 5.37 | 6.66 | 6.37 | 7.49 |
| dim on bg | 3 | 4.83 | 3.07 | 3.11 | 3.10 | 5.41 | 3.94 |

The `clean-light` theme also has a dark alternate scheme (`colorsAlt`). It meets the same minimums, and the test checks it as well.

## Fonts

All fonts are open source under the SIL Open Font License 1.1 and are embedded in the output. Nothing is loaded from a network. Each file is a variable font, subset to Latin, Latin Extended-A, common punctuation and symbols, and Cyrillic, with the weight axis cut to what the layouts use. [Third-party notices](../../THIRD_PARTY_NOTICES.md) lists the licenses, and the license texts sit next to the files in `packages/render/fonts/licenses`.

| Font | Weights | Cyrillic | File size |
| --- | --- | --- | --- |
| Inter | 400 to 800 | yes | 39.8 KB |
| Geist | 400 to 800 | yes | 27.0 KB |
| Geist Mono | 400 to 700 | yes | 20.9 KB |
| JetBrains Mono | 400 to 700 | yes | 35.1 KB |
| Source Serif 4 | 400 to 700 | yes | 64.3 KB |
| Source Sans 3 | 400 to 700 | yes | 43.1 KB |
| Source Code Pro | 400 to 700 | yes | 27.1 KB |
| Space Grotesk | 400 to 700 | no, falls back to Manrope | 25.0 KB |
| Manrope | 400 to 800 | yes | 35.3 KB |

### Size budget per theme

A theme embeds the font files its roles use, plus the Cyrillic fallback when a font has no Cyrillic glyphs. In single-file mode the files are base64 inside the page, which adds one third. A test keeps every theme under 160 KB of fonts and the single-file starter deck under 400 KB.

| Theme | Font files | Total |
| --- | --- | --- |
| `cyan-mint` | Geist, Geist Mono | 47.9 KB |
| `clean-light` | Inter, JetBrains Mono | 74.9 KB |
| `warm-editorial` | Source Serif 4, Source Sans 3, Source Code Pro | 134.5 KB |
| `mono-terminal` | JetBrains Mono | 35.1 KB |
| `bold-gradient` | Space Grotesk, Manrope, JetBrains Mono | 95.4 KB |
| `mono-bw` | Inter, Geist Mono | 60.7 KB |

### Cyrillic coverage

Space Grotesk has no Cyrillic glyphs, so `bold-gradient` names Manrope as its Cyrillic fallback and embeds it. When a deck contains text in the range U+0400 to U+04FF and the font of a role has no Cyrillic, the build adds the warning `E_RENDER_CYRILLIC_FONT` for that role. The text still renders, with the fallback.

## Signature elements

Each theme has one element that makes it recognisable. It lives in `packages/render/src/css/signature` and applies only to its theme, selected by `data-theme` on the root element. Custom themes have no signature element.

- `cyan-mint`: A breathing teal glow in two corners, hairline cards with a lit top edge and a gradient on emphasised words.
- `clean-light`: A 16 px accent bar on the left edge and soft layered shadows on cards. `colorsAlt` gives a matching dark scheme.
- `warm-editorial`: Serif numerals and dates, 2 px ink rules instead of boxes, italic quotes and a 3% paper grain.
- `mono-terminal`: A `$` prompt before every title, a blinking caret after the title slide, `//` before kickers and a 4% scanline with a soft vignette. Cards have a 22% accent border and the QR card sits above the scanlines.
- `bold-gradient`: A conic gradient that turns once per minute (a registered `@property` angle) and glass cards with a backdrop blur.
- `mono-bw`: Giant tight type, 2 px rules, outlined square blocks and inverted labels. Emphasis is an underline.

## Type scale and vertical rhythm

Sizes are px on the 1920 px wide stage. Titles scale with `scale.title` of the theme, body text with `scale.body`, captions and the footer do not scale. The tokens are CSS custom properties on the root element.

| Token | Size | Used for |
| --- | --- | --- |
| `--pnx-fs-number` | 248 | Value of a `stat` slide |
| `--pnx-fs-hero` | 128 | Title, section and closing headline |
| `--pnx-fs-statement` | 104 | Statement text |
| `--pnx-fs-h1` | 76 | Agenda and QR headline |
| `--pnx-fs-title` | 64 | Title of every content slide (cards, compare, steps, table, timeline, code, image, links), and the side titles of a compare slide |
| `--pnx-fs-h2` | 52 | Card, step and link titles, side titles of a dense compare slide |
| `--pnx-fs-h3` | 44 | Sub headings |
| `--pnx-fs-body` | 38 | Body text |
| `--pnx-fs-small` | 34 | Dense body text |
| `--pnx-fs-caption` | 26 | Captions and kickers |
| `--pnx-fs-footer` | 20 | Footer (lint minimum 22 px does not apply to the footer and the mark) |

Two findings from a look at presentation guidance and keynote style templates shaped the content slides:

1. The page title is about twice the body size. Guides give 36 to 44 pt titles against 18 to 24 pt body text, and one gives "titles run about twice the body size". The old page title was 52 px against 38 px (1.4) and read as a label next to 128 px hero titles. `--pnx-fs-title` is 64 px, which is 1.7 times the body and 0.5 times the hero. It stays under the 76 px of the agenda headline, so a two line title still leaves room for the content below it.
2. Size follows the slide, not the content. BrightCarbon sizes a title line at about 4 percent of the slide height and body copy at about 2 percent, so the hierarchy survives a change of stage. All sizes here are stage tokens, and block heights are shares of the body area, so 16:10 and 4:3 get taller blocks instead of the same block with more empty space below it.

Rhythm of a content slide: the 80 px safe area, the title, 32 px of space and a 2 px rule or hairline, 48 px of space, then the block. The block is anchored to the top (`align-items:flex-start` when a title exists) so every content slide starts at the same height. Blocks fill a share of the body area that is large enough to look designed and small enough to leave breathing room:

| Layout | Block height (share of the body area) | How it is reached |
| --- | --- | --- |
| `cards` | 80% minimum | Grid with equal rows, cards stretch |
| `compare` | 78% minimum | Equal height sides, list items spread evenly |
| `steps` | 80% minimum | Equal height step cards, numeral and text share the left edge |
| `table` | 72% | Table height, header row fixed at 96 px |
| `timeline` | 70% minimum | Four events get a column rule under each node |
| `code` | 76% minimum, panel at least 45% | Panel grows, code is centred vertically |
| `links` | 76% minimum | Grid with equal rows |
| `agenda` | 70% | List rows share the height |

Dense variants keep the old sizes: five or six timeline events, five steps, four or more compare items and seven or eight links are measured against the schema limits in the render tests and the Russian stress deck, and none of them leaves the safe area.

## Layout options and motion

Every theme can set `align`, `density` and `accent` per slide type in its `layouts` field, see the [theme schema](theme-schema.md#layout-options). `align: center` centres the content of that slide type, `density` scales the gaps by 0.75 or 1.35 and `accent: true` colours titles with the accent. Built-in themes use this sparingly: `warm-editorial` aligns statements and quotes left, `mono-bw` and `mono-terminal` align titles left.

Entrance animation, stagger, reduced motion and `?static` are the same in all built-in themes. A theme file can change the entrance preset, the stagger, the length and the transition with `motion`, see the [theme schema](theme-schema.md#motion).

None of the built-in themes draws layers, a slide number or a progress bar on the slides: all three are opt-in, in a theme file (`layers`, `brand.slideNumber`, `brand.progress`) or in the deck. `examples/atelier` is a theme pack that uses them, with a faded line drawing behind every slide, a slide number and a progress bar. The moving signatures (the turning gradient of `bold-gradient`, the glow of `cyan-mint` and the caret of `mono-terminal`) stop under `prefers-reduced-motion: reduce` and under `?static`. They are described in the [render API](render-api.md#motion).

## Theme packs

A theme pack is a folder with `theme.pnyx` and, optionally, `layouts/`, `components/`, `icons/`, `assets/`, `fonts/` and a stylesheet. It restyles a deck without touching the text: the colours and fonts come from `theme.pnyx`, layouts of the pack replace built-in layouts of the same name, and the stylesheet is scoped to the stage. Layouts, components and the stylesheet need `trust: extended`, the theme values and icons work at every level. A project can still override anything the pack sets. See [restyle a deck](../how-to/restyle-a-deck.md).
