import type { SceneScript, StageStep, ToolStep } from '../../data/talk-script.ts';
import type { SlideId } from '../../data/scene-deck.ts';

interface ATool extends ToolStep {
  /** Which turn the tool belongs to. */
  turn: number;
}

interface ATurn {
  index: number;
  offset: number;
  end: number;
  prompt: string;
  typeStart: number;
  typeEnd: number;
  sendAt: number;
  tools: ATool[];
  workStart: number;
  workEnd: number;
  reply: { text: string; start: number; end: number };
}

interface AStage extends StageStep {
  /** Absolute time. */
  at: number;
}

export interface Timeline {
  script: SceneScript;
  turns: ATurn[];
  stage: AStage[];
  strip: { at: number; slide: SlideId }[];
  restyleAt: number | null;
  insertAt: number | null;
  /** End of the last turn: the finished picture. */
  total: number;
  /** Total plus the rest: one loop. */
  loop: number;
}

/** Turns the relative times of the script into absolute ones. Pure. */
export function compile(script: SceneScript): Timeline {
  let offset = 0;
  const turns: ATurn[] = [];
  const stage: AStage[] = [];
  const strip: Timeline['strip'] = [];
  let restyleAt: number | null = null;
  let insertAt: number | null = null;
  script.turns.forEach((turn, index) => {
    const tools = turn.tools.map((tool) => ({ ...tool, start: offset + tool.start, end: offset + tool.end, turn: index }));
    const replyStart = offset + turn.reply.start;
    turns.push({
      index,
      offset,
      end: offset + turn.length,
      prompt: turn.prompt,
      typeStart: offset + turn.typeStart,
      typeEnd: offset + turn.typeStart + turn.prompt.length * turn.typeMsPerChar,
      sendAt: offset + turn.sendAt,
      tools,
      workStart: tools[0]?.start ?? replyStart,
      workEnd: tools[tools.length - 1]?.end ?? replyStart,
      reply: { text: turn.reply.text, start: replyStart, end: replyStart + turn.reply.text.length * turn.reply.msPerChar },
    });
    for (const step of turn.stage) stage.push({ ...step, at: offset + step.at });
    for (const card of turn.strip ?? []) strip.push({ at: offset + card.at, slide: card.slide });
    if (turn.restyleAt !== undefined) restyleAt = offset + turn.restyleAt;
    if (turn.insertAt !== undefined) insertAt = offset + turn.insertAt;
    offset += turn.length;
  });
  return { script, turns, stage, strip, restyleAt, insertAt, total: offset, loop: offset + script.restMs };
}
