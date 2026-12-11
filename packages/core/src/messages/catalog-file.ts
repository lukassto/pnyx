// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { FileCode } from './codes';

/** Messages for the `.pnyx` data files. Texts use `{name}` placeholders. */
export const FILE_MESSAGES: Record<FileCode, MessageEntry> = {
  E_FILE_NOT_JSON: {
    message: 'The file is not valid JSON: {detail}.',
    fix: 'A .pnyx file starts with a header (a kind and a version), then the body. See docs/reference/pnyx-files.md.',
  },
  E_FILE_NOT_YAML: {
    message: 'The file is not valid YAML: {detail}.',
    fix: 'Fix the syntax at the line named above. A .pnyx file body is YAML 1.2, and JSON is valid YAML.',
  },
  E_FILE_HEADER_EXPECTED: {
    message: 'The file has no header, but a {kind} file starts with "pnyx: {kind}" and "v: 1".',
    fix: 'Add `pnyx: {kind}` and `v: 1` as the first two lines, or run `pnyx migrate --write`.',
  },
  E_FILE_KIND_MISMATCH: {
    message: 'The file is a "{found}" file, but a "{expected}" file is needed here.',
    fix: 'Change the header to `pnyx: {expected}`, or use the right file.',
  },
  E_FILE_HEADER_MISSING: {
    message: 'The file has no "pnyx" kind or no "v" version at the top.',
    fix: 'Start the file with { "pnyx": "<kind>", "v": 1 }.',
  },
  E_FILE_KIND_UNKNOWN: {
    message: 'The kind "{kind}" is not known. The kinds are {known}.',
    fix: 'Use one of the known kinds, or update pnyx if the file comes from a newer version.',
  },
  E_FILE_VERSION_UNSUPPORTED: {
    message: 'The {kind} file has version {found}, this pnyx reads up to {supported}.',
    fix: 'Update pnyx, or restore an older copy of the file.',
  },
  E_FILE_PAYLOAD_INVALID: {
    message: 'The {kind} file "{file}" is not valid at "{field}": {detail}.',
    fix: 'Fix the value. `pnyx schema {kind}` prints the JSON Schema of the kind.',
  },
};
