import type { DiagramMode } from '../lib/docs-diagrams.ts';
import { LOOK_DIAGRAM, LOOK_FALLBACK_COLOUR } from './generated.ts';

/** Colours of the site palette (src/styles/palette.css), written as hex because Mermaid reads hex. */
export const DIAGRAM_PALETTE: Record<DiagramMode, Record<string, string>> = LOOK_DIAGRAM;

/** Used when a diagram asks for a colour the palette does not name. */
export const FALLBACK_COLOUR = LOOK_FALLBACK_COLOUR;
