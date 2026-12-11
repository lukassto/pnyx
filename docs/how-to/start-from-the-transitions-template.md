# Start from the transitions template

The transitions template is a project template for a deck whose slides each arrive in a different way: an iris from a sun, a cube, a page turn, water rising, a card flip and more. It is a normal pnyx deck, so notes, timing, the speaker page, the overview, sync and export all work. A script, ten layouts, 45 line icons and a stylesheet make the look and the motion.

## What do I get?

The folder `examples/templates/transitions` holds `template.pnyx` and a deck of 14 slides that explains itself. The slides use ten custom layouts (`panel`, `figure`, `bars`, `chapter`, `cards`, `feature`, `orbit`, `columns`, `layers` and `statement`). `scripts/transitions.js` draws 13 transitions that pnyx does not have and the parts that stay on screen while slides move: the brand chip, the chapter chip, the odometer and stretching progress bar, grain and a custom cursor. `examples/templates/samples/from-bean-to-cup` is a second deck made from the template with another topic, palette and set of pictures.

The deck needs `trust: custom`, because the script runs in the page. It cannot reach the network, see [trust levels](trust-levels.md#how-do-scripts-work-at-custom). The template turns the browser lint off in `pnyx.config.yaml`: full-bleed slides over pictures break the safe area and contrast rules on purpose.

## How do I start a deck?

Run `new` where `templatesDir` points at the template folder. The `examples/templates` folder of the repository does that, so from there:

```sh
npx @pnyx/cli new my-talk --template transitions --title "My talk"
```

Elsewhere, copy `examples/templates/transitions` to `~/.config/pnyx/templates/transitions` once, or to `./templates/transitions` in your project. `npx @pnyx/cli template list` shows it afterwards. Then `npx @pnyx/cli dev` in the new folder, and press the right arrow.

## How do I change the topic?

Three steps, each in one place:

1. Write the words in `deck.md`. Each slide is a `custom` slide with a `layout` and a `data` block, and the data names the transition: `transition: iris`.
2. Swap the pictures. Put your own into `assets/`, or edit `tools/backgrounds.json` and run `python3 tools/make-backgrounds.py tools/backgrounds.json assets`. A slide uses a picture with `background: image:assets/name.jpg`.
3. Change the colours in `theme.pnyx` and in the palette block at the top of `custom.css`.

The fields of every layout, the names of the transitions and what each looks like are in the [README of the template](../../examples/templates/transitions/README.md).

## What does pnyx do and what does the script do?

pnyx owns the keys, the build steps, the address, the overview, the speaker page, the pnyx mark, export, the pause and its own transitions (`slide`, `morph` and the rest, set with the `transition` look field, see [add animations](add-animations.md#what-about-transitions-and-reduced-motion)). The template uses `morph` and `slide` from pnyx. When pnyx moves to a slide that leaves the field at `fade`, it asks the browser for a view transition. The script takes that call over and draws the move named in the layout data, so each of its transitions is a function of its progress: a move can be reversed halfway by the opposite key or cut short by the next key, and no key press is dropped. A jump over several slides cross-fades.

Where pnyx does not play transitions, the script does nothing. That is the case with `?static`, `?print`, reduced motion and a deck inside a frame. The slides then show complete, and a framed deck changes slides with the cross-fade of pnyx.

## How do I add a transition?

Add an entry to `TR` in `scripts/transitions.js` with a duration, a `setup` and a `render` of the progress, as in the [README](../../examples/templates/transitions/README.md#add-a-transition), and name it in the data of a slide. The other transitions are examples to copy from.

See also [add animations](add-animations.md) for the presets and transitions that pnyx has built in, and [write a layout](write-a-layout.md) for the layout files.
