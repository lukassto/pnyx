# 0004: Theming through CSS variables

Status: Accepted

## Context

Decks must look good out of the box, support a brand, and stay safe. Free-form CSS from a theme file would put arbitrary strings into a style element.

## Decision

A `theme.pnyx` holds validated tokens: colors including a dark variant, font files that are embedded and not loaded from a CDN, scale, radius, brand logo and footer, and per-layout options. The theme compiler turns them into CSS custom properties with the prefix `--pnx-`. Every value is validated by type, so no raw string reaches a style element. Templates are folders with a `template.pnyx`, a starting deck, a theme and assets.

## Consequences

- Built-in themes are data and can be added without touching renderers.
- Decks work offline because fonts are embedded.
- Themes cannot do everything CSS can. The token set grows through ADRs and schema changes.
