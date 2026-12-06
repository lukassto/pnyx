import { listDemos } from './demos.ts';
import type { Demo } from './demos.ts';

/** Id of the example deck folder (`examples/showcase`) that tells the extensibility story. */
export const SHOWCASE_ID = 'showcase';

export const SHOWCASE_FEATURES = [
  { title: 'Animations', text: 'Named motion presets per slide, with a reduced-motion fallback.' },
  { title: 'Icons', text: 'An icon registry that a project can extend with its own SVG files.' },
  { title: 'Backgrounds', text: 'Slide backgrounds declared as data, not as CSS strings.' },
  { title: 'Custom layouts', text: 'A project adds a layout as a template with declared fields. It is checked like a built-in one.' },
  { title: 'Trust levels', text: 'Project code and templates run in the renderer only at the trust level the project grants.' },
] as const;

/** The showcase demo when its folder was built, otherwise undefined and the section stays out. */
export function findShowcase(demos: readonly Demo[] = listDemos()): Demo | undefined {
  return demos.find((demo) => demo.id === SHOWCASE_ID);
}
