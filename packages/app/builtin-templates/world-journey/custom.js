/* The scene data of the journey. The words and the steps are on the slides in deck.md. This file
   holds what a slide cannot carry: how the city is generated, the moods, and per slide id the
   mood, the landmark, the camera and the data of a diagram.
   pnyx has no project data files that a script can read yet, so the data is a script. */
window.JOURNEY = {
  storageKey: 'journeyDeck',

  /* The city. seed: same seed, same city. spacing: distance between stops. sway: how far the route
     swings sideways. width: half width of the city. cell: grid cell (smaller is denser and slower).
     buildings.style: towers, slabs or needles. density, heights: how the city grows along the route. */
  world: {
    seed: 42, spacing: 380, sway: 330, width: 900, cell: 22, buildingColor: '#131721',
    buildings: { style: 'towers' },
    density: { start: 0.18, end: 0.8, ramp: 2.6, edgeFade: [520, 380], startQuiet: [560, 0.55] },
    heights: { start: 5, end: 62, curve: 1.25, spikes: { base: 0.015, extra: 0.09, scale: [2.1, 1.6] } },
    ambientLinks: 720, water: true
  },

  /* Moods: zen/hor = sky at the top and the horizon, fog, ground, acc = accent, warm = lit windows,
     stars 0..1, lit = share of lit windows, den = fog density, grid = floor grid, sepia, bloom,
     sun = [dx, dy, dz, strength]. */
  moods: {
    night:  { zen: '#02030b', hor: '#122147', fog: '#070b1a', acc: '#5df2ff', warm: '#ffcf8a', ground: '#04060c', stars: 1, lit: 0.55, den: 0.00042, grid: 0.8, sepia: 0, bloom: 1.05, sun: [0, 0.1, -1, 0] },
    ember:  { zen: '#070402', hor: '#2c1808', fog: '#150c05', acc: '#ffae42', warm: '#ffc070', ground: '#070402', stars: 0.8, lit: 0.2, den: 0.0014, grid: 0.55, sepia: 0.32, bloom: 1.15, sun: [0, 0.1, -1, 0] },
    forest: { zen: '#010604', hor: '#073320', fog: '#03160d', acc: '#45ff9c', warm: '#d8ffb0', ground: '#020805', stars: 0.55, lit: 0.32, den: 0.0014, grid: 0.9, sepia: 0, bloom: 1.05, sun: [0, 0.1, -1, 0] },
    deep:   { zen: '#03050f', hor: '#12295e', fog: '#071232', acc: '#7fb0ff', warm: '#ffe2b0', ground: '#04060f', stars: 0.7, lit: 0.45, den: 0.0012, grid: 0.8, sepia: 0, bloom: 1.1, sun: [0, 0.1, -1, 0] },
    dusk:   { zen: '#07031a', hor: '#33185c', fog: '#13092c', acc: '#ffcf5a', warm: '#ffd9a0', ground: '#06040e', stars: 0.7, lit: 0.5, den: 0.0012, grid: 0.7, sepia: 0, bloom: 1.1, sun: [0, 0.1, -1, 0] },
    sea:    { zen: '#000611', hor: '#03405e', fog: '#012433', acc: '#2ee6ff', warm: '#9ff3ff', ground: '#010a12', stars: 0.45, lit: 0.4, den: 0.00075, grid: 0.6, sepia: 0, bloom: 1.1, sun: [0, 0.1, -1, 0] },
    mist:   { zen: '#0b1016', hor: '#4a5664', fog: '#262e38', acc: '#e3f6ff', warm: '#ffffff', ground: '#0a0e13', stars: 0, lit: 0.62, den: 0.0017, grid: 0.55, sepia: 0, bloom: 0.95, sun: [0, 0.1, -1, 0] },
    sunset: { zen: '#170722', hor: '#ff7b5c', fog: '#3e1828', acc: '#ffb08a', warm: '#ffe0b8', ground: '#120612', stars: 0.15, lit: 0.45, den: 0.0011, grid: 0.6, sepia: 0, bloom: 1.05, sun: [0.55, 0.05, -1, 1] },
    neon:   { zen: '#0d0016', hor: '#40104f', fog: '#1b0526', acc: '#ff45f0', warm: '#ffc4f5', ground: '#08020c', stars: 0.6, lit: 0.5, den: 0.0012, grid: 0.8, sepia: 0, bloom: 1.15, sun: [0, 0.1, -1, 0] },
    dawn:   { zen: '#060b2e', hor: '#ff9d63', fog: '#2a1e3a', acc: '#b9a6ff', warm: '#ffe6c4', ground: '#06060f', stars: 0.8, lit: 0.35, den: 0.0009, grid: 0.6, sepia: 0, bloom: 1.1, sun: [0.12, 0.06, -1, 1.2] },
    void:   { zen: '#000000', hor: '#0b1024', fog: '#04060d', acc: '#ffffff', warm: '#ffd8a0', ground: '#030408', stars: 1, lit: 0.6, den: 0.00034, grid: 0.45, sepia: 0, bloom: 1.15, sun: [0, 0.1, -1, 0] }
  },
  defaultMood: 'night',

  /* The closing sequence: seconds the lights take to go out; beacon: [x, y, z] of the last packet,
     null for the middle of the route; cams: optional cameras relative to the beacon. */
  closing: { seconds: 6.5, beacon: null },

  /* Voxel sculptures for the voxel landmark. Shapes: ellipsoid, box, cylinder, capsule. */
  models: {
    mug: {
      plinth: { size: [92, 8, 62], color: '#29141f' },
      parts: [
        { shape: 'cylinder', c: [0, 8, 0], r: 8.5, h: 8, color: '#f2d9cf', stripe: { y: [6, 7], color: '#ff6b8c' } },
        { shape: 'capsule', a: [8, 12, 0], b: [14, 11, 0], r: 1.6, color: '#f2d9cf' },
        { shape: 'capsule', a: [14, 11, 0], b: [14, 4, 0], r: 1.6, color: '#f2d9cf' },
        { shape: 'capsule', a: [14, 4, 0], b: [8, 3, 0], r: 1.6, color: '#f2d9cf' }
      ]
    }
  },

  /* One entry per slide id. mood: a name from moods. landmark: nodes, mesh, hub, cables, halls,
     voxel, portal, orbits or boulevard, with options. cam: { az, el, dist, shift, lift } orbits the
     landmark. at: [x, z] places it exactly. diagram: the nodes, edges and per step flows. */
  scenes: {
    journey: { mood: 'night' },
    statement: { mood: 'ember', landmark: { kind: 'hub', label: 'HUB', height: 165, color: '#8cb8ff' } },
    diagram: {
      mood: 'forest', landmark: { kind: 'mesh', count: 9, radius: [70, 22], color: '#45ff9c' },
      diagram: {
        color: '#45ff9c', warn: '#ff4d5e',
        nodes: { a: [62, 262, 'START'], b: [188, 262, 'HOP A'], c: [318, 196, 'HOP B'], d: [318, 58, 'LOOKUP'], e: [462, 132, 'FAST'], f: [462, 272, 'SLOW'], g: [584, 200, 'FINISH'] },
        edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['c', 'e'], ['e', 'g'], ['c', 'f'], ['f', 'g']],
        steps: [
          { dim: ['d', 'f'], flows: [] },
          { dim: ['f'], flows: [{ route: ['a', 'b', 'c', 'd', 'c', 'b', 'a'], color: '#7fb0ff', size: 7, count: 1, speed: 0.16 }] },
          { dim: ['d', 'f'], flows: [
            { route: ['a', 'b', 'c', 'e', 'g'], color: '#45ff9c', size: 7, count: 4, speed: 0.14 },
            { route: ['g', 'e', 'c', 'b', 'a'], color: '#ffffff', size: 4.5, count: 4, speed: 0.14, phase: 0.12 }] },
          { dim: ['d'], cut: ['c-e'], flows: [
            { route: ['a', 'b', 'c', 'f', 'g'], color: '#45ff9c', size: 7, count: 4, speed: 0.14 },
            { route: ['g', 'f', 'c', 'b', 'a'], color: '#ffffff', size: 4.5, count: 3, speed: 0.14, phase: 0.12 },
            { route: ['a', 'b', 'c', 'c~e'], color: '#45ff9c', size: 7, count: 1, speed: 0.2, vanish: { at: 0.6, until: 0.8, color: '#ff4d5e' } }] }
        ]
      }
    },
    terminal: { mood: 'deep', cam: { shift: -90 }, landmark: { kind: 'halls', rows: 9, color: '#e0f5ff' }, terminal: { palette: { text: '#7dffb1', dim: '#5b8a6c', accent: '#78a9ff' } } },
    timeline: { mood: 'dusk', landmark: { kind: 'boulevard', color: '#ff9e40', colorEnd: '#bf8cff' } },
    stats: {
      mood: 'mist',
      landmark: { kind: 'nodes', color: '#ff9e33', height: 52,
        nodes: [{ label: 'NODE A', dx: 30, dz: 85 }, { label: 'NODE B', dx: -65, dz: 42 }, { label: 'NODE C', dx: -70, dz: -78 }, { label: 'NODE D', dx: 97, dz: -52 }],
        links: [[0, 2], [0, 1], [1, 2], [2, 3]], callout: { link: [0, 2], html: '<b>"HELLO"</b>a label on a link', step: 0 } }
    },
    funny: { mood: 'sunset', landmark: { kind: 'voxel', model: 'mug', scale: 3.2, emit: { at: [8, 16, 0], count: 16, color: '#ffffff', size: 9, alpha: 0.22 } } },
    cables: { mood: 'sea', landmark: { kind: 'cables', count: 9, length: 580, spread: 1520, color: '#2ee6ff' } },
    demo: { mood: 'neon', landmark: { kind: 'portal', radius: 40, color: '#ff45f0' }, demo: { url: 'https://example.org/' } },
    orbits: { mood: 'dawn', landmark: { kind: 'orbits', shells: 8, radius: 3020, color: '#bfaeff' } },
    landing: { mood: 'void' }
  }
};
