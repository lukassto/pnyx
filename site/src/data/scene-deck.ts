/**
 * The small demo deck behind the "Talk to your deck" scene. Neutral content, written as deck.md
 * blocks and rendered by `scripts/scene-demos.ts` with the real packages. This file is pure data
 * (no Node imports), so the scene script in the browser can use the same names.
 */
export type SceneTheme = 'clean-light' | 'warm-editorial';
export type SlideId = 'title' | 'agenda' | 'result' | 'priorities' | 'roadmap' | 'thank-you';

/** Left to right in the slide strip once every slide exists. */
export const SLIDE_ORDER: readonly SlideId[] = ['title', 'agenda', 'result', 'priorities', 'roadmap', 'thank-you'];

export const SLIDE_LABELS: Readonly<Record<SlideId, string>> = {
  title: 'Title',
  agenda: 'Agenda',
  result: 'Result',
  priorities: 'Priorities',
  roadmap: 'Roadmap',
  'thank-you': 'Closing',
};

const SLIDES: Readonly<Record<SlideId, (look: string) => string>> = {
  title: () => `::: title
id: title
title: Spring **product review**
subtitle: Where we are and what comes next
kicker: Quarterly review
author: The product team
:::

Notes:
Open with the headline, then go straight to the numbers.`,
  agenda: () => `::: agenda
id: agenda
title: Agenda
items:
  - Results so far
  - Three priorities
  - Open questions
:::

Notes:
Three short parts.`,
  result: () => `::: stat
id: result
value: "12"
label: customer interviews this quarter
kicker: Result
:::

Notes:
One number that frames the quarter.`,
  priorities: (look) => `::: cards
id: priorities
title: Three priorities
${look}cards:
  - title: Onboarding
    text: Make the first hour obvious.
    tone: accent
  - title: Reliability
    text: Fewer surprises in production.
  - title: Reporting
    text: Answers without a spreadsheet.
:::

Notes:
Take the priorities one at a time.`,
  roadmap: () => `::: timeline
id: roadmap
title: Roadmap
events:
  - label: July
    title: Onboarding
    text: New first-run flow
  - label: September
    title: Reliability
    text: Alerts and runbooks
  - label: November
    title: Reporting
    text: Saved views and exports
  - label: January
    title: Review
    text: Check results with customers
:::

Notes:
Each step ships on its own.`,
  'thank-you': () => `::: closing
id: thank-you
title: Thank you
text: Questions are welcome
:::

Notes:
Leave this slide up during questions.`,
};

export interface SceneDeckOptions {
  theme: SceneTheme;
  /** Include the roadmap slide (added in the third turn of the script). */
  timeline: boolean;
  /** The priorities slide builds up item by item (added in the fourth turn). */
  build: boolean;
  /** Render only these slides, in the given order (the cards of the strip). */
  only?: readonly SlideId[];
  /** Part of the deck title, so every page has its own sync id and no two pages follow each other. */
  tag: string;
}

/** Slides of a deck at one point of the story. */
export function slidesOf(timeline: boolean): readonly SlideId[] {
  return SLIDE_ORDER.filter((id) => timeline || id !== 'roadmap');
}

export function sceneDeckSource(options: SceneDeckOptions): string {
  const ids = options.only ?? slidesOf(options.timeline);
  const look = options.build ? 'anim: slide-up\nbuild: items\n' : '';
  const body = ids.map((id) => SLIDES[id](look)).join('\n\n---\n\n');
  return `---
schemaVersion: 1
title: Spring product review (${options.tag})
lang: en
duration: 6
theme: ${options.theme}
---

${body}
`;
}

/** Stages: whole decks that the preview shows, one per point of the story. */
export const STAGES = {
  a0: { theme: 'clean-light', timeline: false, build: false },
  b0: { theme: 'warm-editorial', timeline: false, build: false },
  b1: { theme: 'warm-editorial', timeline: true, build: false },
  b2: { theme: 'warm-editorial', timeline: true, build: true },
} as const satisfies Record<string, Pick<SceneDeckOptions, 'theme' | 'timeline' | 'build'>>;

export type StageKey = keyof typeof STAGES;

/** Folder below `live/` of a stage deck and of a single-slide card. */
export const stageFolder = (key: StageKey): string => `scene-stage-${key}`;
export const cardFolder = (theme: SceneTheme, slide: SlideId): string => `scene-card-${theme}-${slide}`;

/** Cards that exist: the first theme never shows the roadmap, because it is added after the restyle. */
export function cardsOf(theme: SceneTheme): readonly SlideId[] {
  return slidesOf(theme === 'warm-editorial');
}

/** Deck title part of a page: it makes the sync id of the page its own. */
export const stageTag = (key: StageKey): string => `stage ${key}`;
export const cardTag = (theme: SceneTheme, slide: SlideId): string => `card ${theme} ${slide}`;
