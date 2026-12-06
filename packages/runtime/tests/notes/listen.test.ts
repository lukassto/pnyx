import { describe, expect, it, vi } from 'vitest';
import { listen } from '../../src/notes/listen';

describe('listen', () => {
  it('adds all handlers and removes them with the returned function', () => {
    const target = new EventTarget();
    const a = vi.fn();
    const b = vi.fn();
    const stop = listen(target, [
      ['one', a],
      ['two', b],
    ]);
    target.dispatchEvent(new Event('one'));
    target.dispatchEvent(new Event('two'));
    stop();
    target.dispatchEvent(new Event('one'));
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });
});
