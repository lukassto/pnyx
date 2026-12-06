# 0061: Quiet deck controls

Status: Accepted

Related: Extends [0039](0039-presenter-ux-marks-views-settings-editing.md) and [0058](0058-yaml-config-for-environment-and-design-values.md).

## Context

A deck shown to an audience (projector, shared window, the window of `pnyx present`) carried a pill with the view switch, the slide counter and three buttons. It showed words like "Presenter" in front of the audience until the first idle timeout, and again on every mouse move.

## Decision

- The controls are hidden by default. The pointer entering a corner zone (8 percent of the window, in `config/defaults.yaml`) shows a faint three-dot handle. Hovering it opens the controls. They hide 2.5 seconds after the pointer left. A touch tap in the zone toggles them and does not turn the slide. Keyboard focus in the controls (`:focus-visible`) opens them, so access never needs a mouse. The hidden controls stay in the tab order and keep their shortcuts.
- The corner is the one opposite the pnyx mark, the same rule the stylesheet used for the controls before.
- The existing setting `chromeHide` is extended, not duplicated: new value `corner` (default) next to `2`, `3`, `5` (show on movement, hide after that rest) and `never` (always shown, the old "never hide"). The deck reads it from storage like the other deck-side settings.
- The show and hide state is a pure module (`logic/reveal.ts`) driven by an injected clock. `deck/corner.ts` only wires events and writes `data-pnx-reveal`. The stylesheet decides with `data-pnx-controls`. Reduced motion and printing already switch transitions and the chrome off.

## Size

The deck bundle grows by about 640 bytes gzip (corner wiring and state logic). No equal saving existed in the touched code, so the deck budget rises from 20 kB to 20.7 kB in `.size-limit.json`, `size.test.ts` and the runtime contract, the smallest step above the measured 20.64 kB. The corner rules add about 0.7 kB of stylesheet. After the merge of the speaker CSS fixes this puts `CHROME_CSS` at 9 008 bytes gzip, so its budget rises from 9 kB to 9.2 kB (the hairline rules of the fractional-scale fix, merged afterwards, bring the measured size to 9 108 bytes), and the render size report allows a theme stylesheet below 81 KB instead of 80 KB (two themes rounded to 80). The owner can reverse the raises by dropping the touch and focus paths.

## Consequences

Existing users with a stored `chromeHide` value keep it. E2E specs that clicked the hidden pill press Tab first.
