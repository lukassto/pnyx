# Licensing

pnyx is open source under the MIT License. It is free for everyone, companies included. This page explains why and what the pnyx mark is.

## What is the model?

- **Licence:** the [MIT License](../../LICENSE). Use, change and share pnyx for any purpose, at home or at work. Keep the licence text and the copyright line with copies.
- **The pnyx mark:** builds carry a small pnyx mark by default. Anyone switches it off with `watermark: false` or `--no-watermark`, see [support pnyx](../how-to/support-pnyx.md).
- **No trademark claim:** pnyx is a project, not a brand. The licence grants no trademark rights and none are asserted.

The decisions are [ADR 0034](../adr/0034-mit-licence.md) and [ADR 0047](../adr/0047-free-watermark-switch.md).

## Why MIT?

It is short, everyone knows it, and it asks for almost nothing. Companies accept it without a legal review, and tools and registries understand it. It has no patent clause, which is fine for a tool of this size.

## Who owns the decks I make?

You do. The licence applies to the software, not to your content. Decks, themes, templates, images and text are yours.

## What to expect from the pnyx mark

Every slide carries a small pnyx mark, the logo with the wordmark under it, in the bottom right corner. It is on by default and appears in `index.html`, `notes.html`, print, PNG and PDF.

- Switch it off with `watermark: false` (render options and `pnyx.config.yaml`) or `pnyx build --no-watermark`. No key, no file and no agreement are needed.
- The output is static HTML and the source is readable, so anyone can also fork pnyx and change the mark in their own copy. The MIT licence allows modified copies.
- Nothing is monitored and nothing is enforced. pnyx sends nothing anywhere.
- Author CSS cannot hide the mark by accident (the scoper and the sanitizer refuse selectors that name it, the mark has inline `!important` styles). This keeps the layout as designed. It is not tamper resistance.


## Identification

SPDX headers and a `REUSE.toml` in the source say what every file is. A pinned hash of the licence text means a changed licence text fails the build. Every page has `<meta name="generator">` with the tool name and version. These are labels, not security measures. Nothing is sent anywhere.

## Contributions

Contributions come under the MIT licence. There is no CLA and no sign-off. See [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Third-party notices

Dependencies, fonts and icons keep their own licences. They are not covered by the pnyx licence. [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) lists the fonts and icons, and `pnpm-lock.yaml` lists the dependencies. Only MIT, ISC, BSD, Apache-2.0 and, for fonts, OFL components may enter a published package. A copyleft dependency (GPL, AGPL, LGPL, MPL in a shipped package, SSPL, EUPL) is a release blocker. Check with `pnpm --filter <package> licenses list --prod` before every release. The only MPL-2.0 package (`lightningcss`) belongs to the site build tooling and is not shipped.

## Clean-room rule

Never copy code or data from projects under a copyleft, source-available or unknown licence into this repository, and never translate their code. Behaviour and public documentation may inform what pnyx does. Ideas are free, text is not. Code from permissive projects needs its notice in `THIRD_PARTY_NOTICES.md`. Example decks use content written for this repository.
