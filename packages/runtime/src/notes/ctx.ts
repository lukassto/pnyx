// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import type { hintStore } from '../dom/prefs';
import type { Toaster } from '../dom/toast';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';

/** The places of the speaker page that the mark and editing modules fill. */
interface PageSlots {
  /** The app root of the speaker page. */
  readonly root: HTMLElement;
  readonly slots: {
    /** The floating toolbar on the slide. */
    readonly tools: HTMLElement;
    /** The list of the marks panel. */
    readonly marks: HTMLElement;
    /** The action group of the notes panel head. */
    readonly fontbar: HTMLElement;
  };
  readonly panes: {
    /** The notes panel. */
    readonly notes: HTMLElement;
  };
}

/** What every notes module needs, passed once instead of as long parameter lists. */
export interface Ctx {
  readonly env: Env;
  readonly data: TbData;
  readonly t: Translate;
  readonly session: Session;
  readonly toast: Toaster;
  readonly layout: PageSlots;
  readonly settings: Settings;
  readonly hints: ReturnType<typeof hintStore>;
}
