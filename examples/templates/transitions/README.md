# Transitions template

A pnyx deck whose slides arrive in fifteen different ways. Ten layouts, line icons, counters, a stretching progress bar and a custom cursor come with it. Notes, timing, the speaker page, the overview and export stay with pnyx.

It needs `trust: custom` because a script draws the transitions. The browser lint is off in `pnyx.config.yaml`, because full-bleed slides over pictures break its safe area and contrast rules by design.

## Start a deck

From the `examples/templates` folder of the pnyx repository, which sets `templatesDir`:

```sh
npx @pnyx/cli new my-talk --template transitions --title "My talk"
```

To use the template from any folder, copy this folder to `~/.config/pnyx/templates/transitions` first. The new deck holds the layouts, icons, script, stylesheet, theme and pictures. Open it with `npx @pnyx/cli dev` and press the right arrow.

## Change the topic in three steps

1. Write the words in `deck.md`. Every slide is `::: custom` with a `layout:` and a `data:` block. The fields of each layout are below.
2. Swap the pictures. Put your own into `assets/`, or edit `tools/backgrounds.json` and run `python3 tools/make-backgrounds.py tools/backgrounds.json assets`. Point each slide at a picture with `background: image:assets/name.jpg`.
3. Change the palette in `theme.pnyx` and in the block between `palette:start` and `palette:end` at the top of `custom.css`.

## Fields every layout has

| Field | Meaning |
| --- | --- |
| `transition` | How this slide arrives. One of the names below. Missing means `fade`. The first slide ignores it. |
| `chapter` | The label in the chip at the top right. It rolls to the new text when the chapter changes. |
| `tone` | `light`, `dark` or `cool`. Each layout has a default. |

The picture of a slide is its `background`, a look field of pnyx. Text fields take `*word*` for italic. Colours in `veil` fields are an `r, g, b` triplet such as `"66, 26, 12"`.

## Layouts

| Layout | Fields |
| --- | --- |
| `panel` | `kicker`, `heading` (lines), `size` (`xl`, `lg`, `l`, `sm`), `lead`, `rule`, `statValue` and `statText`, `items` (each `title`, `text`, one per build step), `button` and `action` (`home` or empty) and `footnote`, `side` (`right`), `width` (`44`, `48`, `50`, `56`), `glass`, `sun`. |
| `figure` | `kicker`, `number`, `numberSmall`, `lead`, `dotsOn`, `dotsTotal`, `caption`. The block of dots is shared with the morph transition. |
| `bars` | `kicker`, `heading`, `lead`, `bars` (up to three, each `value`, `prefix`, `suffix`, `caption`, `captionB`, `level` in percent, `tone` `ink`, `deep`, `accent` or `gold`, `share`). A bar with `share` is the shared block. |
| `chapter` | `kicker`, `numeral`, `heading`, `subtitle` (lines), `lead`, `icon`, `iconPos` (`bl` or `tr`), `veilLeft`, `veilVertical` or `veilSide`, `high`, `ripples`. The icon is the focal point of the zoom transition. |
| `cards` | `kicker`, `heading`, `veilVertical`, `cards` (up to four, each `icon`, `title`, `text`, one per build step). |
| `feature` | `kicker`, `number`, `numberSuffix`, `subtitle`, `lead`, `listTitle`, `tiles` (up to four, each `icon`, `title`, `text`, one per build step). |
| `orbit` | `kicker`, `heading`, `lead`, `note`, `centerIcon`, `centerLabel`, `ring1Label`, `ring1` and `ring2Label`, `ring2` (up to six items each, `icon` and `label`). Each ring is a build step. |
| `columns` | `kicker`, `heading`, `veilSide`, `numerals` (`roman` or `arabic`), `columns` (up to four, each `title`, `text`, one per build step). |
| `layers` | `kicker`, `heading`, `lead`, `icon`. Four ridges and two mists with depth classes `d35` to `d140`. They move at their own speed in the parallax transition. |
| `statement` | `kicker`, `heading`, `lead`. A dot ends the last line and is the shared element of the dot transition. |

The limits of every field are in `layouts/<name>/layout.pnyx`. `pnyx lint` is not useful here, see the top of this page.

## Transitions

| Name | What it looks like | Needs |
| --- | --- | --- |
| `iris` | A circle opens from the sun and reveals the next slide, ringed by two thin lines. | The sun of a `panel` is used when present. |
| `morph` | A shared block flies from its place on one slide to its place on the next. | `tx-block` on both slides: the `figure` block or a `bars` bar with `share`. |
| `split` | The slide breaks along a diagonal seam and the two halves slide away. | |
| `tiles` | A grid of tiles grows over the slide in a diagonal wave. | |
| `liquid` | Water rises over the slide with a foam line, and the old text wobbles under the surface. | |
| `zoom` | The camera dives through an icon and the next slide opens inside it. | `tx-focal`, set on the icon of a `chapter`. |
| `cube` | The two slides are faces of a cube that turns. | |
| `lines` | Text lines slide out through their masks, a slanted wipe brings the next slide, and its lines rise in. | |
| `flip` | The slide turns over like a card, with a thin edge visible mid-way. | |
| `blinds` | Vertical slats open one after the other. | |
| `parallax` | The camera moves sideways and layers slide at different speeds. | Depth classes of the `layers` layout. |
| `curl` | The right page of a book turns over the spine. | |
| `dot` | A dot flies along an arc and grows into the sun of the next slide. | `tx-sun` on both slides: the end of a `statement` and the sun of a `panel`. |
| `push` | The next slide pushes the current one aside. | |
| `fade` | A cross-fade with a slow settle. A jump over several slides always uses it. | |

A name that does not exist, or a `morph` or `dot` without its shared elements, falls back to `fade`. Every transition is a function of its progress, so a move can be reversed halfway with the opposite key or cut short by the next key. Moves are never dropped.

## Keys and addresses

The keys, the overview (`G`), the speaker page (`S`), the address (`#3`, `#3.2`, `?step=2`), swipes and export are pnyx's. See the [keyboard reference](../../../docs/reference/keyboard.md). The script adds `P` to pause the ambient motion.

With `?static`, `?print` or reduced motion the script does nothing and every slide shows complete and still.

## Icons

`icons/` holds 45 line icons that draw themselves: `sun`, `moon`, `drop`, `rain`, `leaf`, `sprout`, `tree`, `trees`, `mountain`, `home`, `school`, `shop`, `briefcase`, `cross`, `book`, `wind`, `thermometer`, `bike`, `bench`, `play`, `heart`, `star`, `cup`, `bean`, `cherry`, `flame`, `mill`, `kettle`, `scale`, `bag`, `ship`, `birds`, `clock`, `pin`, `people`, `note`, `globe`, `spark`, `gear`, `bulb`, `mail`, `check`, `arrow`, `layers` and `wave`. Add one as `icons/name.svg` with a 48 by 48 view box and `class="sdraw" pathLength="1"` on each path.

## Pictures

The pictures behind the slides are 1920 pixel wide JPEG files made by `tools/make-backgrounds.py`. It needs only Pillow. Its recipes are `mesh`, `hills`, `skyline`, `grid`, `mist`, `rays`, `bokeh`, `waves` and `paper`, each with a palette, a seed and a grain. The header of the script lists the colours each one takes.

## Add a transition

Add an entry to `TR` in `scripts/transitions.js`: `dur` in milliseconds, `enterAt` (the progress at which the new slide's text starts to arrive), `setup(ctx)` and `render(ctx, t)`. Render is called with `t` from 0 to 1 and must draw the same picture for the same `t`, so moves can run backwards. `ctx.S(element, styles)` sets styles that are put back at the end of the move.
