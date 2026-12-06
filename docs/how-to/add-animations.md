# Add animations

Motion should explain the order of ideas. Presets are declared as text and respect reduced motion.

## How do I animate a whole slide?

Use the `anim` and `build` fields. They work at every trust level.

```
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
| `count-up` | Counts the first number in the text up, such as `92%`. |
| `draw-svg` | Draws the strokes of an SVG. |
| `stagger` | Children arrive one after the other. |
| `spotlight` | A soft light follows the pointer over the element. |
| `marquee` | Scrolls the content sideways in a loop. Repeat the content twice. |
| `parallax-tilt` | Tilts on hover. |

## How do I animate a single element?

In an `html` slide or a layout, add attributes: `data-anim="count-up"`, `data-delay="200"` (ms), `data-duration="1400"` (ms), `data-stagger="70"` and `data-trigger="enter"`, `build` or `hover`. `data-build="2"` shows the element at step 2.

## How do I add my own preset?

Give the theme pack or the project keyframes: `{ animations: { wobble: { keyframes: '0%{transform:rotate(-2deg)}100%{transform:none}' } } }`. Use opacity, transform and filter only. Use it as `data-anim="wobble"` or `anim: wobble`. A name that nothing defines gives `E_RENDER_ANIM_UNKNOWN`. Keyframes in `custom.css` work too and are renamed per file.

## What about transitions and reduced motion?

`transition` takes `fade`, `slide-left`, `slide-right`, `slide-up`, `slide-down`, `zoom` or `none`, per slide or for the following slides. Presets, transitions and builds are off with `?static`, `?print` and when the system asks for reduced motion. View transitions are skipped inside iframes, see the [runtime contract](../reference/runtime-contract.md#view-transitions-in-frames).
