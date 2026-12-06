# Add icons

## Which icons come with pnyx?

114 icons from [Lucide](https://lucide.dev) (ISC licence), such as `rocket`, `shield-check`, `chart-line`, `lightbulb`, `users` and `trophy`. They use `currentColor`, so they follow the text. The full list is in `packages/render/scripts/icon-names.txt`.

Use one in a card with `icon: rocket`, in a layout with `{{icon "rocket"}}`, or inside any display text with `:icon{lucide:rocket}` or `:icon{rocket}`. An inline icon is as big as the text and has its colour. A wrong name stops the build with the closest names.

## How do I add my own?

Put SVG files in `icons/` in the deck folder, one per icon, named like the icon: `icons/orbit.svg` is `orbit`. Own icons win over bundled ones with the same name. A theme pack (a `theme.pnyx` with an `icons/` folder next to it) brings its icons along. This works at every trust level because each file is sanitized: scripts, event handlers and external references are removed, and the file must be a single `<svg>`. Use `stroke="currentColor"` or `fill="currentColor"` for colour that follows the theme.

A brand logo is a local SVG like any other. Check its trademark rules yourself.

## How do I add more Lucide icons to pnyx itself?

Add the name to `packages/render/scripts/icon-names.txt` and run `pnpm --filter @pnyx/render icons:embed`. The script fetches the pinned release and writes `src/icons/data/lucide.ts`.
