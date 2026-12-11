// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { failWith } from '../errors';
import type { PdfPort } from '../ports';
import { defaultImporter, tryImport } from './module-loader';
import type { Importer } from './module-loader';
import { createHandout } from './pdf-handout';
import { writeOutline } from './pdf-outline';
import { failed } from './pdf-lib-types';
import type { Fontkit, PdfLib } from './pdf-lib-types';

const NOTE = { size: 24, margin: 16 };

/** PDF post-processing with pdf-lib, loaded on first use. The maintained fork `@cantoo/pdf-lib` is used because the original has no recent releases. */
export function createPdfLibPort(importer: Importer = defaultImporter): PdfPort {
  const load = () => tryImport<PdfLib>(importer, '@cantoo/pdf-lib');
  const loadFontkit = async () => {
    const mod = await tryImport<{ default?: Fontkit } & Fontkit>(importer, '@cantoo/fontkit');
    return mod === undefined ? undefined : (mod.default ?? mod);
  };
  return {
    available: async () => (await load()) !== undefined,
    async merge(parts) {
      const lib = await load();
      if (lib === undefined) return failWith('E_CLI_DEP_PDFLIB');
      try {
        const out = await lib.PDFDocument.create();
        for (const part of parts) {
          const src = await lib.PDFDocument.load(part);
          for (const page of await out.copyPages(src, src.getPageIndices())) out.addPage(page);
        }
        return ok(await out.save());
      } catch (error) {
        return failed(error);
      }
    },
    async annotate(pdf, options) {
      const lib = await load();
      if (lib === undefined) return failWith('E_CLI_DEP_PDFLIB');
      try {
        const doc = await lib.PDFDocument.load(pdf);
        const ctx = doc.context;
        const pages = doc.getPages();
        doc.setTitle(options.title);
        doc.setLanguage(options.lang);
        if (options.author !== undefined) doc.setAuthor(options.author);
        if (options.keywords.length > 0) doc.setKeywords([...options.keywords]);
        doc.setProducer(options.producer);
        doc.setCreator(options.producer);
        doc.setCreationDate(new Date(options.created));
        doc.setModificationDate(new Date(options.created));
        writeOutline(lib, doc, options.outline);
        for (const note of options.notes) {
          const page = pages[note.page - 1];
          if (page === undefined) continue;
          const end = NOTE.margin + NOTE.size;
          const annot = ctx.obj({
            Type: 'Annot',
            Subtype: 'Text',
            Rect: [NOTE.margin, NOTE.margin, end, end],
            Contents: lib.PDFHexString.fromText(note.text),
            T: lib.PDFHexString.fromText(note.label),
            Name: 'Note',
            Open: false,
            F: 4,
          } as never);
          page.node.addAnnot(ctx.register(annot));
        }
        return ok(await doc.save());
      } catch (error) {
        return failed(error);
      }
    },
    async handout(input) {
      const lib = await load();
      if (lib === undefined) return failWith('E_CLI_DEP_PDFLIB');
      return createHandout(lib, loadFontkit, input);
    },
  };
}
