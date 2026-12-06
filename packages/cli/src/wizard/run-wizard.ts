// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { createWizard } from './machine';
import type { WizardOptions } from './machine';
import { erase, frame, SCREEN } from './screen';
import type { Key, WizardResult } from './types';

/** Everything the interactive driver needs from the terminal. The Node adapter is in `node-ports`. */
export interface WizardIo {
  write(text: string): void;
  size(): { columns: number; rows: number };
  /** Starts raw key input. `pasting` is true between the bracketed paste markers. Returns stop. */
  readKeys(onKey: (k: Key, pasting: boolean) => void, onPasteEnd: () => void): () => void;
  onResize(fn: () => void): () => void;
  /** Suspends the screen, edits `text` in $VISUAL or $EDITOR and returns the new text. */
  editExternally(text: string): string;
  sleep(ms: number): Promise<void>;
}

/**
 * Drives the state machine with real keys and draws it. Resolves with the answers, or null when
 * the person cancelled. Nothing is written to disk here.
 */
export function runWizard(
  io: WizardIo,
  options: Omit<WizardOptions, 'size'>,
): Promise<WizardResult | null> {
  const wizard = createWizard({ ...options, size: sizeOf(io) });
  let drawn = 0;
  const draw = (): void => {
    wizard.size.cols = sizeOf(io).cols;
    wizard.size.rows = sizeOf(io).rows;
    const lines = wizard.render();
    io.write(frame(lines, drawn));
    drawn = lines.length;
  };
  return new Promise((resolve) => {
    let stop = (): void => undefined;
    let unresize = (): void => undefined;
    const finish = (result: WizardResult | null): void => {
      stop();
      unresize();
      io.write(SCREEN.pasteOff + SCREEN.showCursor);
      resolve(result);
    };
    io.write(SCREEN.pasteOn);
    draw();
    unresize = io.onResize(draw);
    stop = io.readKeys((k, pasting) => {
      // A pasted line break adds a line, it never sends the answer.
      const name = pasting && (k.name === 'return' || k.name === 'enter') ? 'enter' : k.name;
      wizard.key({ ...k, name });
      if (wizard.request !== null) {
        io.write(erase(drawn));
        drawn = 0;
        wizard.setText(io.editExternally(wizard.request.text));
      }
      if (wizard.phase === 'cancelled') {
        draw();
        finish(null);
      } else if (wizard.phase === 'create') {
        io.write(erase(drawn));
        finish(wizard.result());
      } else if (!pasting) draw();
    }, draw);
  });
}

function sizeOf(io: WizardIo): { cols: number; rows: number } {
  const s = io.size();
  return { cols: Math.min(s.columns, CLI_DEFAULTS.wizard.maxCols), rows: s.rows };
}
