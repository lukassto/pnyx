# 0053: Charts in pure SVG

Status: Accepted

## Context

Decks need numbers shown as pictures. A chart library would add a runtime dependency to render and a script to every deck. Presentation tools that handle charts well (Keynote, the Economist and FT style guides, Datawrapper) agree on a short list of rules for projection: label the marks directly instead of using a legend, use one accent for the point that matters and a muted colour for the rest, start bars at zero, use tabular numerals, no 3D, and no text under about 24 px on a 1920 px stage.

## Decision

- A `chart` slide has `kind` (`bar`, `line`, `donut`), `labels` and `series`, up to 12 labels and 5 series. The limits are in `DEFAULTS.visuals.chart`. Bars hold at most 24 marks and start at zero, so negative bar values are an error. A donut has one series and at most 8 segments.
- The renderer draws plain SVG with theme tokens. No script and no dependency. Bars and donut arcs are stroked lines and paths, so the existing `draw-svg` entrance preset draws them. Output is rounded to one decimal and has no ids or random values, so two runs give identical bytes.
- Labels sit on the marks: values above bars, series names at the end of lines, name and share beside donut segments. Several grouped bars use a small swatch row, the one place that is a legend, because bars have no end to carry a name.
- The SVG has a `<title>` and a `<desc>` that lists every value and the highest one, in the deck language.
- Values are numbers or plain decimal strings. YAML 1.2 keeps `2024` a number, so labels may be numbers. Anything else, such as `"1,200"` or `"12%"`, is an error that tells the author to use `unit`.
- Lint measures SVG text. The drawing's `<text>` elements count as captions, with their font size multiplied by the scale of the viewBox, so the minimum size, contrast and overlap rules apply. The text-hiding probe of the contrast rule also hides SVG fill. A new `graphics` box (the bounding box of the marks) feeds the fill and safe-area rules.

## Consequences

- Chart text is 26 to 32 px at the 16:9 stage. On 4:3 the viewBox is taller, the scale stays 1.
- A chart is not interactive and has no tooltips. That is on purpose: a slide is a picture.
