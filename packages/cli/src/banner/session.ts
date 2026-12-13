// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { FsPort } from '@pnyx/app';
import { CLI_DEFAULTS } from '../config/defaults';
import type { SessionRecord } from './types';

type Env = (name: string) => string | undefined;

/** Variables that terminals set to one value per tab or pane. The first one that is set names the session. */
const SESSION_VARS = [
  'TERM_SESSION_ID',
  'ITERM_SESSION_ID',
  'WT_SESSION',
  'KITTY_WINDOW_ID',
  'WEZTERM_PANE',
  'TMUX_PANE',
  'ALACRITTY_WINDOW_ID',
  'VSCODE_GIT_IPC_HANDLE',
] as const;

/** FNV-1a, so the session id itself never lands on disk. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** The session of this terminal tab, or an empty key when the terminal names none. */
export function sessionKey(env: Env): string {
  for (const name of SESSION_VARS) {
    const value = env(name);
    if (value !== undefined && value !== '') return hash(`${name}=${value}`);
  }
  return '';
}

export interface SessionMemory {
  /** The last banner, or undefined without a state folder or a readable record. */
  read(): Promise<SessionRecord | undefined>;
  /** Remembers this banner. Failures are ignored: a banner is not worth an error. */
  write(record: SessionRecord): Promise<void>;
}

const isRecord = (v: unknown): v is SessionRecord =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as SessionRecord).key === 'string' &&
  typeof (v as SessionRecord).at === 'number';

/** Keeps the record of the last banner in the per-user state folder. */
export function createSessionMemory(fs: FsPort | undefined): SessionMemory {
  const file = CLI_DEFAULTS.banner.sessionFile;
  return {
    async read() {
      if (fs === undefined) return undefined;
      const text = await fs.readText(file).catch(() => undefined);
      if (text?.ok !== true) return undefined;
      try {
        const value: unknown = JSON.parse(text.value);
        return isRecord(value) ? value : undefined;
      } catch {
        return undefined;
      }
    },
    async write(record) {
      if (fs === undefined) return;
      try {
        await fs.writeText(file, `${JSON.stringify(record)}\n`);
      } catch {
        // Read-only home or a full disk: the next command shows the banner again, nothing more.
      }
    },
  };
}
