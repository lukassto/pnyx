// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { PDFDocument, PDFRef } from '@cantoo/pdf-lib';
import { descendants, nestOutline } from '../export/outline';
import type { OutlineEntry, OutlineNode } from '../export/outline';
import type { PdfLib } from './pdf-lib-types';

/**
 * Writes the outline (bookmarks) of a document: an `Outlines` dictionary with linked items, nested
 * by level, each pointing at its page with a `Fit` destination.
 */
export function writeOutline(
  lib: PdfLib,
  doc: PDFDocument,
  entries: readonly OutlineEntry[],
): void {
  const pages = doc.getPages();
  const valid = entries.filter((e) => pages[e.page - 1] !== undefined);
  const tree = nestOutline(valid);
  if (tree.length === 0) return;
  const ctx = doc.context;
  const root = ctx.nextRef();
  const level = (nodes: readonly OutlineNode[], parent: PDFRef): PDFRef[] => {
    const refs = nodes.map(() => ctx.nextRef());
    nodes.forEach((node, i) => {
      const page = pages[node.page - 1];
      const ref = refs[i];
      if (page === undefined || ref === undefined) return;
      const entry: Record<string, unknown> = {
        Title: lib.PDFHexString.fromText(node.title),
        Parent: parent,
        Dest: [page.ref, 'Fit'],
      };
      if (i > 0) entry.Prev = refs[i - 1];
      if (i < nodes.length - 1) entry.Next = refs[i + 1];
      if (node.children.length > 0) {
        const kids = level(node.children, ref);
        entry.First = kids[0];
        entry.Last = kids.at(-1);
        entry.Count = descendants(node);
      }
      ctx.assign(ref, ctx.obj(entry as never));
    });
    return refs;
  };
  const tops = level(tree, root);
  const total = tree.reduce((n, node) => n + 1 + descendants(node), 0);
  ctx.assign(
    root,
    ctx.obj({ Type: 'Outlines', First: tops[0], Last: tops.at(-1), Count: total } as never),
  );
  doc.catalog.set(lib.PDFName.of('Outlines'), root);
}
