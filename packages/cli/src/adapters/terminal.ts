// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createInterface } from 'node:readline/promises';
import type { TerminalPort } from '@pnyx/app';

/** Asks on the terminal. Returns false without one, so nothing happens unattended. */
export function createTerminal(streams: {
  input: NodeJS.ReadableStream & { isTTY?: boolean };
  output: NodeJS.WritableStream & { isTTY?: boolean };
}): TerminalPort {
  return {
    async confirm(question, defaultYes = false) {
      if (streams.input.isTTY !== true || streams.output.isTTY !== true) return false;
      const rl = createInterface({ input: streams.input, output: streams.output });
      try {
        const answer = (await rl.question(`${question} [${defaultYes ? 'Y/n' : 'y/N'}] `)).trim();
        return answer === '' ? defaultYes : /^y(es)?$/i.test(answer);
      } finally {
        rl.close();
      }
    },
  };
}
