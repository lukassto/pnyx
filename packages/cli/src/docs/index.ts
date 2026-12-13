// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Entry point of the docs generator. `scripts/generate-docs.mjs` calls it on the built package.
import { generateJsonSchemas } from '@pnyx/core';
import { configJsonSchema } from '../config/schema';
import { renderCliReference } from './cli-reference';
import { renderDoctorChecks } from './doctor-reference';
import { renderSanitizerReference } from './sanitizer-reference';

export interface GeneratedDoc {
  /** Path from the repository root. */
  readonly path: string;
  readonly content: string;
}

export function generatedDocs(): GeneratedDoc[] {
  return [
    { path: 'docs/reference/cli.md', content: renderCliReference() },
    { path: 'docs/reference/doctor-checks.md', content: renderDoctorChecks() },
    { path: 'docs/reference/html-sanitizer.md', content: renderSanitizerReference() },
    {
      path: 'packages/cli/pnyx.config.schema.json',
      content: `${JSON.stringify(configJsonSchema(), null, 2)}\n`,
    },
    ...(
      [
        'marks',
        'session',
        'batch',
        'settings',
        'theme',
        'template',
        'layout',
        'presenter-layout',
      ] as const
    ).map((kind) => ({
      path: `packages/cli/schemas/${kind}.schema.json`,
      content: `${JSON.stringify(generateJsonSchemas()[kind], null, 2)}\n`,
    })),
  ];
}
