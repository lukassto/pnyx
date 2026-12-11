import { afterAll, describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';
import { renderDeck, resolveTheme } from '@pnyx/render';
import { createBrowserLint, createNodeFs, createPlaywrightPort } from '../../src/index';

const browser = createPlaywrightPort({ env: process.env });
const lint = createBrowserLint({ browser, fs: createNodeFs() });
afterAll(() => browser.close());

const SOURCE = `---
schemaVersion: 1
title: Visuals
lang: en
---

::: chart
id: bars
kind: bar
title: Revenue grew
labels: [Q1, Q2, Q3, Q4]
series:
  - values: [12, 18, 15, 24]
highlight: 4
unit: M
:::

Notes:
x

---

::: chart
id: lines
kind: line
title: Adoption
labels: [Jan, Feb, Mar, Apr]
series:
  - name: Platform
    values: [20, 40, 60, 90]
  - name: Support
    values: [12, 14, 13, 15]
:::

Notes:
x

---

::: chart
id: ring
kind: donut
title: The week
labels: [Meetings, Writing, Review]
series:
  - values: [8, 14, 10]
:::

Notes:
x

---

::: diagram
id: flow
title: Flow
source: |
  sequenceDiagram
    A->>B: hi
:::

Notes:
x
`;

// A picture as Mermaid would leave it after inlining: 12 px text in a 1728 wide box.
const SMALL_TEXT =
  '<svg viewBox="0 0 1728 400"><rect x="100" y="50" width="400" height="120" fill="rgb(13, 38, 48)"/><text x="120" y="110" font-size="12px" fill="rgb(232, 247, 245)">Tiny label</text></svg>';

function build(aspect: '16:9' | '16:10' | '4:3') {
  const parsed = parseDeck(SOURCE);
  const theme = resolveTheme('cyan-mint');
  if (!parsed.ok || !theme.ok) throw new Error('fixture');
  const out = renderDeck({
    deck: parsed.value.deck,
    theme: theme.value,
    options: { aspect },
    diagrams: () => SMALL_TEXT,
  });
  if (!out.ok) throw new Error(JSON.stringify(out.error));
  return out.value;
}

describe('lint of charts and diagrams in Chromium', () => {
  it.each(['16:9', '16:10', '4:3'] as const)('charts are clean at %s', async (aspect) => {
    const result = await lint.lintDeck(build(aspect), {});
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const onCharts = result.value.findings.filter((f) => f.slide !== undefined && f.slide <= 3);
    expect(onCharts.filter((f) => f.severity === 'error')).toEqual([]);
    expect(onCharts.filter((f) => f.rule === 'fill')).toEqual([]);
  });

  it('measures the text of a diagram with the scale of its viewBox', async () => {
    const result = await lint.lintDeck(build('16:9'), {});
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const small = result.value.findings.find((f) => f.rule === 'min-font-size' && f.slide === 4);
    expect(small).toMatchObject({ measured: 12, limit: 22 });
  });
});
