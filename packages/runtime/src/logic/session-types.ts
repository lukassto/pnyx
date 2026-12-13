// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DrawCtx } from './session-draw';
import type { Clock } from '../types';
import type { LinkStatus } from './link';
import type { Nav, NavAction, NavLimits } from './nav';
import type { Look } from './look';
import type { Blackout, Mark, SyncState } from './state';
import type { Transport } from './transport';

interface PointerEvent_ {
  readonly on: boolean;
  readonly x: number;
  readonly y: number;
  readonly slide: number;
}

/** What a session tells its page: shared state changed, link status, ephemeral input. */
export type SessionEvent =
  | { readonly t: 'state' }
  | { readonly t: 'status'; readonly status: LinkStatus }
  | ({ readonly t: 'ptr' } & PointerEvent_)
  | ({ readonly t: 'cur' } & PointerEvent_)
  | { readonly t: 'look'; readonly look: Look }
  | {
      readonly t: 'draft';
      readonly on: boolean;
      readonly kind: 'pin' | 'box';
      readonly slide: number;
      readonly a: readonly [number, number];
      readonly b: readonly [number, number];
    }
  | {
      readonly t: 'live';
      readonly slide: number;
      readonly tool: 'pen' | 'highlighter';
      readonly color: number;
      readonly pts: readonly number[];
    };

/** What only the speaker page does with a session. */
export type SpeakerOps = Pick<
  Session,
  | 'addStroke'
  | 'addMark'
  | 'editMark'
  | 'removeMark'
  | 'restoreMarks'
  | 'erase'
  | 'undo'
  | 'redo'
  | 'timer'
  | 'clear'
  | 'pointer'
  | 'cursor'
  | 'look'
  | 'draft'
  | 'live'
>;

/** A session as the audience page uses it: no drawing, timer or pointer sending. */
export type PageSession = Omit<Session, keyof SpeakerOps>;

/** Ports and settings of a session. */
export interface SessionDeps {
  /**
   * Drawing operations. Only the speaker page passes them, so the deck bundle does not carry
   * stroke simplification, hit testing, undo history or unused no-op stubs.
   */
  readonly draw?: (ctx: DrawCtx) => SpeakerOps;
  readonly deckId: string;
  readonly id: string;
  readonly limits: NavLimits;
  readonly clock: Clock;
  readonly transports: readonly Transport[];
}

/** What a new mark carries. The number is chosen by the session when it is left out. */
export interface MarkDraft {
  readonly kind: 'pin' | 'box';
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
  readonly n?: number;
  readonly text?: string;
  readonly ref?: string;
  readonly done?: boolean;
}

type MarkPatch = Partial<Pick<Mark, 'text' | 'done'>>;

/** One page of a deck: shared state, navigation, drawing and the links to the other pages. */
export interface Session {
  state(): SyncState;
  nav(): Nav;
  status(): LinkStatus;
  /** `keepTimer`: a restore or a link, which must not start the timer. */
  go(action: NavAction, opts?: { readonly keepTimer?: boolean }): void;
  blackout(mode: Blackout): void;
  /** Opens or closes the demo of the slide on show. The deck page shows it, the speaker page only reports it. */
  demo(open: boolean): void;
  /** Pauses or resumes the motion of the slides on every page: loops, packets and timed steps. */
  motion(paused: boolean): void;
  timer(op: 'toggle' | 'reset'): void;
  addStroke(
    slide: number,
    tool: 'pen' | 'highlighter',
    color: number,
    flat: readonly number[],
  ): void;
  /** Adds a mark and returns its id, or null when the slide is full. */
  addMark(slide: number, draft: MarkDraft): string | null;
  editMark(id: string, patch: MarkPatch): boolean;
  /** Removes a mark. It stays removed on every page, a restore adds a new one with the same number. */
  removeMark(id: string): boolean;
  /** Puts marks back after a reload, keeping their ids so a page that still has them does not show doubles. */
  restoreMarks(marks: readonly Mark[]): void;
  /** The state as an encoded message, for the next page after a view change. */
  snapshot(): string | null;
  adopt(text: string): boolean;
  reconnect(): void;
  transports(): readonly string[];
  /** Adds a transport to a running session, see the `pnyx:transport` event. */
  attach(transport: Transport): void;
  erase(slide: number, x: number, y: number): number;
  undo(slide: number): boolean;
  redo(slide: number): boolean;
  clear(slide: number): void;
  pointer(on: boolean, x: number, y: number, slide: number): void;
  /** The presenter's mouse arrow, mirrored on the deck. Same coordinates as `pointer`. */
  cursor(on: boolean, x: number, y: number, slide: number): void;
  /** What the audience sees (marker colour, pointer look). Sent again every heartbeat, never stored. */
  look(look: Look): void;
  /** A mark in progress (a pin at pointer-down, a growing box), mirrored live. `on: false` discards it. */
  draft(
    on: boolean,
    kind: 'pin' | 'box',
    slide: number,
    a: readonly [number, number],
    b: readonly [number, number],
  ): void;
  live(slide: number, tool: 'pen' | 'highlighter', color: number, pts: readonly number[]): void;
  on(fn: (e: SessionEvent) => void): () => void;
  close(): void;
}
