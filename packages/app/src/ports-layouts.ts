// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Res } from './errors';
import type { EditReply } from './ports-serve';

/** Where a presenter layout file lives: below the per-user config folder, or in the deck project. */
export type LayoutScope = 'user' | 'project';

/**
 * The two folders of presenter layout files. A file is named by its scope and a plain file name
 * (`talk.pnyx`), never by a path, so nothing outside the two folders can be named. Folders that do
 * not exist yet list as empty and are made by the first write.
 */
export interface LayoutFilesPort {
  /** Whether the scope has a folder: the user scope has none without a home or config folder. */
  has(scope: LayoutScope): boolean;
  /** The folder of a scope as shown to the presenter, with the home folder written as `~`. */
  where(scope: LayoutScope): string;
  /** Names of the files in the folder of a scope, sorted. Empty when the folder does not exist. */
  list(scope: LayoutScope): Promise<Res<readonly string[]>>;
  /** The text of a file. */
  read(scope: LayoutScope, file: string): Promise<Res<string>>;
  /** Writes a file beside the target and renames it, so a crash never leaves half a file. */
  write(scope: LayoutScope, file: string, text: string): Promise<Res<void>>;
  /** Whether a file exists. */
  exists(scope: LayoutScope, file: string): Promise<boolean>;
  /** Removes a file. */
  remove(scope: LayoutScope, file: string): Promise<Res<void>>;
}

/**
 * The presenter layout endpoint of the dev server, in the shapes of
 * docs/reference/runtime-contract.md. The server checks the token, the origin, the client address,
 * the size and the JSON syntax. Reading and checking the files lives behind this port.
 */
export interface LayoutHandlers {
  /** Every readable layout file of both scopes, and the files that could not be read. */
  list(): Promise<EditReply>;
  /** Writes, renames, moves or deletes one file. */
  change(body: unknown): Promise<EditReply>;
}
