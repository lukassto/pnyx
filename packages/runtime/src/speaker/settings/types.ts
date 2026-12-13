// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { BarItem } from '../bar/items';
import type { Ui } from '../ui';
import type { Binding } from './bind';
import type { Row } from './rows';

/** What the settings need from the rest of the page. */
export interface SettingsDeps {
  /** Open the Layout window. */
  readonly openLayouts: () => void;
  /** Bring every closed or minimised panel back into the layout. */
  readonly restorePanels: () => void;
  /** The bar item registry of the page, for names and icons in the Bar tab. */
  readonly barItems: () => Readonly<Record<string, Pick<BarItem, 'name' | 'icon'>>>;
}

/** The control of one row. `sync` repaints it from the stored value. */
export interface Ctl {
  readonly el: HTMLElement;
  readonly sync?: () => void;
  /** Other preference or setting ids this control shows, so a change of them repaints it. */
  readonly deps?: readonly string[];
}

/** Everything a control builder gets. */
export interface CtlInput {
  readonly ui: Ui;
  readonly deps: SettingsDeps;
  readonly row: Row;
  readonly b: Binding;
  /** Preview a timer mode in the Timer tab preview, or go back to the chosen one with null. */
  readonly preview: (mode: string | null) => void;
}
