// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../../config/defaults';
import { createZip } from '../zip';
import type { ZipEntry } from '../zip';
import { IDS, notesMaster, slideLayout, slideMaster } from './parts';
import { notesXml, slideXml } from './slides';
import { themeXml } from './theme';
import { NS, ROOT_NS, XML_HEAD, esc, relType, relationships } from './xml';

const P = APP_DEFAULTS.pptx;

interface PptxSlide {
  /** The slide name, the title of the slide. */
  readonly name: string;
  /** Plain text of the speaker notes, empty for none. */
  readonly notes: string;
  readonly image: { readonly bytes: Uint8Array; readonly format: 'png' | 'jpeg' };
}

export interface PptxInput {
  readonly title: string;
  readonly author?: string | undefined;
  readonly lang: string;
  /** Width over height of the slides. */
  readonly aspect: number;
  /** Creation time in milliseconds. */
  readonly created: number;
  readonly slides: readonly PptxSlide[];
}

const CT = 'application/vnd.openxmlformats-officedocument.';
const override = (part: string, type: string): string =>
  `<Override PartName="/${part}" ContentType="${type}"/>`;

function contentTypes(slides: number): string {
  const parts = [
    override('ppt/presentation.xml', `${CT}presentationml.presentation.main+xml`),
    override('ppt/slideMasters/slideMaster1.xml', `${CT}presentationml.slideMaster+xml`),
    override('ppt/slideLayouts/slideLayout1.xml', `${CT}presentationml.slideLayout+xml`),
    override('ppt/theme/theme1.xml', `${CT}theme+xml`),
    override('ppt/theme/theme2.xml', `${CT}theme+xml`),
    override('ppt/notesMasters/notesMaster1.xml', `${CT}presentationml.notesMaster+xml`),
    override('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml'),
    override('docProps/app.xml', `${CT}extended-properties+xml`),
    ...Array.from({ length: slides }, (_, i) => [
      override(`ppt/slides/slide${i + 1}.xml`, `${CT}presentationml.slide+xml`),
      override(`ppt/notesSlides/notesSlide${i + 1}.xml`, `${CT}presentationml.notesSlide+xml`),
    ]).flat(),
  ];
  return `${XML_HEAD}<Types xmlns="${NS.ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${parts.join('')}</Types>`;
}

const presentationXml = (input: PptxInput, size: { w: number; h: number }): string => {
  const ids = input.slides
    .map((_, i) => `<p:sldId id="${IDS.firstSlide + i}" r:id="rId${i + 4}"/>`)
    .join('');
  return `${XML_HEAD}<p:presentation ${ROOT_NS}><p:sldMasterIdLst><p:sldMasterId id="${IDS.master}" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>${ids}</p:sldIdLst><p:sldSz cx="${size.w}" cy="${size.h}"/><p:notesSz cx="${P.notesWidthEmu}" cy="${P.notesHeightEmu}"/></p:presentation>`;
};

const iso = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');

const coreXml = (input: PptxInput): string =>
  `${XML_HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(input.title)}</dc:title>${input.author === undefined ? '' : `<dc:creator>${esc(input.author)}</dc:creator>`}<dc:language>${esc(input.lang)}</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${iso(input.created)}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${iso(input.created)}</dcterms:modified></cp:coreProperties>`;

const appXml = (slides: number): string =>
  `${XML_HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>${APP_DEFAULTS.pdf.producer}</Application><Slides>${slides}</Slides><Notes>${slides}</Notes></Properties>`;

const r = (id: number, type: string, target: string) => ({
  id: `rId${id}`,
  type: relType(type),
  target,
});

/** The parts of one slide: the slide, its notes page and the picture. */
function slideEntries(
  slide: PptxInput['slides'][number],
  n: number,
  size: { w: number; h: number },
): ZipEntry[] {
  const media = `image${n}.${slide.image.format}`;
  return [
    { path: `ppt/slides/slide${n}.xml`, data: slideXml(slide.name, slide.name, size) },
    {
      path: `ppt/slides/_rels/slide${n}.xml.rels`,
      data: relationships([
        r(1, 'slideLayout', '../slideLayouts/slideLayout1.xml'),
        r(2, 'image', `../media/${media}`),
        r(3, 'notesSlide', `../notesSlides/notesSlide${n}.xml`),
      ]),
    },
    { path: `ppt/notesSlides/notesSlide${n}.xml`, data: notesXml(slide.notes) },
    {
      path: `ppt/notesSlides/_rels/notesSlide${n}.xml.rels`,
      data: relationships([
        r(1, 'notesMaster', '../notesMasters/notesMaster1.xml'),
        r(2, 'slide', `../slides/slide${n}.xml`),
      ]),
    },
    { path: `ppt/media/${media}`, data: slide.image.bytes },
  ];
}

/** The `.pptx` file: a zip of OOXML parts with one picture slide and one notes page per slide. */
export function buildPptx(input: PptxInput): Uint8Array {
  const size = {
    w: P.slideWidthEmu,
    h: Math.round(P.slideWidthEmu / input.aspect),
  };
  const entries: ZipEntry[] = [
    { path: '[Content_Types].xml', data: contentTypes(input.slides.length) },
    {
      path: '_rels/.rels',
      data: relationships([
        r(1, 'officeDocument', 'ppt/presentation.xml'),
        {
          id: 'rId2',
          type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
          target: 'docProps/core.xml',
        },
        r(3, 'extended-properties', 'docProps/app.xml'),
      ]),
    },
    { path: 'docProps/core.xml', data: coreXml(input) },
    { path: 'docProps/app.xml', data: appXml(input.slides.length) },
    { path: 'ppt/presentation.xml', data: presentationXml(input, size) },
    {
      path: 'ppt/_rels/presentation.xml.rels',
      data: relationships([
        r(1, 'slideMaster', 'slideMasters/slideMaster1.xml'),
        r(2, 'notesMaster', 'notesMasters/notesMaster1.xml'),
        r(3, 'theme', 'theme/theme1.xml'),
        ...input.slides.map((_, i) => r(i + 4, 'slide', `slides/slide${i + 1}.xml`)),
      ]),
    },
    { path: 'ppt/slideMasters/slideMaster1.xml', data: slideMaster() },
    {
      path: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      data: relationships([
        r(1, 'slideLayout', '../slideLayouts/slideLayout1.xml'),
        r(2, 'theme', '../theme/theme1.xml'),
      ]),
    },
    { path: 'ppt/slideLayouts/slideLayout1.xml', data: slideLayout() },
    {
      path: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      data: relationships([r(1, 'slideMaster', '../slideMasters/slideMaster1.xml')]),
    },
    { path: 'ppt/theme/theme1.xml', data: themeXml('pnyx') },
    { path: 'ppt/theme/theme2.xml', data: themeXml('pnyx notes') },
    { path: 'ppt/notesMasters/notesMaster1.xml', data: notesMaster() },
    {
      path: 'ppt/notesMasters/_rels/notesMaster1.xml.rels',
      data: relationships([r(1, 'theme', '../theme/theme2.xml')]),
    },
  ];
  input.slides.forEach((slide, i) => {
    entries.push(...slideEntries(slide, i + 1, size));
  });
  return createZip(entries, input.created);
}
