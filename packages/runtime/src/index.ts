// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export {
  CHROME_CSS,
  DECK_RUNTIME_JS,
  EDIT_RUNTIME_JS,
  NOTES_RUNTIME_JS,
  SPEAKER_CSS,
  SYNC_RUNTIME_JS,
} from './generated/bundles';
export { DEFAULTS } from './config/defaults';
export { fill, uiMessages, type UiKey } from './messages';
export { navReduce, type Nav, type NavAction, type NavLimits } from './logic/nav';
export { decode, encode, validateMessage } from './logic/codec';
export type { Message } from './logic/protocol';
export { mergeState, initialState, type SyncState } from './logic/state';
export { elapsedMs, formatClock } from './logic/timer';
export { pacing, newLedger, ledgerMove, type Ledger, type PacingResult } from './logic/pace';
export { finishStroke, simplify, strokePath } from './logic/strokes';
export { mapKey, type KeyAction } from './logic/keys';
export { canvasOf, fitStage, fillCanvas, ASPECTS, type FillRange } from './logic/stage';
export { gridLayout } from './logic/grid';
export { parseLocation, formatLocation } from './logic/hash';
export type { TbData, TbSlide } from './types';
