// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';

/** The editor to use when `VISUAL` and `EDITOR` are unset or cannot be started. */
export const fallbackEditor = (platform: string): string =>
  platform === 'win32'
    ? CLI_DEFAULTS.wizard.editorFallbackWindows
    : CLI_DEFAULTS.wizard.editorFallback;

/**
 * Splits the editor setting into a program and arguments, such as `code --wait`. On Windows a
 * double-quoted word may hold spaces (`"C:\\Program Files\\Editor\\ed.exe" -w`), the quotes are
 * dropped and backslashes stay as they are. Elsewhere the setting splits at white space.
 */
export function editorWords(setting: string, platform: string): string[] {
  if (platform !== 'win32') return setting.split(/\s+/).filter(Boolean);
  const words: string[] = [];
  let word = '';
  let started = false;
  let quoted = false;
  for (const ch of setting) {
    if (ch === '"') {
      quoted = !quoted;
      started = true;
    } else if (!quoted && /\s/.test(ch)) {
      if (started) words.push(word);
      word = '';
      started = false;
    } else {
      word += ch;
      started = true;
    }
  }
  if (started) words.push(word);
  return words;
}
