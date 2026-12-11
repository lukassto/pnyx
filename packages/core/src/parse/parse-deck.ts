// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { errorIssue } from '../issues/make';
import type { Issue } from '../issues/types';
import { mapZodIssues } from '../issues/from-zod';
import { migrateFrontmatter } from '../migrate/migrate';
import { finalizeSlides } from '../model/ids';
import type { Deck } from '../model/deck';
import { fail, ok } from '../result';
import type { Result } from '../result';
import { DeckMetaSchema } from '../schema/meta';
import type { DeckMeta } from '../schema/meta';
import { semanticIssues } from '../validate/semantic';
import { independentIssues } from '../validate/independent';
import type { NumberedSlide } from '../validate/independent';
import { effectiveTrust, trustIssues, trustOf } from '../validate/trust';
import { mapStrings } from './map-text';
import type { ParseOptions } from './map-text';
import { parseSlideChunk } from './slide-chunk';
import { splitSource, toLines } from './split';
import type { Chunk } from './split';
import { parseYamlBlock } from './yaml-block';

/** A deck read from deck.md, with every issue found on the way. */
export interface ParsedDeck {
  deck: Deck;
  warnings: Issue[];
  /** Schema version the file declared, before migration. */
  declaredVersion: number;
}

function parseFrontmatter(
  chunk: Chunk,
  options: ParseOptions,
): Result<{ meta: Deck['meta']; from: number }> {
  const yaml = parseYamlBlock(chunk.lines.join('\n'), chunk.startLine, undefined);
  if (yaml.block === undefined) return fail(yaml.issues);
  const raw =
    options.mapText === undefined
      ? yaml.block.value
      : (mapStrings(yaml.block.value, options.mapText) as Record<string, unknown>);
  const migrated = migrateFrontmatter(raw);
  if (!migrated.ok) {
    return fail(
      migrated.error.map((issue) => ({
        ...issue,
        line: yaml.block?.lineOf([issue.path]) ?? chunk.startLine,
      })),
    );
  }
  const parsed = DeckMetaSchema.safeParse(migrated.value.frontmatter);
  if (parsed.success) return ok({ meta: parsed.data, from: migrated.value.from });
  const lineOf = yaml.block.lineOf;
  const issues = mapZodIssues(
    parsed.error.issues,
    { root: migrated.value.frontmatter, lineOf, knownKeys: Object.keys(DeckMetaSchema.shape) },
    [],
  );
  return fail(
    issues.map((issue) => ({ ...issue, path: issue.path === '' ? 'meta' : `meta.${issue.path}` })),
  );
}

/** Applies the owner's trust setting to the frontmatter: the level the deck builds at. */
function withOwner(
  meta: Result<{ meta: Deck['meta']; from: number }>,
  options: ParseOptions,
  warnings: Issue[],
): Result<{ meta: Deck['meta']; from: number }> {
  if (!meta.ok || options.owner === undefined) return meta;
  const trust = effectiveTrust(meta.value.meta.trust, options.owner);
  warnings.push(...trust.issues);
  return ok({ ...meta.value, meta: { ...meta.value.meta, trust: trust.level } });
}

/** What could be read of a deck.md, also when some of it is wrong. */
export interface PartialDeck {
  /** Every problem of the file, in one list. */
  issues: Issue[];
  meta?: DeckMeta;
  /** The slides that passed the schema, with their positions. */
  slides: NumberedSlide[];
  declaredVersion: number;
  /** What the owner's setting changed: a capped trust level, word limits in free mode. */
  warnings: Issue[];
}

/**
 * Reads deck.md as far as it goes and reports every problem in one pass: structure, schema, trust
 * and duplicate ids. Never throws. Callers that need the whole deck use `parseDeck`.
 */
export function parseDeckPartial(source: string, options: ParseOptions = {}): PartialDeck {
  if (source.length > DEFAULTS.deck.maxSourceBytes) {
    return {
      issues: [
        errorIssue('E_PARSE_SOURCE_TOO_LARGE', {
          size: source.length,
          max: DEFAULTS.deck.maxSourceBytes,
        }),
      ],
      slides: [],
      declaredVersion: 1,
      warnings: [],
    };
  }
  const split = splitSource(toLines(source));
  if (!split.ok) return { issues: [...split.error], slides: [], declaredVersion: 1, warnings: [] };
  const issues: Issue[] = [];
  const warnings: Issue[] = [];
  const meta = withOwner(parseFrontmatter(split.value.frontmatter, options), options, warnings);
  if (!meta.ok) issues.push(...meta.error);
  const { slides: chunks } = split.value;
  if (chunks.length === 0) issues.push(errorIssue('E_SCHEMA_NO_SLIDES', {}, { path: 'slides' }));
  if (chunks.length > DEFAULTS.deck.maxSlides) {
    issues.push(
      errorIssue(
        'E_SCHEMA_TOO_MANY_SLIDES',
        { count: chunks.length, max: DEFAULTS.deck.maxSlides },
        { path: 'slides' },
      ),
    );
  }
  const slides: NumberedSlide[] = [];
  chunks.slice(0, DEFAULTS.deck.maxSlides).forEach((chunk, index) => {
    const parsed = parseSlideChunk(chunk, index + 1, options, warnings);
    if (parsed.ok) slides.push({ number: index + 1, slide: parsed.value });
    else issues.push(...parsed.error);
  });
  issues.push(
    ...independentIssues(meta.ok ? trustOf({ meta: meta.value.meta }) : undefined, slides),
  );
  return {
    issues,
    ...(meta.ok ? { meta: meta.value.meta } : {}),
    slides,
    declaredVersion: meta.ok ? meta.value.from : 1,
    warnings,
  };
}

/**
 * Parses deck.md. Never throws: every problem comes back as an issue with the slide number, the
 * field path and the source line. All slides are checked, so one run reports every error.
 */
export function parseDeck(source: string, options: ParseOptions = {}): Result<ParsedDeck> {
  const partial = parseDeckPartial(source, options);
  if (partial.issues.length > 0 || partial.meta === undefined) return fail(partial.issues);
  const deck: Deck = {
    meta: partial.meta,
    slides: finalizeSlides(partial.slides.map((entry) => entry.slide)),
  };
  return ok({
    deck,
    warnings: [...partial.warnings, ...semanticIssues(deck), ...trustIssues(deck).warnings],
    declaredVersion: partial.declaredVersion,
  });
}
