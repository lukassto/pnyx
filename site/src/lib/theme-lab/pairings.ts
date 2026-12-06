/** Font pairings of the live editor. Families are the ones the demo pages embed (see scripts/live-demos.ts). */
interface Role {
  family: string;
  fallback: 'sans-serif' | 'serif' | 'monospace';
  cyrillicFallback: string;
}

export interface Pairing {
  id: string;
  label: string;
  body: Role;
  heading: Role;
  mono: Role;
}

const sans = (family: string): Role => ({ family, fallback: 'sans-serif', cyrillicFallback: 'Manrope' });
const serif = (family: string): Role => ({ family, fallback: 'serif', cyrillicFallback: 'Source Serif 4' });
const mono = (family: string): Role => ({ family, fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' });

export const PAIRINGS: readonly Pairing[] = [
  { id: 'geist', label: 'Geist with Geist Mono', body: sans('Geist'), heading: sans('Geist'), mono: mono('Geist Mono') },
  { id: 'inter', label: 'Inter with JetBrains Mono', body: sans('Inter'), heading: sans('Inter'), mono: mono('JetBrains Mono') },
  { id: 'editorial', label: 'Source Serif 4 and Source Sans 3', body: sans('Source Sans 3'), heading: serif('Source Serif 4'), mono: mono('JetBrains Mono') },
  { id: 'grotesk', label: 'Space Grotesk and Inter', body: sans('Inter'), heading: sans('Space Grotesk'), mono: mono('Geist Mono') },
  { id: 'manrope', label: 'Manrope with Geist Mono', body: sans('Manrope'), heading: sans('Manrope'), mono: mono('Geist Mono') },
];

export const findPairing = (id: string | null): Pairing | undefined => PAIRINGS.find((p) => p.id === id);

/** File id of a family in the embedded font set, for example `Source Serif 4` gives `sourceserif4`. */
export const fontId = (family: string): string => family.toLowerCase().replace(/[^a-z0-9]/g, '');
