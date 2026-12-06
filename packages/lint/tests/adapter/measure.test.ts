import { describe, expect, it } from 'vitest';
import { stageOf } from '../../src/adapter/measure';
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
