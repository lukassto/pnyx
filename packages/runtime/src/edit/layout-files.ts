// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { type LayoutFiles, failureOf, readFileList } from '../logic/layout-files';

/** Sends one request to the dev server with the token; null when the network failed. */
export type DevCall = (path: string, init: RequestInit) => Promise<Response | null>;

/** The client of `/__pnyx/layouts`, at the path the server named in its capabilities. */
export function createLayoutFilesClient(call: DevCall, path: string): LayoutFiles {
  return {
    list: async () => {
      const res = await call(path, { method: 'GET' });
      if (!res?.ok) return null;
      return readFileList(await res.json().catch(() => null));
    },
    change: async (c) => {
      const res = await call(path, { method: 'POST', body: JSON.stringify(c) });
      if (!res) return { ok: false, kind: 'network' };
      return res.ok ? { ok: true } : { ok: false, kind: failureOf(res.status) };
    },
  };
}
