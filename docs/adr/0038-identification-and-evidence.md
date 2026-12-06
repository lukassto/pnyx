# 0038: Identification

Status: Accepted

Related: Amended by [ADR 0047](0047-free-watermark-switch.md).

## Context

Copies and forks of an open source project cannot be stopped. They can be made identifiable.

## Decision

1. SPDX headers (`SPDX-FileCopyrightText`, `SPDX-License-Identifier: MIT`) in files of the project, written and checked by `scripts/spdx.mjs`. `REUSE.toml` covers the other files and annotates vendored fonts and icons with their own licences.
2. The hash of the MIT text is pinned in `LICENSE.pin.json` (source URL and retrieval date) and tested.
3. Every page has `<meta name="generator">`, and `pnx-data.generator` holds the name and the version.
4. Release practice: signed tags, npm provenance, a Software Heritage archive with the SWHID in the release notes, optional OpenTimestamps. See [how releases work](../how-to/release.md#proving-where-a-release-came-from).

## Consequences

- These are labels, not security measures. Nothing is sent anywhere.
