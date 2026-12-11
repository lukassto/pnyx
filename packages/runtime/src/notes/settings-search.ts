// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { rowMatches } from '../logic/settings-filter';

/**
 * Filter the rows of the settings as the query changes: rows that do not fit hide, sections with
 * no row left hide, closed More blocks open while a query is typed, and an empty state says so.
 * Returns the number of rows shown.
 */
export function filterSettings(body: HTMLElement, empty: HTMLElement, query: string): number {
  let shown = 0;
  for (const section of body.querySelectorAll<HTMLElement>('.pnx-ssection')) {
    const title = section.querySelector('h3')?.textContent ?? '';
    let inSection = 0;
    for (const row of section.querySelectorAll<HTMLElement>('.pnx-srow')) {
      const fits = rowMatches(`${title} ${row.textContent ?? ''}`, query);
      row.hidden = !fits;
      if (fits) inSection += 1;
    }
    for (const more of section.querySelectorAll<HTMLDetailsElement>('details')) {
      const any = [...more.querySelectorAll<HTMLElement>('.pnx-srow')].some((r) => !r.hidden);
      // While searching, a More block opens when it holds a match and hides when it does not.
      if (query !== '') more.open = true;
      more.hidden = query !== '' && !any;
    }
    section.hidden = inSection === 0;
    shown += inSection;
  }
  empty.hidden = shown > 0;
  return shown;
}
