// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Html } from '../html/safe';
import { message } from '../messages/catalog';
import { markHtml } from './mark';

/** The corner mark, or nothing when the build asked for `watermark: false`. */
export function chooseMark(watermark: boolean | undefined, lang: string): Html | undefined {
  return watermark === false ? undefined : markHtml(message(lang, 'madeWith'));
}
