# Stage shape

A deck fills the browser window by default (`aspect: fill`): the stage is the window, text is sized for a screen. `16:9`, `16:10` and `4:3` are a fixed frame for older projectors or fixed-format exports.

- Leave `aspect` out. Set `aspect: 4:3`, `16:10` or `16:9` only when the person names an older projector or a fixed format.
- For a large room set `density: roomy` or `typeScale: 1.3` in the frontmatter. `density: compact` makes a dense screen denser. The limits and layouts are the same for every setting.
- Exports (`pnyx render`, `pnyx export pdf`, `pnyx export png`) use a 2560 x 1440 window unless `--size` names another one (`w,h` for the exports, `WxH` for `pnyx render`). Render at the size the person will present at when it matters, such as `--size 3440,1440`.
- `pnyx lint --json` measures a `fill` deck at 1440 x 900, 1728 x 1117, 2560 x 1440, 3440 x 1440 and 390 x 844. A finding with `viewports` names where it shows up. Fix it like any other finding.
- A custom layout sizes itself with `%`, `fr` and flex, caps running text with `max-width`, and uses `--pnx-stage-w`, `--pnx-stage-h` or `--pnx-u` for sizes that follow the slide. Never `vw` or `vh`.
