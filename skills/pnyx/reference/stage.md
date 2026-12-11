# Stage shape

A deck sits on a 16:9 stage unless the deck or the theme names another `aspect`: `16:9`, `16:10`, `4:3` or `fill`.

- Keep the shape of the theme. Set `aspect: fill` in the frontmatter only when the person wants the deck to fill the browser window, for example on a wide laptop screen or an ultra-wide monitor.
- `fill` takes the window's shape between 4:3 and 21:9. Text scales with the window height, and cards, columns and tables use the extra width. Write slides exactly as for 16:9: the limits and layouts are the same.
- Exports of a `fill` deck (`pnyx render`, `pnyx export pdf`, `pnyx export png`) are 1920 x 1080 unless `--size` names another window (`w,h` for the exports, `WxH` for `pnyx render`). Render at the size the person will present at when it matters, such as `--size 2560,1080`.
- `pnyx lint --json` measures a `fill` deck at 1920 x 1080, 1440 x 900 and 2560 x 1080. A finding with `viewports` names where it shows up. Fix it like any other finding.
- A custom layout sizes itself with `%`, `fr` and flex, caps text with `max-width`, and uses `--pnx-stage-w`, `--pnx-stage-h` or `--pnx-u` for sizes that follow the slide. Never `vw` or `vh`.
