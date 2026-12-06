// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Problem, Res } from '../errors';
import { createZip } from '../export/zip';
import type { ZipEntry } from '../export/zip';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { buildCore } from './build-core';
import type { BuildRequest } from './build-core';
import type { FileEntry } from './fs-util';

export interface BundleRequest extends Omit<BuildRequest, 'singleFile'> {
  readonly file: string;
}

export interface BundleOutput {
  readonly file: string;
  readonly files: readonly FileEntry[];
  readonly bytes: number;
  readonly warnings: readonly Problem[];
}

/**
 * A zip of the built deck folder: index.html, notes.html and the files they use. It opens from
 * file:// after unzipping. Needs no browser. Unlike `build --single-file`, it keeps the files apart.
 */
export async function exportBundleService(
  deps: ServiceDeps,
  input: BundleRequest,
): Promise<Res<BundleOutput>> {
  const built = await buildCore(deps, { ...input, singleFile: false });
  if (!built.ok) return built;
  const entries: ZipEntry[] = [];
  for (const file of built.value.files) {
    const bytes = await deps.fs.readBytes(join(built.value.output, file.path));
    if (!bytes.ok) return bytes;
    entries.push({ path: file.path, data: bytes.value });
  }
  if (entries.length === 0) return failWith('E_CLI_BUNDLE_EMPTY');
  // The deck page first, so a viewer that lists the archive shows the entry point at the top.
  entries.sort(
    (a, b) =>
      Number(b.path === APP_DEFAULTS.files.page) - Number(a.path === APP_DEFAULTS.files.page),
  );
  const zip = createZip(entries, deps.clock.now());
  const written = await deps.fs.writeBytes(input.file, zip);
  if (!written.ok) return written;
  return ok({
    file: input.file,
    files: entries.map((e) => ({ path: e.path, bytes: e.data.length })),
    bytes: zip.length,
    warnings: built.value.warnings,
  });
}
