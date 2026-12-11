// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { PanelId } from '../logic/layout-tree';

export interface MenuActions {
  readonly secondScreen: () => void;
  readonly copyLink: () => void;
  readonly fullscreen: () => void;
  readonly exportMarks: () => void;
  readonly print: () => void;
  readonly resetTimer: () => void;
  readonly layoutNext: () => void;
  readonly layoutSwap: () => void;
  readonly layoutReset: () => void;
  /** Only offered in dev: write the marks file. */
  readonly sendMarks: () => void;
}

/** What the layout menu needs to list the hidden panels and bring every one back. */
export interface PanelState {
  /** Panels switched off in the settings, by their switch. */
  off(): readonly { panel: PanelId; show(): void }[];
  minimized(): readonly PanelId[];
  restore(panels: readonly PanelId[]): void;
  minimize(panels: readonly PanelId[]): void;
  restoreAll(): void;
}
