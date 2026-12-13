import { afterEach, beforeEach } from 'vitest';

const proto = HTMLElement.prototype;
const KEYS = ['clientWidth', 'clientHeight', 'offsetWidth', 'offsetHeight'] as const;
const SIZE = { clientWidth: 1400, clientHeight: 800, offsetWidth: 700, offsetHeight: 400 };

/** Gives every element a wide page and half-page parts, since happy-dom does no layout. */
export function useWidePage(): void {
  const saved = KEYS.map((k) => [k, Object.getOwnPropertyDescriptor(proto, k)] as const);
  beforeEach(() => {
    for (const k of KEYS)
      Object.defineProperty(proto, k, { configurable: true, get: () => SIZE[k] });
  });
  afterEach(() => {
    for (const [k, d] of saved) {
      if (d) Object.defineProperty(proto, k, d);
      else Reflect.deleteProperty(proto, k);
    }
  });
}
