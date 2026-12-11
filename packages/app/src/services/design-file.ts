// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok, parsePnyxFile } from '@pnyx/core';
import type { DesignKind, LayoutDef, Template, Theme } from '@pnyx/core';
import { asProblems } from '../errors';
import type { Res } from '../errors';
import type { FsPort } from '../ports';

export interface DesignTypes {
  readonly theme: Theme;
  readonly template: Template;
  readonly layout: LayoutDef;
}

/** Reads and validates a design file: a `.pnyx` file with its header. */
export async function readDesign<K extends DesignKind>(
  fs: Pick<FsPort, 'readText'>,
  path: string,
  kind: K,
): Promise<Res<DesignTypes[K]>> {
  const text = await fs.readText(path);
  if (!text.ok) return text;
  const parsed = parsePnyxFile(text.value, kind, path);
  if (parsed.ok) return ok(parsed.value.payload as DesignTypes[K]);
  return fail(asProblems(parsed.error).map((p) => ({ ...p, file: p.file ?? path })));
}
