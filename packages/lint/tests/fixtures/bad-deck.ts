import { DEFAULTS } from '@pnyx/core';

const words = (count: number, word = 'word'): string =>
  Array.from({ length: count }, () => word).join(' ');
const notes = (count: number): string => words(count, 'say');

/**
 * A deck written at the limits of the schema. Cards use the longest allowed text, the title is as
 * long as it may be, three card slides follow each other and the notes are a script. Rendered
 * with a theme override that makes the body text hard to read.
 */
export function badDeckSource(): string {
  const title = Array.from({ length: DEFAULTS.words.title }, () => 'Longwrd').join(' ');
  const card = `  - title: ${words(DEFAULTS.words.cardHeading, 'Head')}\n    text: ${words(DEFAULTS.words.cardBodyWithFour, 'detail')}`;
  const cards = (id: string): string =>
    `::: cards\nid: ${id}\ntitle: ${title}\ncards:\n${[card, card, card, card].join('\n')}\n:::\n\nNotes:\n${notes(320)}\n`;
  return [
    '---\nschemaVersion: 1\ntitle: Limits\nlang: en\nduration: 1\ntheme: cyan-mint\n---\n',
    cards('first'),
    cards('second'),
    cards('third'),
    `::: statement\nid: end\ntext: ${words(DEFAULTS.words.statement, 'plain')}\n:::\n`,
  ].join('\n---\n\n');
}

/** Body text the theme makes almost invisible: ink close to the background. */
export const LOW_CONTRAST = { colors: { ink: '#2c4a52', muted: '#27434a' } } as const;
