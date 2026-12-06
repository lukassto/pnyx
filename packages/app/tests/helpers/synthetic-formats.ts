import type * as Formats from '../../src/services/formats';
import { syntheticFormats } from '../../src/testing/synthetic-formats';

/** For `vi.mock` on `src/services/formats`: the module with the synthetic old format in place. */
export function mockFormats(module: unknown): typeof Formats {
  const actual = module as typeof Formats;
  const FORMATS = syntheticFormats(actual.FORMATS);
  return {
    ...actual,
    FORMATS,
    formatOf: (path, formats) => (formats ?? FORMATS).find((f) => f.matches(path)),
  };
}
