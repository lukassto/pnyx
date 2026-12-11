# Import a theme from an existing deck

You have a deck or a page with a look you want to keep, saved as an HTML file. `pnyx theme import` reads its CSS and writes a [theme pack](restyle-a-deck.md#apply-a-theme-pack) that looks like it: colours, fonts, corner radius, spacing, gradient backgrounds, a logo and a picture. Your text then goes into a pnyx deck that wears that theme.

## What do I do, step by step?

1. Open the original in a browser and look at it, or render it to images. You need to know what the import should reproduce.
2. Save it as one HTML file with its CSS in `<style>` elements or in local `.css` files beside it. A folder with the page, its stylesheets and its pictures works too.
3. Read the report without writing anything:

   ```sh
   npx @pnyx/cli theme import reference/index.html --name house --dry-run
   ```

4. Write the pack, then switch the deck to it:

   ```sh
   npx @pnyx/cli theme import reference/index.html --name house
   npx @pnyx/cli theme apply themes/house
   ```

5. Render the deck and compare it with the original. Fix what is off in `themes/house/theme.pnyx`, see [the theme schema](../reference/theme-schema.md). Then rebuild your content in pnyx, slide by slide.

The command takes `--name <slug>` (default: the file name), `--out <dir>` (default `themes/<name>`), `--dry-run` and `--force` to replace an existing pack. Add `--json` for the report as data, see the [CLI reference](../reference/cli.md#theme-import).

## What does it read?

The page is read as text and never run. It looks at the `<style>` elements, the local stylesheets named by `<link rel="stylesheet">`, the `style` attribute of `<html>` and `<body>`, and the `<img>` elements. A reference to a file must stay inside the folder of the page. Pictures named by `url()` in CSS are looked up from the folder of the page as well.

It never:

- runs a script, reads an event handler, or opens a frame. They are counted in the report.
- loads anything from a network: no remote stylesheet, `@import`, font or picture.
- follows a path that leaves the folder of the page, an absolute path or a link out of the project.
- copies a font file, keyframes or CSS of the page into the theme.

A screenshot or a PNG of a slide is not read, only an HTML page is. A PDF or a slide file has to be exported to HTML first.

## What does it map?

| In the page | In the theme | How |
| --- | --- | --- |
| Custom properties such as `--bg`, `--text`, `--ink`, `--accent`, `--a`, `--b`, `--primary`, `--brand`, `--card`, `--surface`, `--line`, `--mute`, `--muted`, `--good`, `--ok`, `--bad`, `--danger` | `colors` | By name, the best-known spelling of a role first, with `var()` followed through chains and fallbacks |
| `background` and `color` of the slide, `body` and `html`, headings, links, cards | `colors` | By the rule that sets them |
| Colours that the page does not name | `colors` | Derived from the background and the text colour, or the saturated colours that large text (headings, big numbers) and large areas use most, or the built-in theme of the same mode. The colour of `strong` or `em` is the last resort for the accent, and `.badge` or a `small` inside a legend is never taken for `bad` or `muted` |
| `font-family` of the page, headings and `code` | `fonts`, `fontFiles` | The page's family if pnyx bundles it, else the bundled family of the same kind (sans, serif, mono) |
| `border-radius` of cards, pictures and buttons | `radius` | The most common value, at most 32px |
| `gap` and the padding of the slide | `spacing` | The most common value, within the range the layouts are made for |
| `linear-gradient` and `radial-gradient` backgrounds, and gradients on glow elements such as `#bg .glow1`, `.glow` or `body::before` | `layers` | Written as generated SVG files in `assets/`, at most three. A glow that sets `left`, `top`, `width` or `height` in percent is placed and sized by them |
| A logo `<img>` | `brand.logo` | Copied to `assets/`, corner from its CSS |
| A background image or the first other `<img>` | `layers` | Copied to `assets/`, one picture |
| `animation` and `@keyframes` | `motion` | An entrance preset (`fade-in` or `fade-up`) and its duration |

The text colours are checked against the [contrast targets](../reference/themes.md). A colour that fails is moved towards the text colour until it passes, and the report lists each move with the colour before and after. The theme `mode` comes from the lightness of the background.

## How do I read the report?

Every decision is one line with the theme field and the reason. There are three groups:

- **Taken** values come from the page as they are.
- **Approximated** values are derived, clamped, stood in for by a bundled font, or moved for contrast.
- **Not mapped** is what the theme cannot express: the type scale, keyframes, `oklch()` and `color-mix()` colours, a `var()` that never resolves, and pictures that were refused with the reason.

The last line lists what was ignored for safety. With `--json`, `data.report.items` has `{ status, field, note }` for each line, `data.report.ignored` the counts and `data.theme` the theme that was written.

## What are the limits?

| Limit | Value |
| --- | --- |
| Page size | 2 MB |
| Linked stylesheets | 20 files and 2 MB together |
| Rules read | 5000, later ones are left out |
| Declarations per rule | 200 |
| Picture size | 1 MB each, 100 KB for an SVG |
| Pictures copied | One logo and one picture, plus up to three generated gradient layers, and a theme holds three layers in all |
| Picture formats | PNG, JPEG, WebP, GIF and SVG without scripts, styles or links, checked by their content |

A gradient layer is drawn at an opacity slightly under the strength that the [browser lint](lint-a-deck.md) calls strong, so an import does not warn. Raise `opacity` in `theme.pnyx` for the full strength. A radial gradient is stretched over the slide, so a circle becomes an ellipse.

## What if it fails?

`E_THEME_IMPORT_UNSUPPORTED` means the file is not an HTML page. `E_THEME_IMPORT_EMPTY` means the page sets no colours, fonts or background in CSS that the import can read, for example because the styles are built by a script. `E_THEME_IMPORT_TOO_LARGE` means the page is over 2 MB, often because pictures are embedded as data. Save the page with its pictures as files. The codes are listed in the [CLI reference](../reference/cli.md#theme-import-errors).
