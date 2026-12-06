# Restyle a deck

You can change how a deck looks without touching its text. Go from small to large.

## Change a single slide

Look fields on a slide: `background`, `style` (colour tokens, `align`, `density`), `class`, `transition`. Example:

```
::: statement
text: One idea per slide
background: aurora
style:
  accent: "#ff3366"
:::
```

Without `_` they hold for the following slides until another slide sets them again. `_background: noise` holds for this slide only. See the [format reference](../reference/format.md#look-fields).

## Change the whole deck

Pick another built-in theme with `theme:` in the frontmatter, or write a theme file, see the [theme schema](../reference/theme-schema.md). Put a stylesheet next to the deck as `custom.css` (needs `trust: extended`). Every rule is scoped to the stage and `:scope` is the stage:

```css
:scope {
  --pnx-accent: #00ff99;
}
.pnx-heading {
  letter-spacing: 0.02em;
}
```

## Apply a theme pack

A theme pack is a folder with `theme.pnyx`, plus optional `layouts/`, `components/`, `icons/`, `assets/` and a stylesheet. `examples/showcase/themes/blueprint` is one. `npx @pnyx/cli theme new brand --from clean-light` creates `themes/brand/theme.pnyx` to start from, and `npx @pnyx/cli theme apply themes/brand` switches the deck to it (the path is found as the file, `<name>.pnyx` or `<name>/theme.pnyx`). A theme file is YAML with a header, see [pnyx files](../reference/pnyx-files.md#theme-files) for a complete one. In code, `applyTheme(deck, pack)` returns the render input for the same deck with the pack's colours, fonts, layouts and CSS, so one deck can be built in several packs and the text never changes. Layouts and CSS of a pack need `trust: extended`.

## What wins when two sources set the same thing?

Deck frontmatter and slide fields win over the project folder, the project folder wins over the theme pack, and the pack wins over built-in values. For a layout this means: `layouts/title/` in your deck replaces the layout of the pack, which replaces the built-in `title`.

## Where do I go next?

Write your own slide type in [write a layout](write-a-layout.md), add [animations](add-animations.md) or [icons](add-icons.md), and read [trust levels](trust-levels.md) before you use HTML.
