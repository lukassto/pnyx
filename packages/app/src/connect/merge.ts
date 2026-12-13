// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServerSpec } from '../clients/types';
import type { ConfigTarget } from './config-targets';
import { mergeJson } from './merge-json';
import { mergeToml } from './merge-toml';
import type { MergeResult } from './merge-types';
import { mergeYaml } from './merge-yaml';

/** The text of an agent's config file with the pnyx entry merged in, or why that is not possible. */
export function mergeEntry(
  target: ConfigTarget,
  text: string | undefined,
  spec: ServerSpec,
): MergeResult {
  const value = target.value(spec);
  switch (target.format) {
    case 'json':
      return mergeJson(text, target.path, spec.name, value);
    case 'yaml':
      return mergeYaml(text, target.path, spec.name, value);
    case 'toml':
      return mergeToml(text, target.path, spec.name, value);
  }
}
