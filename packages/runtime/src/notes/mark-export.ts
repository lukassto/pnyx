// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { h } from '../dom/h';
import { type MarksFile, marksToFile, marksToMarkdown } from '../logic/marks-export';
import { writePnyx } from '../logic/pnyx-file';
import { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';

export interface MarkExport {
  markdown(): string;
  file(): MarksFile;
  copy(): Promise<void>;
  download(): void;
}

/** Marks as notes for the clipboard or a file, and as the structure the dev server stores. */
export function createMarkExport(ctx: Ctx): MarkExport {
  const { env, data, t, session, toast } = ctx;
  const slides = data.slides.map((s) => ({ id: s.id, title: s.title }));
  const labels = {
    heading: t('export.heading'),
    slide: t('export.slide'),
    empty: t('export.empty'),
  };
  const marks = () => visibleMarks(session.state());
  const markdown = (): string => marksToMarkdown(data.title, marks(), slides, labels);
  return {
    markdown,
    file: () => marksToFile(data.deckId, data.title, marks(), slides),
    copy: async () => {
      try {
        await env.win.navigator.clipboard.writeText(markdown());
        toast.show(t('marks.copied'));
      } catch {
        toast.show(t('toast.copyFailed'));
      }
    },
    download: () => {
      // The marks file is a `.pnyx` container (kind `marks`), the same payload the dev server takes.
      const text = writePnyx('marks', { ...marksToFile(data.deckId, data.title, marks(), slides) });
      const url = env.win.URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = h(env.doc, 'a', { href: url, download: `${data.deckId}.marks.pnyx` });
      a.click();
      env.clock.after(DEFAULTS.toastMs, () => env.win.URL.revokeObjectURL(url));
      toast.show(t('marks.downloaded'));
    },
  };
}
