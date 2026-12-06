// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { ServeDeps } from '../../ports';
import type { Found } from '../scan';

type CheckStatus = 'ok' | 'info' | 'warn' | 'fail';

export interface CheckOutput {
  readonly status: CheckStatus;
  readonly detail: string;
  /** What to do, shown for warn and fail. */
  readonly fix?: string;
}

export interface Check extends CheckOutput {
  readonly id: string;
  readonly ms?: number;
}

type Group = 'environment' | 'project' | 'install' | 'agents' | 'optional';

/** What a check may look at. Everything is read-only. */
export interface Ctx {
  readonly deps: Pick<
    ServeDeps,
    'fs' | 'system' | 'browser' | 'pdf' | 'clock' | 'registry' | 'agents'
  >;
  readonly version: string;
  /** The config file that was found, relative to the project root. */
  readonly configFile: string | undefined;
  readonly files: readonly Found[];
  readonly watermark: boolean;
  readonly lan: boolean;
  readonly output: string;
}

export interface CheckDef {
  readonly id: string;
  readonly group: Group;
  /** One sentence for the generated reference: what the check looks at. */
  readonly summary: string;
  /** The statuses it can give, for the reference. */
  readonly results: string;
  run(ctx: Ctx): Promise<CheckOutput>;
}

/** A passing check, with an optional detail line. */
export const ok = (detail = ''): CheckOutput => ({ status: 'ok', detail });
export const info = (detail: string): CheckOutput => ({ status: 'info', detail });
export const warn = (detail: string, fix: string): CheckOutput => ({ status: 'warn', detail, fix });
export const bad = (detail: string, fix: string): CheckOutput => ({ status: 'fail', detail, fix });
