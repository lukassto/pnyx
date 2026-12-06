import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseDeck, validateDeck } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { cardsOf, cardTag, sceneDeckSource, SLIDE_ORDER, slidesOf, STAGES, stageTag } from '../src/data/scene-deck.ts';
import { SCRIPT } from '../src/data/talk-script.ts';
import { stateAt } from '../src/lib/talk-scene/state.ts';
import { compile } from '../src/lib/talk-scene/timeline.ts';

const MCP_DOC = readFileSync(resolve(import.meta.dirname, '..', '..', 'docs', 'reference', 'mcp-tools.md'), 'utf8');
/** Tool names are read from the table of the reference page, never typed here. */
const MCP_TOOLS = [...MCP_DOC.matchAll(/^\| `(deck_[a-z_]+)` \|/gm)].map((m) => m[1]!);
const tl = compile(SCRIPT);

describe('talk scene script', () => {
  it('finds the MCP tool names in the reference page', () => {
    expect(MCP_TOOLS.length).toBeGreaterThanOrEqual(8);
  });
  it('uses only tools that the MCP reference lists', () => {
    const used = SCRIPT.turns.flatMap((turn) => turn.tools.map((tool) => tool.name));
    expect(used.length).toBeGreaterThan(8);
    for (const name of used) expect(MCP_TOOLS, name).toContain(name);
  });
  it('keeps every turn in order: type, send, tools one after the other, reply, then the hold', () => {
    for (const turn of tl.turns) {
      expect(turn.typeEnd).toBeLessThanOrEqual(turn.sendAt);
      expect(turn.workStart).toBeGreaterThan(turn.sendAt);
      turn.tools.forEach((tool, i) => {
        expect(tool.end).toBeGreaterThan(tool.start);
        if (i > 0) expect(tool.start).toBeGreaterThanOrEqual((turn.tools[i - 1] as { end: number }).end);
      });
      expect(turn.reply.start).toBeGreaterThanOrEqual(turn.workEnd);
      expect(turn.reply.end).toBeLessThan(turn.end);
    }
    const stage = tl.stage.map((e) => e.at);
    expect(stage).toEqual([...stage].sort((a, b) => a - b));
    expect(tl.loop - tl.total).toBe(SCRIPT.restMs);
  });
  it('names real slides and decks', () => {
    for (const event of tl.stage) {
      expect(Object.keys(STAGES)).toContain(event.stage);
      expect(slidesOf(STAGES[event.stage].timeline)).toContain(event.slide);
    }
    for (const card of tl.strip) expect(SLIDE_ORDER).toContain(card.slide);
  });
  it('never uses em dashes or spaced en dashes', () => {
    const text = JSON.stringify(SCRIPT);
    expect(text).not.toContain(String.fromCharCode(0x2014));
    expect(text).not.toContain(` ${String.fromCharCode(0x2013)} `);
  });
  it('is empty at the start and finished at the end', () => {
    const start = stateAt(tl, 0);
    expect(start.cards.every((c) => c.shown === 0)).toBe(true);
    expect(start.stage.empty).toBe(1);
    const end = stateAt(tl, tl.total, { still: true });
    expect(end.cards.every((c) => c.shown === 1)).toBe(true);
    expect(end.turns.every((t) => t.tools.every((tool) => tool.done === 1))).toBe(true);
    expect(end.turns.map((t, i) => t.replyChars === (tl.turns[i]?.reply.text.length ?? -1)).every(Boolean)).toBe(true);
    expect(end.caret.on).toBe(false);
    expect(end.stage.layers.b2.opacity).toBe(1);
    expect(end.stage.layers.b2.step).toBe(3);
  });
  it('fades out before the loop restarts and is a pure function of time', () => {
    expect(stateAt(tl, tl.loop).fade).toBe(0);
    expect(stateAt(tl, 12345)).toEqual(stateAt(tl, 12345));
    expect(stateAt(tl, 0, { fadeIn: true }).fade).toBe(0);
  });
});

describe('scene decks', () => {
  const sources = [
    ...Object.entries(STAGES).map(([key, spec]) => [`stage ${key}`, sceneDeckSource({ ...spec, tag: stageTag(key as keyof typeof STAGES) })] as const),
    ...(['clean-light', 'warm-editorial'] as const).flatMap((theme) =>
      cardsOf(theme).map((slide) => [`card ${theme} ${slide}`, sceneDeckSource({ theme, timeline: true, build: false, only: [slide], tag: cardTag(theme, slide) })] as const)),
  ];
  it.each(sources)('%s parses and validates with the real core', (_name, source) => {
    const parsed = parseDeck(source);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(validateDeck(parsed.value.deck).ok).toBe(true);
  });
  it('gives every page its own title, so no two pages share a sync id', () => {
    const titles = sources.map(([, source]) => /^title: (.+)$/m.exec(source)?.[1]);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
