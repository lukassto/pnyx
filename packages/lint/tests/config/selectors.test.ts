import { describe, expect, it } from 'vitest';
import { SELECTORS } from '../../src/config/thresholds';

describe('selectors', () => {
  it('treats the pnyx mark as chrome, so its text is not judged as content', () => {
    expect(SELECTORS.footer).toContain('[data-pnx-watermark]');
  });
});
