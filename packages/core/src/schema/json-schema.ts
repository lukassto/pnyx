// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import {
  BatchPayload,
  MarksPayload,
  PresenterLayoutPayload,
  SessionPayload,
} from '../files/schemas';
import { DeckSchema } from './deck';
import { DeckMetaSchema } from './meta';
import { SlideSchema } from './slide';
import { LayoutDefSchema } from './layout-def';
import { TemplateSchema } from './template';
import { ThemeSchema } from './theme';

/** A JSON Schema document. */
export type JsonSchemaDocument = Record<string, unknown>;

/** Draft 2020-12 documents for editor autocomplete and for agents. Input shape, so defaults stay optional. */
export interface JsonSchemas {
  deck: JsonSchemaDocument;
  frontmatter: JsonSchemaDocument;
  slide: JsonSchemaDocument;
  theme: JsonSchemaDocument;
  template: JsonSchemaDocument;
  layout: JsonSchemaDocument;
  marks: JsonSchemaDocument;
  session: JsonSchemaDocument;
  batch: JsonSchemaDocument;
  settings: JsonSchemaDocument;
  'presenter-layout': JsonSchemaDocument;
}

const header = (kind: string) => ({ pnyx: z.literal(kind), v: z.literal(1) });

const convert = (schema: z.ZodType, title: string): JsonSchemaDocument => ({
  ...(z.toJSONSchema(schema, {
    io: 'input',
    unrepresentable: 'any',
    reused: 'inline',
  }) as JsonSchemaDocument),
  title,
});

/** Adds the `pnyx` and `v` header to a payload document. Refined Zod schemas cannot be extended, so the JSON is patched. */
function withHeader(doc: JsonSchemaDocument, kind: string): JsonSchemaDocument {
  const properties = (doc.properties ?? {}) as Record<string, unknown>;
  const required = Array.isArray(doc.required) ? (doc.required as string[]) : [];
  return {
    ...doc,
    properties: { pnyx: { const: kind }, v: { const: 1 }, ...properties },
    required: ['pnyx', 'v', ...required],
  };
}

/** Builds the JSON Schema of every document pnyx reads, from the Zod schemas. */
export function generateJsonSchemas(): JsonSchemas {
  return {
    deck: convert(DeckSchema, 'pnyx deck'),
    frontmatter: convert(DeckMetaSchema, 'pnyx deck frontmatter'),
    slide: convert(SlideSchema, 'pnyx slide'),
    theme: withHeader(convert(ThemeSchema, 'pnyx theme file'), 'theme'),
    template: withHeader(convert(TemplateSchema, 'pnyx template file'), 'template'),
    layout: withHeader(convert(LayoutDefSchema, 'pnyx layout file'), 'layout'),
    marks: convert(MarksPayload.extend(header('marks')), 'pnyx marks file'),
    session: convert(SessionPayload.extend(header('session')), 'pnyx session file'),
    batch: convert(BatchPayload.extend(header('batch')), 'pnyx batch file'),
    settings: convert(z.looseObject(header('settings')), 'pnyx settings file'),
    'presenter-layout': convert(
      PresenterLayoutPayload.extend(header('presenter-layout')),
      'pnyx presenter layout file',
    ),
  };
}
