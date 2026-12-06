# 0029: A logic-free template language for layouts

Status: Accepted

## Context

Agents and authors need to add layouts and restyle decks without writing code. Handlebars allows helpers and, through them, code execution. Mustache is logic-free but has no conditionals on its own. Liquid has filters and can be made to loop for a long time without limits.

## Decision

A small language in `packages/core/src/layout-lang`, in the spirit of Mustache:

- `{{field}}` escaped text, `{{{md field}}}` the inline markdown subset as safe HTML, `{{#each list}}`, `{{#if x}}`, `{{#unless x}}`, `{{else}}`, `{{icon "name"}}`, `{{asset "path"}}` and `{{> component key="v" other=field}}`. Inside `each`, `this`, `@index` and `@number` exist and outer fields stay visible.
- No expressions, no filters, no helpers, no user-defined functions. Paths are own properties only, so `constructor` and `__proto__` do not exist.
- Hard limits from `DEFAULTS.layoutLang`: source size, node count, block depth, loop passes, component depth and output size. A template that hits one fails with `E_TEMPLATE_LIMIT`, so every template ends.
- The renderer supplies a host port for markdown, icons, assets and components, and runs the output through the HTML sanitizer (ADR 0028).
- `<pnx-component name="x" prop="v" />` in a layout or an HTML block is rewritten to a component call before parsing.

## Consequences

- A layout is `layout.html`, `layout.css` and `layout.pnyx` and cannot run code at any trust level.
- Features such as sorting or arithmetic are not available. Put them in the data or move to the level `custom`.
- Property tests check that arbitrary templates terminate within the output limit and that data never becomes markup.
