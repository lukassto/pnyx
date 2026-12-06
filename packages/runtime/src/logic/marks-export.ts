// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Mark } from './state';

/** Id and title of a slide, for marks that name it. */
export interface SlideRef {
  readonly id: string;
  readonly title: string;
}

/** The words the Markdown export uses. */
export interface ExportLabels {
  readonly heading: string;
  readonly slide: string;
  readonly empty: string;
}

const oneLine = (s: string): string => s.replace(/\s+/g, ' ').trim();
const pos = (v: number): string => v.toFixed(2);

const place = (x: number, y: number): string => `${pos(x)},${pos(y)}`;

function whereOf(m: Mark): string {
  if (m.kind === 'pin') return `@ ${place(m.x, m.y)}`;
  const from = place(Math.min(m.x, m.x2), Math.min(m.y, m.y2));
  return `@ ${from} to ${place(Math.max(m.x, m.x2), Math.max(m.y, m.y2))}`;
}

function markLine(m: Mark): string {
  const ref = m.ref === '' ? '' : ` [${oneLine(m.ref)}]`;
  const text = oneLine(m.text) === '' ? '' : ` ${oneLine(m.text)}`;
  return `- [${m.done ? 'x' : ' '}] (${m.n})${text}${ref} ${whereOf(m)}`;
}

function groupBySlide(marks: readonly Mark[]): Map<number, Mark[]> {
  const bySlide = new Map<number, Mark[]>();
  for (const m of marks) bySlide.set(m.slide, [...(bySlide.get(m.slide) ?? []), m]);
  return bySlide;
}

/**
 * The marks as lines a speaker can paste into the notes or a chat with an agent: one block per
 * slide, one checkbox line per mark with its number, text and position (0 to 1 from the top left).
 */
export function marksToMarkdown(
  title: string,
  marks: readonly Mark[],
  slides: readonly SlideRef[],
  labels: ExportLabels,
): string {
  const out = [`# ${labels.heading}: ${oneLine(title)}`, ''];
  const bySlide = groupBySlide(marks);
  for (const slide of [...bySlide.keys()].sort((a, b) => a - b)) {
    const ref = slides[slide];
    out.push(`## ${labels.slide} ${slide + 1}: ${oneLine(ref?.title ?? '')} (#${ref?.id ?? ''})`);
    out.push(...(bySlide.get(slide) ?? []).map(markLine), '');
  }
  if (marks.length === 0) out.push(labels.empty, '');
  return out.join('\n');
}

/** The marks file written next to the deck. */
export interface MarksFile {
  readonly v: 1;
  readonly deck: string;
  readonly title: string;
  readonly marks: readonly MarkRecord[];
}

interface MarkRecord {
  readonly id: string;
  readonly n: number | null;
  readonly kind: 'pin' | 'box';
  readonly slideId: string | null;
  readonly x: number;
  readonly y: number;
  readonly x2: number;
  readonly y2: number;
  readonly text: string;
  readonly done: boolean;
  readonly ref: string;
}

/** The structure of `<deck>.pnyx-marks.json`: open and done marks, keyed by slide id. */
export function marksToFile(
  deckId: string,
  title: string,
  marks: readonly Mark[],
  slides: readonly SlideRef[],
): MarksFile {
  const records: MarkRecord[] = marks.map((m) => ({
    id: m.id,
    n: m.n,
    kind: m.kind,
    slideId: slides[m.slide]?.id ?? null,
    x: m.x,
    y: m.y,
    x2: m.x2,
    y2: m.y2,
    text: m.text,
    done: m.done,
    ref: m.ref,
  }));
  return { v: 1, deck: deckId, title, marks: records };
}

/** Marks as kept in the browser between visits: keyed by slide id so reordering slides is safe. */
export interface StoredMark extends Omit<MarkRecord, 'kind' | 'n' | 'slideId'> {
  readonly kind: 'pin' | 'box';
  readonly n: number;
  readonly slideId: string;
}

export const toStored = (marks: readonly Mark[], slides: readonly SlideRef[]): StoredMark[] =>
  marks.flatMap((m) => {
    const slideId = slides[m.slide]?.id;
    return slideId === undefined
      ? []
      : [
          {
            id: m.id,
            n: m.n,
            kind: m.kind,
            slideId,
            x: m.x,
            y: m.y,
            x2: m.x2,
            y2: m.y2,
            text: m.text,
            done: m.done,
            ref: m.ref,
          },
        ];
  });

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function parseList(raw: string): Record<string, unknown>[] {
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? (list as Record<string, unknown>[]) : [];
  } catch {
    return [];
  }
}

function storedMark(r: Record<string, unknown>, slide: number): Mark | null {
  if (
    slide < 0 ||
    typeof r.id !== 'string' ||
    (r.kind !== 'pin' && r.kind !== 'box') ||
    ![r.x, r.y, r.x2, r.y2, r.n].every(isNum)
  )
    return null;
  return {
    id: r.id,
    slide,
    kind: r.kind,
    x: r.x as number,
    y: r.y as number,
    x2: r.x2 as number,
    y2: r.y2 as number,
    n: r.n as number,
    text: typeof r.text === 'string' ? r.text : '',
    done: r.done === true,
    ref: typeof r.ref === 'string' ? r.ref : '',
    l: 0,
  };
}

/** Read stored marks back. Anything malformed is dropped, the rest is checked again by the session. */
export function fromStored(raw: string | null, slides: readonly SlideRef[]): Mark[] {
  if (raw === null) return [];
  return parseList(raw).flatMap((r) => {
    const mark = storedMark(
      r,
      slides.findIndex((s) => s.id === r.slideId),
    );
    return mark === null ? [] : [mark];
  });
}
