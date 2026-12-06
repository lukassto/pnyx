# Third-party notices

pnyx itself is open source under the MIT License (see [LICENSE](LICENSE)). Third-party components are not covered by that licence: every dependency, font and icon keeps its own licence, and the notices below and in `pnpm-lock.yaml` apply to it. Only components under permissive licences (MIT, ISC, BSD, Apache-2.0, OFL for fonts) may enter the published packages. Copyleft and source-available licences are refused, and a copyleft dependency is a release blocker. The rules are in [licensing](docs/explanation/licensing.md#third-party-notices).

pnyx embeds fonts into the HTML it produces, so their licenses apply to the output. Each font ships under the SIL Open Font License 1.1 (OFL), which allows embedding and redistribution with the license text.

| Font | Used by theme | License |
| --- | --- | --- |
| Geist, Geist Mono | cyan-mint (both), mono-bw (Geist Mono) | OFL 1.1 |
| Inter | clean-light, mono-bw | OFL 1.1 |
| JetBrains Mono | mono-terminal, code in clean-light and bold-gradient | OFL 1.1 |
| Source Serif 4, Source Sans 3, Source Code Pro | warm-editorial | OFL 1.1 |
| Space Grotesk | bold-gradient | OFL 1.1 |
| Manrope | Cyrillic fallback of bold-gradient | OFL 1.1 |

The font files are variable fonts from the Google Fonts repository, subset to Latin, Latin Extended-A, punctuation and Cyrillic by `packages/render/scripts/build-fonts.py`. The subset keeps the name table with the license and copyright notices of the original font. The full license text of each font is in `packages/render/fonts/licenses`, and the sizes are in the [themes reference](docs/reference/themes.md#fonts).

Icons: `packages/render/src/icons/data/lucide.ts` embeds a subset of [Lucide](https://lucide.dev) (lucide-static 0.469.0), licensed under the ISC License. Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies. See [ADR 0031](docs/adr/0031-bundled-icon-set.md).

The QR encoder, the SHA-256 function and the highlight token mapping are written for this repository. Syntax highlighting at build time uses Shiki (MIT) with its JavaScript regex engine and TextMate grammars (mostly MIT), see [ADR 0022](docs/adr/0022-highlighting-port.md).

Runtime and development dependencies are listed in `pnpm-lock.yaml` with their own licenses. Production dependencies are limited to MIT, ISC, BSD and Apache-2.0 licenses. Checked on 2026-12-02 with `pnpm licenses list --prod` per package: no copyleft dependency is shipped. The only copyleft-family licence in the whole tree is MPL-2.0 (`lightningcss`, pulled in by the site build tooling, not shipped in any package).
