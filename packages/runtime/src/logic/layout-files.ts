// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Where a presenter layout file lives: the per-user folder, or the folder of this deck project. */
export type FileScope = 'user' | 'project';

/** One readable layout file as the dev server lists it: the payload of its `.pnyx` container. */
interface LayoutFileItem {
  readonly scope: FileScope;
  readonly file: string;
  readonly layout: Readonly<Record<string, unknown>>;
}

/** The answer of `GET /__pnyx/layouts`. */
export interface LayoutFileList {
  /** The folders as shown to the presenter; `user` is null when the machine has no home folder. */
  readonly dirs: { readonly user: string | null; readonly project: string };
  readonly items: readonly LayoutFileItem[];
  /** Files that are there but could not be read, with the error code. */
  readonly invalid: readonly {
    readonly scope: FileScope;
    readonly file: string;
    readonly code: string;
  }[];
}

/** One change of `POST /__pnyx/layouts`. */
export type FileChange =
  | {
      readonly op: 'write';
      readonly scope: FileScope;
      readonly file: string;
      readonly layout: Readonly<Record<string, unknown>>;
      readonly replace?: boolean;
    }
  | { readonly op: 'rename'; readonly scope: FileScope; readonly file: string; readonly to: string }
  | {
      readonly op: 'move';
      readonly scope: FileScope;
      readonly file: string;
      readonly to: FileScope;
    }
  | { readonly op: 'delete'; readonly scope: FileScope; readonly file: string };

/** Why a change did not happen. */
export type FileFailure = 'exists' | 'missing' | 'invalid' | 'auth' | 'network';

/** The presenter layout files of `pnyx dev`. Only the editing bundle makes one. */
export interface LayoutFiles {
  /** Every file of both folders, or null when the server did not answer. */
  list(): Promise<LayoutFileList | null>;
  change(c: FileChange): Promise<{ ok: true } | { ok: false; kind: FileFailure }>;
}

const isRecord = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isScope = (x: unknown): x is FileScope => x === 'user' || x === 'project';

/** The list from the server's answer, checked field by field. Entries of another shape are left out. */
export function readFileList(raw: unknown): LayoutFileList | null {
  if (!isRecord(raw) || !isRecord(raw.dirs) || !Array.isArray(raw.items)) return null;
  const { user, project } = raw.dirs;
  if (typeof project !== 'string' || (user !== null && typeof user !== 'string')) return null;
  const items: LayoutFileItem[] = [];
  for (const it of raw.items as unknown[])
    if (isRecord(it) && isScope(it.scope) && typeof it.file === 'string' && isRecord(it.layout))
      items.push({ scope: it.scope, file: it.file, layout: it.layout });
  const invalid = Array.isArray(raw.invalid)
    ? (raw.invalid as unknown[]).flatMap((x) =>
        isRecord(x) && isScope(x.scope) && typeof x.file === 'string'
          ? [{ scope: x.scope, file: x.file, code: typeof x.code === 'string' ? x.code : '' }]
          : [],
      )
    : [];
  return { dirs: { user, project }, items, invalid };
}

/** The failure kind of an HTTP status of a change. */
export function failureOf(status: number): FileFailure {
  if (status === 409) return 'exists';
  if (status === 404) return 'missing';
  if (status === 401 || status === 403) return 'auth';
  return status < 500 ? 'invalid' : 'network';
}
