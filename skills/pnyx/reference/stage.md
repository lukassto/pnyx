# Stage shape

A deck fills the browser window by default (`aspect: fill`). The fixed shapes `16:9`, `16:10` and `4:3` are for older projectors and fixed-format exports.

- Leave `aspect` out. Set `aspect: 4:3`, `16:10` or `16:9` only when the person names an older projector or a fixed format.
- `fill` takes the window's shape between 4:3 and 21:9. Text scales with the window height, and cards, columns and tables use the extra width. The limits and layouts are the same for every shape.
- Exports (`pnyx render`, `pnyx export pdf`, `pnyx export png`) are 1920 x 1080 unless `--size` names another window (`w,h` for the exports, `WxH` for `pnyx render`). Render at the size the person will present at when it matters, such as `--size 2560,1080`.
- `pnyx lint --json` measures a `fill` deck at 1920 x 1080, 1440 x 900 and 2560 x 1080. A finding with `viewports` names where it shows up. Fix it like any other finding.
- A custom layout sizes itself with `%`, `fr` and flex, caps text with `max-width`, and uses `--pnx-stage-w`, `--pnx-stage-h` or `--pnx-u` for sizes that follow the slide. Never `vw` or `vh`.
