# 0016: Builds, animation triggers, transitions and activation hooks in the runtime

Status: Accepted

## Context

Decks need reveal steps, entrance animations and slide transitions, and a later feature will let extended decks add behaviour. The runtime must stay small and must respect reduced motion.

## Decision

- Builds are elements with `data-build="n"`. The runtime counts the highest n per slide, the step is part of the synced state, and the navigation reducer walks steps before slides.
- Animations are declared with `data-anim` (a preset name), `data-trigger` (`enter`, `build` or `hover`), and optional `data-delay`, `data-duration` and `data-stagger`. The runtime only sets `data-anim-run` and two custom properties. The keyframes live in the chrome stylesheet and use composited properties only.
- Transitions use `document.startViewTransition` when it exists, with `data-transition` on the target slide or the viewport (`fade`, `slide`, `zoom`, `none`). Without the API the slides cross-fade with CSS.
- `?static`, `?print` and `prefers-reduced-motion` skip animations and transitions.
- `window.pnyx.onSlideActivate(fn)` registers a hook that runs on every slide or step change. A throwing hook is caught. No custom script is loaded in this version.

## Consequences

- New presets are CSS only and need no runtime change.
- A later custom-module loader can use the hook registry without touching the deck code.
- Builds inside the speaker previews show the same step as the audience page.
