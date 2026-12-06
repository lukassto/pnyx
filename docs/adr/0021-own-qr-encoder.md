# 0021: Own QR encoder

Status: Accepted

## Context

QR slides need a code drawn at build time as SVG. Render has no runtime dependencies beyond core and the runtime package, and a QR library is a dependency that every user would carry for one slide type.

## Decision

`packages/render/src/qr` is a small own encoder: byte mode, error correction M with a fallback to L, versions 1 to 10 (up to 271 bytes), mask selection by the four standard penalty rules, written as SVG paths with `currentColor`. It is about 350 lines in six files. The tests check the block tables against the codeword totals of the standard, the Reed-Solomon example from the standard and a committed code that ZXing decodes.

Longer addresses get the warning `E_RENDER_QR_TOO_LONG` and the slide renders without a code.

## Consequences

- No dependency and no network. Output is deterministic.
- Only byte mode is implemented. Numeric and alphanumeric modes would save space for rare cases and are not needed for URLs.
- Larger versions need more table rows and the same code.
