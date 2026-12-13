import type { SceneFields, Slide } from '@pnyx/core';
import { deckWith, fileOf, mustRender } from '../fixtures/deck';

/** A scene slide with the fields a test sets. */
export const scene = (
  fields: Partial<SceneFields> & Pick<SceneFields, 'nodes'>,
  id = 'scene',
): Slide => ({ type: 'scene', id, notes: '', ...fields }) as Slide;

/** A five node cycle with a travelling dot, the most common scene. */
export const CYCLE: Pick<SceneFields, 'layout' | 'nodes' | 'edges' | 'packets'> = {
  layout: 'row',
  nodes: ['a', 'b', 'c', 'd', 'e'].map((id) => ({
    id,
    shape: 'circle' as const,
    label: id.toUpperCase(),
  })),
  edges: [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
    { from: 'c', to: 'd' },
    { from: 'd', to: 'e' },
    { id: 'back', from: 'e', to: 'a', route: 'arc-over' as const },
  ],
  packets: [{ id: 'dot', path: ['a', 'b', 'c', 'd', 'e', 'a'], trail: 2 }],
};

/** Renders one slide and returns the page, the slide data and the scene's own stylesheet. */
export function built(slide: Slide) {
  const out = mustRender(deckWith([slide]));
  const html = fileOf(out, 'index.html');
  const data = /id="pnx-data">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}';
  const steps = (JSON.parse(data) as { slides: { steps?: number }[] }).slides[0]?.steps ?? 0;
  const css = fileOf(out, 'assets/deck.css');
  const scope = /<div class="pnx-sc (pnx-sc-[a-z0-9]+)"/.exec(html)?.[1] ?? 'none';
  // The rules of this scene: one line of the stylesheet, which starts with its scope class.
  const line = css
    .split('\n')
    .find(
      (l) =>
        l.startsWith(`.${scope}`) ||
        (l.startsWith('@media (prefers-reduced-motion:no-preference){') && l.includes(scope)),
    );
  const style = line ?? '';
  return { out, html, steps, style, css, warnings: out.warnings };
}
