# Add animations

Motion should explain the order of ideas. Presets are declared as text and respect reduced motion.

## How do I animate a whole slide?

Use the `anim` and `build` fields. They work at every trust level.

```markdown
::: cards
title: Three ideas
anim: slide-right
build: items
:::
```

`anim` replaces the default `fade-up` of the slide. `anim: none` turns animation off. `build: items` reveals the animated elements after the first one on each key press. Write `_anim` or `_build` to apply to one slide only, otherwise the value holds for the following slides.

## Which presets exist?

| Preset | Effect |
| --- | --- |
| `fade-in`, `fade-up`, `slide-left`, `slide-right`, `slide-up`, `zoom`, `blur-in`, `pop` | Entrance with opacity, transform or filter. |
| `typewriter` | Types the text out. |
| `count-up` | Counts the first number in the text up, such as `92%`, from 0 or from `data-from`. `data-ease` is `linear`, `ease-in`, `ease-out` (default) or `ease-in-out`. |
| `draw-svg` | Draws the strokes of an SVG. |
| `stagger` | Children arrive one after the other. |
| `spotlight` | A soft light follows the pointer over the element. |
| `marquee` | Scrolls the content sideways in a loop. Repeat the content twice. |
| `parallax-tilt` | Tilts on hover. |

## How do I set the motion of the whole deck?

Give the theme a `motion` block. Every value replaces a default, and a slide's own `anim` and `transition` still win:

```yaml
motion:
  transition: slide
  enter: fade-up
  stagger: 90
  duration: 640
```

`transition` is `fade`, `slide`, `rise`, `zoom` or `none`; `slide` and `rise` run the other way when you go back. `enter` is the entrance preset of every layout element, `stagger` the spacing in ms (0 to 300, default 70) and `duration` the length in ms (150 to 1200). See the [theme schema](../reference/theme-schema.md#motion).

## How do I animate one card or one step?

Give the item an `animate` preset. It replaces the slide's `anim` and the theme's `enter` for that item only:

```markdown
::: cards
title: Three ideas
cards:
  - title: First
    text: Arrives like the others.
  - title: Second
    text: Pops in.
    animate: pop
:::
```

## How do I make a flow that lights up step by step?

A `steps` slide takes `flow`, `arrows`, `animate`, `drive`, `interval` and `repeat`:

```markdown
::: steps
title: The loop
steps:
  - title: Notice
  - title: Act
  - title: Reflect
  - title: Adjust
flow: cycle
animate: travel
drive: click
:::
```

`flow: cycle` puts the steps on a ring with arcs back to the first one. `animate: sequence` shows each step and then its arrow, `pulse` lights one step at a time, `travel` adds a dot that runs to the next step. With `drive: click` each key press lights the next step; with `drive: auto` the light moves every `interval` ms, `repeat: loop` starts over, and the light holds while the speaker timer is paused. Everything is CSS except the timer of `drive: auto`. The fields are in the [format reference](../reference/format.md#steps).

## How do I animate a single element?

In an `html` slide or a layout, add attributes: `data-anim="count-up"`, `data-delay="200"` (ms), `data-duration="1400"` (ms), `data-from="10"` and `data-ease="linear"` for `count-up`, `data-stagger="70"` and `data-trigger="enter"`, `build` or `hover`. `data-build="2"` shows the element at step 2.

## How do I add my own preset?

Give the theme pack or the project keyframes: `{ animations: { wobble: { keyframes: '0%{transform:rotate(-2deg)}100%{transform:none}' } } }`. Use opacity, transform and filter only. Use it as `data-anim="wobble"` or `anim: wobble`. A name that nothing defines gives `E_RENDER_ANIM_UNKNOWN`. A name counts as defined when a built-in preset, the theme, a layout or `custom.css` has a rule on `[data-anim="wobble"]` or keyframes with that name, so a preset written in `custom.css` does not warn. Keyframes in `custom.css` are renamed per file, and a theme or deck `data-duration` never replaces the one an element sets itself.

## What about transitions and reduced motion?

`transition` names how a slide comes on, per slide or for the following slides; the theme's `motion.transition` applies where no slide sets one:

| Transition | What it does |
| --- | --- |
| `fade` | Cross-fade. |
| `slide`, `rise` | The new slide comes in from the side or from below. |
| `slide-left`, `slide-right`, `slide-up`, `slide-down` | The same in one fixed direction. |
| `zoom` | A small zoom through. |
| `wipe` | The new slide is uncovered from one side while the old one moves away and darkens. |
| `iris` | A circle opens from the middle. |
| `diag` | A diagonal edge sweeps across. |
| `scan` | A bright edge scans from top to bottom. |
| `flip` | The slide turns over in 3D. |
| `glitch` | The new slide arrives in torn horizontal slices with a small jitter, while the old one shifts its hue and fades. |
| `morph` | A cross-fade in which scene nodes with the same `morph` id, or HTML elements with the same `data-morph` id, on both slides fly from one place to the other. |
| `none` | No transition. |

Every kind runs as a view transition of the browser with fixed keyframes, so it needs no script of the deck and works at `strict`. Going back plays it reversed. Where the browser has no view transitions, and inside frames, the slides cross-fade. Reduced motion turns every kind into a short cross-fade. Presets, builds and the moving light of a flow are off with `?static`, `?print` and when the system asks for reduced motion, which shows a complete still view: every step lit, every arrow drawn. View transitions are skipped inside iframes, see the [runtime contract](../reference/runtime-contract.md#view-transitions-in-frames).
