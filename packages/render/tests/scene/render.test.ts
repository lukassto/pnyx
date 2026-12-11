import { describe, expect, it } from 'vitest';
import type { SceneFields } from '@pnyx/core';
import { buildScene } from '../../src/scene/build';
import { sceneFindings } from '../../src/scene/check';
import { built, CYCLE, scene } from './helpers';

/** Everything the scene stylesheet may contain: selectors, numbers, closed names, path data. */
const STYLE_CHARS = /^[a-zA-Z0-9 .,:;%#()[\]{}"='\-_*>+!@]*$/;

describe('rendering a scene', () => {
  it('draws nodes, edges and packets and counts its steps for sync and print', () => {
    const r = built(scene({ ...CYCLE, steps: [{ caption: 'One' }, { highlight: ['c'] }] }));
    expect(r.steps).toBe(2);
    expect(r.html.match(/class="pnx-sc-node"/g)).toHaveLength(5);
    expect(r.html.match(/class="pnx-sc-edge"/g)).toHaveLength(5);
    expect(r.html).toContain('class="pnx-sc-run"');
    expect(r.style).toContain('offset-path:path(');
    expect(r.css).toContain('.pnx-scene .pnx-sc-node');
  });
  it('moves by itself with drive auto, and then has no click steps', () => {
    const r = built(
      scene({ ...CYCLE, steps: [{}, {}, {}], drive: 'auto', interval: 1500, repeat: 'loop' }),
    );
    expect(r.steps).toBe(0);
    expect(r.html).toMatch(
      /data-drive="auto" data-count="3" data-interval="1500" data-repeat="loop"/,
    );
    expect(r.style).toContain('[data-tick="3"]');
  });
  it('escapes every text and keeps the deck text out of the stylesheet', () => {
    const nasty = 'Hi &lt;/style&gt; \\u003c';
    const r = built(
      scene({
        nodes: [
          {
            id: 'a',
            label: '`x` and "quotes" </style><b>',
            at: [200, 200],
            effect: { kind: 'scramble' },
          },
          { id: 'b', label: nasty, sub: "it's", at: [700, 200], effect: { kind: 'type' } },
        ],
        edges: [{ from: 'a', to: 'b', label: "a'b" }],
        caption: '</p><script>alert(1)</script>',
        summary: 'A "summary"',
      }),
    );
    expect(r.html).not.toContain('<script>alert');
    expect(r.html).not.toContain('</style><b>');
    expect(r.style).not.toMatch(/quotes|summary|alert|Hi/);
    expect(STYLE_CHARS.test(r.style)).toBe(true);
    expect(r.html).toContain('&lt;/style&gt;');
  });
  it('names its keyframes and scope by a hash, never by an id of the deck', () => {
    const r = built(scene({ ...CYCLE }, 'my-scene'));
    expect(r.style).not.toContain('my-scene');
    expect(r.style).toMatch(/\.pnx-sc-[a-z0-9]{6,} /);
  });
  it('shows the export state without motion: every part, the summary, no packets', () => {
    const r = built(
      scene({
        ...CYCLE,
        steps: [{ show: ['back'] }, { hide: ['back'] }],
        export: 1,
        summary: 'Five steps.',
      }),
    );
    expect(r.css).toMatch(
      /@media \(prefers-reduced-motion:reduce\)\{[^@]*\.pnx-sc-run,[^}]*display:none!important/,
    );
    expect(r.css).toContain('.pnx-sc-caps[data-sum] .pnx-sc-sum{display:block}');
    expect(r.style).toContain('@media (prefers-reduced-motion:no-preference){');
    const before = r.style.split('@media')[0] ?? '';
    expect(before).not.toContain('opacity:0');
  });
  it('captures a chosen step in a static export, but not step 0', () => {
    const r = built(scene({ ...CYCLE, steps: [{ show: ['back'] }, { highlight: ['a'] }] }));
    expect(r.style).toContain('html:not(.pnx-print) .pnx-slide[data-pnx-step="1"]');
    expect(r.style).toContain(
      'html:not(.pnx-static):not(.pnx-print) .pnx-slide[data-pnx-step="0"]',
    );
  });
  it('puts a picture only from the deck folder and loads it like other images', () => {
    const r = built(
      scene({
        nodes: [{ id: 'pic', shape: 'image', image: 'images/overview.png', at: [300, 300] }],
      }),
    );
    expect(r.html).toMatch(/<img class="pnx-sc-img" src="[^"]*images\/overview\.png"/);
  });
  it('draws a slider that the deck page may drag and the steps may move', () => {
    const r = built(
      scene({
        nodes: [
          {
            id: 'cmp',
            shape: 'slider',
            at: [800, 360],
            before: { label: 'Before' },
            after: { label: 'After' },
            value: 10,
          },
        ],
        steps: [{ slider: 50 }, { slider: 90 }],
      }),
    );
    expect(r.html).toMatch(/data-shape="slider"[^>]* data-no-advance data-prevent-swipe/);
    expect(r.style).toContain('--pnx-sc-v:90');
    expect(r.style).toContain('--pnx-sc-v:10');
  });
});

describe('the geometry lint of a scene', () => {
  const findings = (fields: Partial<SceneFields> & Pick<SceneFields, 'nodes'>) => {
    const s = fields;
    return sceneFindings(s, buildScene(s)).map((i) => [i.code, i.severity]);
  };
  it('warns about overlap, the canvas edge, a crossing and a long label, never errors', () => {
    const list = findings({
      canvas: { w: 1000, h: 400 },
      nodes: [
        { id: 'a', label: 'A', at: [100, 200] },
        { id: 'b', label: 'B', at: [500, 200] },
        { id: 'c', label: 'C', at: [900, 200] },
        { id: 'd', label: 'D', at: [520, 220] },
        { id: 'e', label: 'Extraordinarily', at: [980, 380], size: [80, 60] },
      ],
      edges: [{ from: 'a', to: 'c' }],
    });
    const codes = list.map(([c]) => c);
    expect(codes).toEqual(
      expect.arrayContaining([
        'E_LINT_SCENE_NODE_OVERLAP',
        'E_LINT_SCENE_OUTSIDE_CANVAS',
        'E_LINT_SCENE_EDGE_CROSSES',
        'E_LINT_SCENE_LABEL_FIT',
      ]),
    );
    expect(list.every(([, severity]) => severity === 'warning')).toBe(true);
  });
  it('warns when too much moves at once', () => {
    const packets = Array.from({ length: 4 }, (_v, i) => ({
      id: `p${i}`,
      path: ['a', 'b'],
      count: 4,
      trail: 2,
    }));
    const list = findings({
      nodes: [
        { id: 'a', at: [100, 100] },
        { id: 'b', at: [600, 100] },
      ],
      edges: [{ from: 'a', to: 'b' }],
      packets,
    });
    expect(list.map(([c]) => c)).toContain('E_LINT_SCENE_MOTION_DENSITY');
  });
  it('is quiet for the clean cycle', () => {
    expect(findings({ ...CYCLE, nodes: CYCLE.nodes.map((n) => ({ ...n, label: n.id })) })).toEqual(
      [],
    );
  });
  it('reports the warnings with the slide number through the build', () => {
    const r = built(
      scene({
        nodes: [
          { id: 'a', at: [100, 100] },
          { id: 'b', at: [110, 110] },
        ],
      }),
    );
    expect(r.warnings.find((w) => w.code === 'E_LINT_SCENE_NODE_OVERLAP')?.slide).toBe(1);
  });
});
