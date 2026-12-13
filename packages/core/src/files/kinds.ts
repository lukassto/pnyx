// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { z } from 'zod';
import {
  BatchPayload,
  LayoutPayload,
  MarksPayload,
  PresenterLayoutPayload,
  SessionPayload,
  SettingsPayload,
  TemplatePayload,
  ThemePayload,
} from './schemas';

/** Every kind of `.pnyx` file, as written in the `pnyx:` header. */
export const FILE_KINDS = [
  'marks',
  'session',
  'batch',
  'settings',
  'theme',
  'template',
  'layout',
  'presenter-layout',
] as const;
/** One entry of `FILE_KINDS`. */
export type FileKind = (typeof FILE_KINDS)[number];

/** Kinds that people write by hand: their body is written as YAML, with comments kept by the CLI. */
export const DESIGN_KINDS = ['theme', 'template', 'layout'] as const;
/** One entry of `DESIGN_KINDS`. */
export type DesignKind = (typeof DESIGN_KINDS)[number];

type Payload = Record<string, unknown>;
type Step = (payload: Payload) => Payload;

/** What the parser and the serializer need to know about one kind of file. */
export interface KindDef {
  /** The version this pnyx writes and reads up to. */
  readonly current: number;
  readonly schema: z.ZodType;
  /** Payload keys in the order they are written. Other keys follow, sorted. */
  readonly order: readonly string[];
  /** `json` for files that tools write, `yaml` for the ones people write. Both are read as YAML. */
  readonly writes: 'json' | 'yaml';
  /** Steps from version N to N + 1. Pure, never mutate. Empty while every kind is at version 1. */
  readonly steps: Readonly<Record<number, Step>>;
}

const json = { writes: 'json', current: 1, steps: {} } as const;
const yaml = { writes: 'yaml', current: 1, steps: {} } as const;

/** The container: `pnyx: <kind>` and `v: 1`, then the payload. This table is the list of kinds and versions. */
export const KINDS: Readonly<Record<FileKind, KindDef>> = {
  marks: { ...json, schema: MarksPayload, order: ['deck', 'title', 'marks'] },
  session: { ...json, schema: SessionPayload, order: ['port', 'token', 'pid', 'lan'] },
  batch: { ...json, schema: BatchPayload, order: ['operations', 'dryRun', 'confirmTrust'] },
  settings: { ...json, schema: SettingsPayload, order: ['profile', 'values'] },
  theme: {
    ...yaml,
    schema: ThemePayload,
    order: ['name', 'label', 'mode', 'aspect', 'colors', 'fonts'],
  },
  template: {
    ...yaml,
    schema: TemplatePayload,
    order: ['name', 'title', 'description', 'version', 'deck', 'theme', 'variables'],
  },
  layout: {
    ...yaml,
    schema: LayoutPayload,
    order: ['name', 'title', 'description', 'fields', 'anim'],
  },
  'presenter-layout': {
    ...json,
    schema: PresenterLayoutPayload,
    order: ['name', 'id', 'tree', 'dock', 'tags', 'modified'],
  },
};

/** Narrows a header value to a known kind. */
export const isKind = (value: unknown): value is FileKind =>
  typeof value === 'string' && (FILE_KINDS as readonly string[]).includes(value);
