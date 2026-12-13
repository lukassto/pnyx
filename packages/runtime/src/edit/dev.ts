// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { NOTES } from '../config/notes';
import type { Env } from '../dom/env';
import type { EditJob, EditResult } from '../logic/edit';
import type { MarksFile } from '../logic/marks-export';
import type { LayoutFiles } from '../logic/layout-files';
import { findDevScript } from '../notes/host';
import { createLayoutFilesClient } from './layout-files';

/** The `pnyx dev` server endpoints for reading and saving source text. */
export interface Dev {
  /** The source text of a field and its hash, or null when the server cannot give it. */
  read(slideId: string, field: 'notes'): Promise<{ text: string; hash: string } | null>;
  send(job: EditJob, baseHash: string | null): Promise<EditResult>;
  /** Write `<deck>.pnyx-marks.json`. False when the server has no marks endpoint or refused. */
  postMarks(file: MarksFile): Promise<boolean>;
  readonly hasMarks: boolean;
  /** The presenter layout files, or null when the server has no layout endpoint. */
  readonly layouts?: LayoutFiles | null;
}

interface Capabilities {
  readonly edit?: unknown;
  readonly marks?: unknown;
  readonly layouts?: unknown;
}

const asPath = (v: unknown): string | null =>
  typeof v === 'string' && v.startsWith('/') ? v : null;

/** The server's answer about its endpoints, or null when the script is cross-origin or the call fails. */
async function fetchCapabilities(env: Env, scriptSrc: string): Promise<Capabilities | null> {
  const { win, http } = env;
  if (!http) return null;
  try {
    const url = new URL(scriptSrc.replace(/edit\.js$/, NOTES.dev.capabilities), win.location.href);
    if (url.origin !== win.location.origin) return null;
    const res = await http(url.href, { headers: { Accept: 'application/json' } });
    return res.ok ? ((await res.json()) as Capabilities) : null;
  } catch {
    return null;
  }
}

/** Maps a failed save to the failure kind the edit queue understands. */
function failureKind(status: number): 'stale' | 'auth' | 'invalid' | 'network' {
  if (status === 409) return 'stale';
  if (status === 401 || status === 403) return 'auth';
  return status < 500 ? 'invalid' : 'network';
}

/**
 * Detects `pnyx dev`. The dev server injects a live-reload script, which is the only hint on the
 * page, and serves this bundle next to it. Static builds have none, so they never make a request.
 * The endpoints come from the server's own answer, so a production bundle carries no write path.
 */
export async function detectDev(env: Env, hashToken: string | null): Promise<Dev | null> {
  const { win, http } = env;
  const src = findDevScript(env);
  if (!http || src === null) return null;
  const caps = await fetchCapabilities(env, src);
  const edit = asPath(caps?.edit);
  if (edit === null) return null;
  const marks = asPath(caps?.marks);
  const layouts = asPath(caps?.layouts);
  // The server never sends the token over HTTP. It comes from the address fragment of the printed link.
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(hashToken === null ? {} : { Authorization: `Bearer ${hashToken}` }),
  };
  const call = async (path: string, init: RequestInit): Promise<Response | null> => {
    try {
      return await http(new URL(path, win.location.href).href, { ...init, headers });
    } catch {
      return null;
    }
  };
  return {
    hasMarks: marks !== null,
    layouts: layouts === null ? null : createLayoutFilesClient(call, layouts),
    read: async (slideId, field) => {
      const res = await call(`${edit}?${new URLSearchParams({ slideId, field })}`, {
        method: 'GET',
      });
      if (!res?.ok) return null;
      const body = (await res.json()) as { text?: unknown; baseHash?: unknown };
      return typeof body.text === 'string' && typeof body.baseHash === 'string'
        ? { text: body.text, hash: body.baseHash }
        : null;
    },
    send: async (job, baseHash) => {
      const res = await call(edit, { method: 'POST', body: JSON.stringify({ ...job, baseHash }) });
      if (!res) return { ok: false, kind: 'network' };
      if (!res.ok) return { ok: false, kind: failureKind(res.status) };
      const body = (await res.json().catch(() => ({}))) as { baseHash?: unknown };
      return {
        ok: true,
        baseHash: typeof body.baseHash === 'string' ? body.baseHash : (baseHash ?? ''),
      };
    },
    postMarks: async (file) => {
      if (marks === null) return false;
      return (await call(marks, { method: 'POST', body: JSON.stringify(file) }))?.ok === true;
    },
  };
}
