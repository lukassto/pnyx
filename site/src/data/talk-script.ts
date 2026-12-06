import type { SlideId, StageKey } from './scene-deck.ts';

/**
 * The script of the "Talk to your deck" scene: prompts, tool calls, replies and every timing, in
 * one place. Times are milliseconds from the start of the turn. The scene is a scripted replay of
 * a real workflow, not a live model: the tool names are the MCP tools of docs/reference/mcp-tools.md
 * (a test compares them) and the decks on the right are rendered by the real packages.
 */
export interface ToolStep {
  /** An MCP tool name. */
  name: string;
  /** What was asked, shown dim after the name. */
  args: string;
  /** The answer, shown at the right edge. */
  result: string;
  start: number;
  end: number;
}

export interface StageStep {
  at: number;
  stage: StageKey;
  slide: SlideId;
  /** Build step inside the slide (0 shows the slide before its first reveal). */
  step?: number;
}

interface Turn {
  prompt: string;
  /** Typing into the composer starts here and runs at `typeMsPerChar`. */
  typeStart: number;
  typeMsPerChar: number;
  /** The prompt moves from the composer into the transcript. */
  sendAt: number;
  tools: readonly ToolStep[];
  reply: { text: string; start: number; msPerChar: number };
  stage: readonly StageStep[];
  /** Cards that appear in the slide strip. */
  strip?: readonly { at: number; slide: SlideId }[];
  /** The whole deck changes theme. */
  restyleAt?: number;
  /** The roadmap card is inserted before the closing card. */
  insertAt?: number;
  /** Turn length including the hold after the reply. */
  length: number;
}

export interface SceneScript {
  /** Calm pause on the finished picture before the loop restarts. */
  restMs: number;
  /** Fade out and in around the restart. */
  fadeMs: number;
  /** Crossfade of one deck over another. */
  stageFadeMs: number;
  /** A card appearing in the strip, and the closing card making room. */
  cardMs: number;
  insertMs: number;
  /** Theme change of cards and stage. */
  restyleMs: number;
  /** Height of the lead before the first slide exists, in the stage. */
  placeholder: string;
  composerPlaceholder: string;
  turns: readonly Turn[];
}

const SHEET = 'slide images';

export const SCRIPT: SceneScript = {
  restMs: 2000,
  fadeMs: 450,
  stageFadeMs: 650,
  cardMs: 480,
  insertMs: 560,
  restyleMs: 1000,
  placeholder: 'The first slide appears here',
  composerPlaceholder: 'Ask the agent to change the deck',
  turns: [
    {
      prompt: 'Make a six-minute product review: title, agenda, one number, three priorities and a closing slide.',
      typeStart: 500,
      typeMsPerChar: 22,
      sendAt: 3000,
      tools: [
        { name: 'deck_catalog', args: 'layouts, themes, limits', result: 'ok', start: 3500, end: 4150 },
        { name: 'deck_apply', args: 'addSlide x5', result: '5 slides', start: 4350, end: 5250 },
        { name: 'deck_validate', args: '', result: 'valid', start: 5450, end: 5950 },
        { name: 'deck_render', args: SHEET, result: '5 images', start: 6150, end: 6850 },
      ],
      reply: { text: 'Done: five slides, valid and rendered. Tell me what to change.', start: 7050, msPerChar: 15 },
      stage: [
        { at: 5250, stage: 'a0', slide: 'title' },
        { at: 6850, stage: 'a0', slide: 'priorities' },
      ],
      strip: [
        { at: 5250, slide: 'title' },
        { at: 5400, slide: 'agenda' },
        { at: 5550, slide: 'result' },
        { at: 5700, slide: 'priorities' },
        { at: 5850, slide: 'thank-you' },
      ],
      length: 9300,
    },
    {
      prompt: 'Make it warm and editorial, with a terracotta accent.',
      typeStart: 400,
      typeMsPerChar: 22,
      sendAt: 2000,
      tools: [
        { name: 'deck_apply', args: 'setTheme warm-editorial', result: 'theme set', start: 2500, end: 3400 },
        { name: 'deck_validate', args: '', result: 'valid', start: 3600, end: 4100 },
        { name: 'deck_render', args: SHEET, result: '5 images', start: 4300, end: 5000 },
      ],
      reply: { text: 'Restyled with warm-editorial. The text is untouched.', start: 5200, msPerChar: 15 },
      stage: [{ at: 3400, stage: 'b0', slide: 'priorities' }],
      restyleAt: 3400,
      length: 7400,
    },
    {
      prompt: 'Add a roadmap timeline before the closing slide.',
      typeStart: 400,
      typeMsPerChar: 22,
      sendAt: 1800,
      tools: [
        { name: 'deck_get', args: 'outline', result: '5 slides', start: 2300, end: 2800 },
        { name: 'deck_apply', args: 'addSlide timeline', result: '6 slides', start: 3000, end: 3900 },
        { name: 'deck_validate', args: '', result: 'valid', start: 4100, end: 4600 },
      ],
      reply: { text: 'Added the roadmap between the priorities and the closing slide.', start: 4800, msPerChar: 15 },
      stage: [{ at: 3900, stage: 'b1', slide: 'roadmap' }],
      strip: [{ at: 3900, slide: 'roadmap' }],
      insertAt: 3900,
      length: 7000,
    },
    {
      prompt: 'Reveal the three priorities one at a time.',
      typeStart: 400,
      typeMsPerChar: 22,
      sendAt: 1600,
      tools: [
        { name: 'deck_apply', args: 'updateSlide priorities: anim, build', result: 'applied', start: 2100, end: 3000 },
        { name: 'deck_validate', args: '', result: 'valid', start: 3200, end: 3700 },
        { name: 'deck_render', args: SHEET, result: '6 images', start: 3900, end: 4600 },
      ],
      reply: { text: 'Each priority now appears on its own key press.', start: 4800, msPerChar: 15 },
      stage: [
        { at: 3000, stage: 'b2', slide: 'priorities', step: 0 },
        { at: 5300, stage: 'b2', slide: 'priorities', step: 1 },
        { at: 5900, stage: 'b2', slide: 'priorities', step: 2 },
        { at: 6500, stage: 'b2', slide: 'priorities', step: 3 },
      ],
      length: 8400,
    },
  ],
};
