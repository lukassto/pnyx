// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Loads an optional package by name. The name is a variable so bundlers and type checkers leave it alone. */
export type Importer = (name: string) => Promise<unknown>;

export const defaultImporter: Importer = (name) => import(name) as Promise<unknown>;

export async function tryImport<T>(importer: Importer, name: string): Promise<T | undefined> {
  try {
    return (await importer(name)) as T;
  } catch {
    return undefined;
  }
}
