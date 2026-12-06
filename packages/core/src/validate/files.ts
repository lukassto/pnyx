// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { mapZodIssues } from '../issues/from-zod';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { LayoutDefSchema } from '../schema/layout-def';
import type { LayoutDef } from '../schema/layout-def';
import { TemplateSchema } from '../schema/template';
import type { Template } from '../schema/template';
import { ThemeSchema } from '../schema/theme';
import type { Theme } from '../schema/theme';

/** Validates a parsed theme.pnyx value. */
export function validateTheme(raw: unknown): Result<Theme> {
  const parsed = ThemeSchema.safeParse(raw);
  return parsed.success
    ? ok(parsed.data)
    : fail(mapZodIssues(parsed.error.issues, { root: raw }, []));
}

/** Validates a parsed template.pnyx value. */
export function validateTemplate(raw: unknown): Result<Template> {
  const parsed = TemplateSchema.safeParse(raw);
  return parsed.success
    ? ok(parsed.data)
    : fail(mapZodIssues(parsed.error.issues, { root: raw }, []));
}

/** Validates a parsed `layouts/<name>/layout.pnyx` value. */
export function validateLayoutDef(raw: unknown): Result<LayoutDef> {
  const parsed = LayoutDefSchema.safeParse(raw);
  return parsed.success
    ? ok(parsed.data)
    : fail(mapZodIssues(parsed.error.issues, { root: raw }, []));
}
