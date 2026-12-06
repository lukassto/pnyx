import { describe, expect, it } from 'vitest';
import { mapDeckKey, mapKey } from '../../src/logic/keys';

const KEYS = [
  ' ',
  'ArrowRight',
  'Backspace',
  'Enter',
  'Escape',
  'f',
  'b',
  'w',
  'g',
  's',
  '5',
  'p',
  'd',
  'z',
  'm',
  'Delete',
  '+',
];

describe('mapDeckKey', () => {
  it('answers exactly like the deck page of mapKey', () => {
    for (const key of KEYS) {
      expect(mapDeckKey({ key }), key).toEqual(mapKey({ key }, 'deck'));
      expect(mapDeckKey({ key, shiftKey: true }), key).toEqual(
        mapKey({ key, shiftKey: true }, 'deck'),
      );
    }
  });
  it('leaves the speaker shortcuts to the notes page', () => {
    expect(mapDeckKey({ key: 'p' })).toBeNull();
    expect(mapKey({ key: 'p' }, 'notes')).toEqual({ t: 'tool', tool: 'pointer' });
  });
  it('has no Alt tabs on the deck page', () => {
    expect(mapDeckKey({ key: '1', altKey: true, code: 'Digit1' })).toBeNull();
    expect(mapKey({ key: '1', altKey: true, code: 'Digit1' }, 'notes')).toEqual({
      t: 'tab',
      index: 0,
    });
  });
});
