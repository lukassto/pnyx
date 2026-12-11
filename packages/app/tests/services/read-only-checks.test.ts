import { describe, expect, it } from 'vitest';
import { lintService } from '../../src/services/lint';
import { validateService } from '../../src/services/validate';
import { makeDeps } from '../../src/testing/deps';

// Not in the serializer's canonical form: no ids, flow lists, quoted strings, extra blank lines.
const LOOSE = `---
title: "Loose deck"
---


::: statement
text: "Hello there"
:::

Notes:
Hi

---

::: table
columns: ["", "A", "B"]
rows:
  - ["Row", "1", "2"]
:::

Notes:
Done
`;

const snapshot = (files: Map<string, Uint8Array>): [string, string][] =>
  [...files.entries()].map(([k, v]) => [k, Buffer.from(v).toString('hex')]);

describe('checks are read-only', () => {
  it('validate leaves every file byte for byte as it was', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': LOOSE });
    const before = snapshot(fs.files);
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    expect(r.ok).toBe(true);
    expect(snapshot(fs.files)).toEqual(before);
  });

  it('lint renders in memory and writes no deck and no build folder', async () => {
    const { deps, fs } = makeDeps({ 'deck.md': LOOSE });
    const before = snapshot(fs.files);
    const r = await lintService(deps, { deck: 'deck.md', output: 'dist' });
    expect(r.ok).toBe(true);
    expect(snapshot(fs.files)).toEqual(before);
  });
});
