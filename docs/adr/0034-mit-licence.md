# 0034: MIT licence

Status: Accepted

## Context

pnyx is a small tool that people should be able to use without reading a licence. It is a project, not a brand, and it asks contributors for nothing beyond the code.

## Decision

- The licence is MIT. `LICENSE` holds the text and the copyright line, `LICENSE.pin.json` pins its hash, and a test fails on any change.
- The SPDX id `MIT` is in `package.json`, the manifests, the skill and every source header. `scripts/spdx.mjs` checks the headers and `REUSE.toml` covers the other files.
- There is no trademark claim and no `TRADEMARK.md`. The licence grants no right to use the name to suggest endorsement.
- There is no CLA and no sign-off line. Contributions come under the MIT licence. Conventional Commits stay.
- Dependencies, fonts and icons keep their own licences, see `THIRD_PARTY_NOTICES.md`. Dependencies under Apache-2.0 stay allowed.
- The pnyx mark is on by default and anyone switches it off, see [0047](0047-free-watermark-switch.md).

## Consequences

- No patent grant from contributors, which is usual for a tool of this size.
- Forks may keep the name.
