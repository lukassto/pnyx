// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../../errors';
import type { Res } from '../../errors';
import { dirname, extname } from '../../paths';
import type { FsPort } from '../../ports';
import { parseCss } from './css-parse';
import type { ParsedCss } from './css-parse';
import { scanPage } from './html-scan';
import type { PageScan } from './html-scan';
import { IMPORT_LIMITS as L } from './limits';
import { importNote } from '../../messages/theme-import';
import { resolveRef } from './assets';
import type { Ignored, Reporter } from './report';
import { emptyIgnored } from './report';

/** The page and its stylesheets, read as text and parsed. Nothing was run. */
export interface Source {
  readonly scan: PageScan;
  readonly css: ParsedCss;
  /** The folder of the page: every local reference stays inside it. */
  readonly base: string;
  readonly ignored: Ignored;
}

const PAGE_TYPES = new Set(['.html', '.htm']);

const SHEET_TYPES: ReadonlySet<string> = new Set(['.css']);

function merge(parts: readonly ParsedCss[]): ParsedCss {
  const rules = parts.flatMap((p) => p.rules);
  return {
    rules: rules.slice(0, L.maxRules),
    keyframes: parts.reduce((n, p) => n + p.keyframes, 0),
    imports: parts.reduce((n, p) => n + p.imports, 0),
    remoteUrls: parts.reduce((n, p) => n + p.remoteUrls, 0),
    truncated: rules.length > L.maxRules || parts.some((p) => p.truncated),
  };
}

/** Reads the linked stylesheets that are local, within the file and size limits. */
async function readSheets(
  fs: Pick<FsPort, 'readText'>,
  scan: PageScan,
  base: string,
  ignored: Ignored,
  report: Reporter,
): Promise<ParsedCss[]> {
  const out: ParsedCss[] = [];
  let bytes = 0;
  for (const [index, href] of scan.stylesheets.entries()) {
    const skip = (
      why: 'whySheetRemote' | 'whySheetLimit' | 'whySheetBudget' | 'whyOutside',
    ): void => {
      const max = why === 'whySheetLimit' ? L.maxCssFiles : L.maxCssBytes;
      report.add('unmapped', 'css', 'sheetSkipped', {
        href: href.slice(0, 80),
        why: importNote(why, { max }),
      });
    };
    const resolved = resolveRef(base, href, SHEET_TYPES);
    if ('why' in resolved) {
      if (resolved.why === 'whyRemote') ignored.remote++;
      else ignored.blocked++;
      skip(resolved.why === 'whyRemote' ? 'whySheetRemote' : 'whyOutside');
    } else if (index >= L.maxCssFiles) skip('whySheetLimit');
    else {
      const text = await fs.readText(resolved.path);
      if (!text.ok) continue;
      bytes += text.value.length;
      if (bytes > L.maxCssBytes) skip('whySheetBudget');
      else out.push(parseCss(text.value));
    }
  }
  return out;
}

/** Reads the page file and everything static it refers to. */
export async function readSource(
  fs: Pick<FsPort, 'readText'>,
  file: string,
  report: Reporter,
): Promise<Res<Source>> {
  if (!PAGE_TYPES.has(extname(file).toLowerCase()))
    return failWith('E_THEME_IMPORT_UNSUPPORTED', { path: file });
  const text = await fs.readText(file);
  if (!text.ok) return text;
  if (text.value.length > L.maxSourceBytes)
    return failWith('E_THEME_IMPORT_TOO_LARGE', { path: file, max: L.maxSourceBytes });
  const scan = scanPage(text.value);
  const base = dirname(file);
  const ignored = emptyIgnored();
  const sheets = await readSheets(fs, scan, base, ignored, report);
  const rootStyles = Object.entries(scan.rootStyles).map(([tag, body]) =>
    parseCss(`${tag}{${body}}`),
  );
  const css = merge([...sheets, ...scan.styles.map(parseCss), ...rootStyles]);
  Object.assign(ignored, {
    scripts: scan.ignored.scripts,
    handlers: scan.ignored.handlers,
    frames: scan.ignored.frames,
    imports: css.imports,
  });
  ignored.remote += css.remoteUrls;
  return ok({ scan, css, base, ignored });
}
