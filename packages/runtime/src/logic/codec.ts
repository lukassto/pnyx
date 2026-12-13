// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { type Message, VALID, validMark, validPts, validStroke, validTimer } from './protocol';
import { validLook } from './look';
import { navValue, validState } from './state-codec';

const { int, num, str, isObj } = VALID;
const MAX_L = Number.MAX_SAFE_INTEGER;
const MODES: readonly string[] = ['none', 'black', 'white'];

type Obj = Record<string, unknown>;
type PayloadReader = (x: Obj, slide: number | null) => Obj | null;

const wrap = (key: string, value: unknown): Obj | null =>
  value === null || value === undefined ? null : { [key]: value };

const readDelete: PayloadReader = (x) => {
  const target = str(x.target, DEFAULTS.maxIdChars);
  return target !== null && (x.of === 'stroke' || x.of === 'mark') ? { of: x.of, target } : null;
};

const readPointer: PayloadReader = (x, slide) => {
  const px = num(x.x, 0, 1);
  const py = num(x.y, 0, 1);
  return slide === null || px === null || py === null || typeof x.on !== 'boolean'
    ? null
    : { on: x.on, x: px, y: py, slide };
};

const readDraft: PayloadReader = (x, slide) => {
  const [a, b, c, d] = [num(x.x, 0, 1), num(x.y, 0, 1), num(x.x2, 0, 1), num(x.y2, 0, 1)];
  const corners = [a, b, c, d];
  if (slide === null || corners.includes(null) || typeof x.on !== 'boolean') return null;
  if (x.kind !== 'pin' && x.kind !== 'box') return null;
  return { on: x.on, kind: x.kind, slide, x: a, y: b, x2: c, y2: d };
};

const readLive: PayloadReader = (x, slide) => {
  const pts = validPts(x.pts, true);
  const tool = VALID.tool(x.tool);
  const color = int(x.color, 0, DEFAULTS.penSlots - 1);
  const at = int(x.at, 0, DEFAULTS.maxStrokePoints);
  return slide === null || pts === null || tool === null || color === null || at === null
    ? null
    : { slide, tool, color, at, pts };
};

/** One reader per message kind: it returns the clean payload fields or null when invalid. */
const READERS: Readonly<Record<string, PayloadReader>> = {
  hello: () => ({}),
  beat: (x) => wrap('fp', str(x.fp, 96)),
  nav: (x) => {
    const v = navValue(x);
    return v && { ...v };
  },
  blackout: (x) => (typeof x.mode === 'string' && MODES.includes(x.mode) ? { mode: x.mode } : null),
  timer: (x) => wrap('timer', validTimer(x.timer)),
  demo: (x) => (typeof x.open === 'boolean' ? { open: x.open } : null),
  motion: (x) => (typeof x.paused === 'boolean' ? { paused: x.paused } : null),
  stroke: (x) => wrap('stroke', validStroke(x.stroke)),
  mark: (x) => wrap('mark', validMark(x.mark)),
  del: readDelete,
  clear: (_x, slide) => wrap('slide', slide),
  ptr: readPointer,
  cur: readPointer,
  look: (x) => wrap('look', validLook(x.look)),
  draft: readDraft,
  live: readLive,
  state: (x) => wrap('state', validState(x.state)),
};

function payload(x: Obj, kind: string): Obj | null {
  if (!Object.hasOwn(READERS, kind)) return null;
  return READERS[kind]?.(x, int(x.slide, 0, DEFAULTS.maxSlides)) ?? null;
}

/** Validate an untrusted value and rebuild a clean message. Never throws. */
export function validateMessage(raw: unknown, deckId: string): Message | null {
  try {
    if (!isObj(raw) || raw.v !== DEFAULTS.protocolVersion || raw.d !== deckId) return null;
    const id = str(raw.id, DEFAULTS.maxIdChars);
    const n = int(raw.n, 0, MAX_L);
    const l = int(raw.l, 0, MAX_L);
    if (id === null || n === null || l === null || typeof raw.k !== 'string') return null;
    const rest = payload(raw, raw.k);
    return rest === null ? null : ({ v: 1, d: deckId, id, n, l, k: raw.k, ...rest } as Message);
  } catch {
    return null;
  }
}

/** Parse and validate text from a transport. Oversize text is rejected before parsing. */
export function decode(text: unknown, deckId: string): Message | null {
  if (typeof text !== 'string' || text.length > DEFAULTS.maxStateChars) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  const msg = validateMessage(parsed, deckId);
  if (msg === null) return null;
  return text.length > capFor(msg.k) ? null : msg;
}

const capFor = (k: string): number =>
  k === 'state' ? DEFAULTS.maxStateChars : DEFAULTS.maxMessageChars;

/** Encode a message, or null when it exceeds the size cap. */
export function encode(msg: Message): string | null {
  const text = JSON.stringify(msg);
  return text.length <= capFor(msg.k) ? text : null;
}
