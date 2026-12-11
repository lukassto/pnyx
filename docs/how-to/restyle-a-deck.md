# Restyle a deck

You can change how a deck looks without touching its text. Go from small to large.

## Change a single slide

Look fields on a slide: `background`, `style` (colour tokens, `align`, `density`), `class`, `transition`, `anim` and `build`. Example:

```markdown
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

## Add a picture behind every slide

A theme's `layers` put a picture behind the content of every slide: a faded figure at the side, a mark in a corner, or a photo that covers the slide with a veil over it. `on` limits a layer to some slide types, so the title can show it stronger than the content slides:

```yaml
layers:
  - image: assets/figure.svg
    position: right
    size: 100
    opacity: 0.14
    fade: left
    on: content
  - image: assets/figure.svg
    position: right
    opacity: 0.4
    on: [title, section]
```

A slide's own `layers` replace the theme's on that slide, `layers: none` hides them. The fields are in the [format reference](../reference/format.md#layers). `examples/atelier` uses both.

## Number the slides and show the progress

`brand.slideNumber` puts a number such as `3 / 15` in the footer row of every slide except `title` and `closing`, and `brand.progress: bar` a thin bar along the top or bottom. Both are part of the slides, so exports show them. Set them in the deck frontmatter or in the theme, where `slideNumberPosition`, `progressPosition` and `progressSize` also live, see the [frontmatter fields](../reference/format.md#deck-settings-frontmatter) and the [theme schema](../reference/theme-schema.md):

```yaml
brand:
  slideNumber: "{nn} / {total}"
  progress: bar
```

## Set the motion

A theme's `motion` block sets the transition, the entrance preset and the timing of the whole deck, see [add animations](add-animations.md#how-do-i-set-the-motion-of-the-whole-deck).

## Apply a theme pack

A theme pack is a folder with `theme.pnyx`, plus optional `layouts/`, `components/`, `icons/`, `assets/` and a stylesheet. `examples/showcase/themes/blueprint` is one. `npx @pnyx/cli theme new brand --from clean-light` creates `themes/brand/theme.pnyx` to start from, and `npx @pnyx/cli theme apply themes/brand` switches the deck to it (the path is found as the file, `<name>.pnyx` or `<name>/theme.pnyx`). A theme file is YAML with a header, see [pnyx files](../reference/pnyx-files.md#theme-files) for a complete one. To start from the look of an existing HTML deck instead, see [import a theme from an existing deck](import-a-theme.md). In code, `applyTheme(deck, pack)` returns the render input for the same deck with the pack's colours, fonts, layouts and CSS, so one deck can be built in several packs and the text never changes. Layouts and CSS of a pack need `trust: extended`.

## What wins when two sources set the same thing?

Deck frontmatter and slide fields win over the project folder, the project folder wins over the theme pack, and the pack wins over built-in values. For a layout this means: `layouts/title/` in your deck replaces the layout of the pack, which replaces the built-in `title`.

## Where do I go next?

Write your own slide type in [write a layout](write-a-layout.md), add [animations](add-animations.md) or [icons](add-icons.md), and read [trust levels](trust-levels.md) before you use HTML.
