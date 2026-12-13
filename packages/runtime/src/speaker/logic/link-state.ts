// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LinkStatus } from '../../logic/link';

/** The five states of the connection chip. */
export type LinkState = 'on' | 'connecting' | 'sync' | 'off' | 'error';

/** What the chip state is computed from. */
export interface LinkFacts {
  readonly status: LinkStatus;
  /** Milliseconds since the session status last changed, or since a reconnect. */
  readonly sinceMs: number;
  /** Whether an audience page answered since the page opened. */
  readonly everSynced: boolean;
  /** Whether the audience page reports another slide than this page. */
  readonly behind: boolean;
  /** How long a search for the other page counts as connecting. */
  readonly graceMs: number;
}

/**
 * Live while an audience page answers, Out of sync when it shows another slide, Connecting for a
 * short while after the start or a reconnect, then Offline when no page ever answered and Error
 * when an answering page went silent.
 */
export function linkState(f: LinkFacts): LinkState {
  if (f.status === 'synced') return f.behind ? 'sync' : 'on';
  if (f.status === 'offline') return 'off';
  if (f.sinceMs < f.graceMs) return 'connecting';
  return f.everSynced ? 'error' : 'off';
}
