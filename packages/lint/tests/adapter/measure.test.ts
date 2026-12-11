import { describe, expect, it } from 'vitest';
import { stageOf, viewportsOf } from '../../src/adapter/measure';
import { THRESHOLDS } from '../../src/config/thresholds';

const page = (data: string): string =>
  `<script id="pnx-data" type="application/json">${data}</script>`;

describe('stageOf', () => {
  it('reads the aspect of the data element', () => {
    expect(stageOf(page('{"aspect":{"w":1440,"h":1080}}'))).toEqual({ w: 1440, h: 1080 });
  });

  it.each(['', page('not json'), page('{}')])('falls back to the default stage for %j', (index) => {
    expect(stageOf(index)).toEqual({ w: THRESHOLDS.stage.width, h: THRESHOLDS.stage.height });
  });
});

describe('viewportsOf', () => {
  it('measures a fixed stage once, at its own size', () => {
    expect(viewportsOf({ w: 1920, h: 1440 })).toEqual([{ label: '1920x1440', w: 1920, h: 1440 }]);
  });

  it('measures a fill stage at every reference window of the config', () => {
    const fill = stageOf(
      page('{"aspect":{"w":2560,"h":1440,"fill":{"w":2560,"h":1440,"min":1.3333,"max":2.3333}}}'),
    );
    // Each window opens at the size of its canvas: the same shape, at a scale of one.
    expect(viewportsOf(fill)).toEqual([
      { label: '1440x900', w: 2560, h: 1600 },
      { label: '1728x1117', w: 2560, h: 1655 },
      { label: '2560x1440', w: 2560, h: 1440 },
      { label: '3440x1440', w: 3360, h: 1440 },
      { label: '390x844', w: 2560, h: 1920 },
    ]);
  });
});
