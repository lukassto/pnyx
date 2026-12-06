# Security policy

## Reporting a vulnerability

Please use GitHub private vulnerability reporting: open the Security tab of https://github.com/lukassto/pnyx and choose "Report a vulnerability". Do not open a public issue and do not send reports by email.

We aim to acknowledge reports within 3 working days and to give a first assessment within 10.

## What counts

- A deck, theme, template or MCP input that makes the rendered HTML run script the author did not write, or load a resource from outside the deck folder.
- A path escape: the CLI or the MCP server reading or writing outside the project root or workspace root.
- A way for a web page to reach `pnyx serve` without its token, or from another origin.
- A problem in a published package: unexpected files, a missing or invalid provenance statement, a compromised release.

Layout defects and ordinary bugs are not vulnerabilities. Please use the issue forms for those.

## Official channels

pnyx is published only in these places:

- Source and releases: https://github.com/lukassto/pnyx
- Packages: the `@pnyx` scope on npm, for example https://www.npmjs.com/package/@pnyx/cli

We never ask for a token, a password or a private key. If a package under a similar name claims to be pnyx, do not install it and tell us through private reporting.

## Telemetry

pnyx has no telemetry. Neither the CLI, the MCP server nor a generated deck sends data anywhere on its own. The [threat model](docs/explanation/threat-model.md) lists the trust boundaries.

## What we do not claim

Safe rendering limits what a deck can do. It does not make the content of a deck true. The [safe rendering decision](docs/adr/0009-safe-rendering.md) lists what is covered.

## Supported versions

Until 1.0, only the latest release is supported.
