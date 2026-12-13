/* The scene data of the journey. The words and the steps are on the slides in deck.md. This file
   holds what a slide cannot carry: how the city is generated, the moods, and per slide id the
   mood, the landmark, the camera and the data of a diagram.
   pnyx has no project data files that a script can read yet, so the data is a script. */
window.JOURNEY = {
  storageKey: 'ascentDeck',

  /* The city. seed: same seed, same city. spacing: distance between stops. sway: how far the route
     swings sideways. width: half width of the city. cell: grid cell (smaller is denser and slower).
     buildings.style: towers, slabs or needles. density, heights: how the city grows along the route. */
  world: {
    seed: 1957, spacing: 400, sway: 380, width: 900, cell: 24, buildingColor: '#1c1512',
    buildings: { style: 'needles' },
    density: { start: 0.1, end: 0.55, ramp: 2.2, edgeFade: [460, 380], startQuiet: [560, 0.5] },
    heights: { start: 8, end: 78, curve: 1.1, spikes: { base: 0.02, extra: 0.08, scale: [1.6, 1.2] } },
    ambientLinks: 420, water: true
  },

  /* Moods: zen/hor = sky at the top and the horizon, fog, ground, acc = accent, warm = lit windows,
     stars 0..1, lit = share of lit windows, den = fog density, grid = floor grid, sepia, bloom,
     sun = [dx, dy, dz, strength]. */
  moods: {
    launch:   { zen: '#05060c', hor: '#4a2312', fog: '#1a0e0a', acc: '#ff8a3d', warm: '#ffd29a', ground: '#0a0605', stars: 0.5, lit: 0.3, den: 0.0011, grid: 0.5, sepia: 0.15, bloom: 1.15, sun: [0.3, 0.04, -1, 0.9] },
    climb:    { zen: '#02030a', hor: '#1d2c5e', fog: '#0a1030', acc: '#ffc861', warm: '#ffe0a8', ground: '#05060d', stars: 0.9, lit: 0.3, den: 0.0009, grid: 0.6, sepia: 0, bloom: 1.1, sun: [0, 0.1, -1, 0] },
    orbit:    { zen: '#000000', hor: '#0c1b3c', fog: '#030712', acc: '#7ad7ff', warm: '#cfeaff', ground: '#02050b', stars: 1, lit: 0.5, den: 0.0004, grid: 0.6, sepia: 0, bloom: 1.1, sun: [0, 0.1, -1, 0] },
    moon:     { zen: '#050607', hor: '#505660', fog: '#1b1e24', acc: '#e8e8ea', warm: '#fff6e0', ground: '#0b0c0e', stars: 0.35, lit: 0.2, den: 0.0013, grid: 0.35, sepia: 0, bloom: 0.95, sun: [-0.4, 0.06, -1, 0.7] },
    deep:     { zen: '#000000', hor: '#12072a', fog: '#05020d', acc: '#b58cff', warm: '#e5d4ff', ground: '#030208', stars: 1, lit: 0.45, den: 0.00032, grid: 0.5, sepia: 0, bloom: 1.15, sun: [0, 0.1, -1, 0] },
    regolith: { zen: '#050607', hor: '#6a625a', fog: '#24211f', acc: '#f2eadb', warm: '#fff0d0', ground: '#0d0c0b', stars: 0.3, lit: 0.15, den: 0.0014, grid: 0.3, sepia: 0.2, bloom: 0.95, sun: [-0.5, 0.05, -1, 0.5] },
    mars:     { zen: '#12060a', hor: '#9a4226', fog: '#2e120c', acc: '#ff6a3d', warm: '#ffb07a', ground: '#140805', stars: 0.25, lit: 0.25, den: 0.0012, grid: 0.4, sepia: 0.1, bloom: 1.05, sun: [0.4, 0.05, -1, 1] },
    portal:   { zen: '#020a0b', hor: '#06383a', fog: '#031618', acc: '#44f0c8', warm: '#c8fff0', ground: '#020809', stars: 0.6, lit: 0.4, den: 0.0011, grid: 0.8, sepia: 0, bloom: 1.15, sun: [0, 0.1, -1, 0] },
    sunrise:  { zen: '#02040f', hor: '#ff8d4d', fog: '#2a1a26', acc: '#ffd07a', warm: '#ffe6c4', ground: '#06060d', stars: 0.6, lit: 0.3, den: 0.0009, grid: 0.5, sepia: 0, bloom: 1.1, sun: [0.12, 0.06, -1, 1.3] },
    void:     { zen: '#000000', hor: '#0b0b18', fog: '#04040a', acc: '#ffffff', warm: '#ffd8a0', ground: '#030305', stars: 1, lit: 0.55, den: 0.00034, grid: 0.4, sepia: 0, bloom: 1.15, sun: [0, 0.1, -1, 0] }
  },
  defaultMood: 'orbit',

  /* The closing sequence: seconds the lights take to go out; beacon: [x, y, z] of the last packet,
     null for the middle of the route; cams: optional cameras relative to the beacon. */
  closing: { seconds: 6.5, beacon: null },

  /* Voxel sculptures for the voxel landmark. Shapes: ellipsoid, box, cylinder, capsule. */
  models: {
    golf: {
      parts: [
        { shape: 'ellipsoid', c: [0, 0, 0], r: [15, 4.5, 15], color: '#8f8b84' },
        { shape: 'ellipsoid', c: [0, 9, 0], r: [3.6, 3.6, 3.6], color: '#f4f2ec' },
        { shape: 'cylinder', c: [0, 4.5, 0], r: 1.1, h: 2.5, color: '#e8a24a' }
      ]
    }
  },

  /* One entry per slide id. mood: a name from moods. landmark: nodes, mesh, hub, cables, halls,
     voxel, portal, orbits or boulevard, with options. cam: { az, el, dist, shift, lift } orbits the
     landmark. at: [x, z] places it exactly. diagram: the nodes, edges and per step flows. */
  scenes: {
    ascent: { mood: 'launch' },
    sputnik: { mood: 'launch', landmark: { kind: 'hub', label: 'SPUTNIK 1', height: 150, color: '#ffb066', links: 36 } },
    'reaching-orbit': {
      mood: 'climb', landmark: { kind: 'mesh', count: 9, radius: [70, 22], color: '#ffc861' },
      diagram: {
        color: '#ff8a3d', warn: '#ff4d5e',
        nodes: { pad: [62, 262, 'PAD'], stack: [188, 262, 'ROCKET'], leo: [318, 196, 'LOW ORBIT'], ground: [318, 58, 'GROUND'], iss: [462, 132, 'STATION'], burn: [462, 272, 'MOON BURN'], dest: [584, 200, 'ARRIVAL'] },
        edges: [['pad', 'stack'], ['stack', 'leo'], ['leo', 'ground'], ['leo', 'iss'], ['iss', 'dest'], ['leo', 'burn'], ['burn', 'dest']],
        steps: [
          { dim: ['ground', 'burn'], flows: [] },
          { dim: ['burn'], flows: [{ route: ['pad', 'stack', 'leo', 'ground', 'leo', 'stack', 'pad'], color: '#7ad7ff', size: 7, count: 1, speed: 0.16 }] },
          { dim: ['ground', 'burn'], flows: [
            { route: ['pad', 'stack', 'leo', 'iss', 'dest'], color: '#ff8a3d', size: 7, count: 4, speed: 0.14 },
            { route: ['dest', 'iss', 'leo', 'stack', 'pad'], color: '#ffffff', size: 4.5, count: 4, speed: 0.14, phase: 0.12 }] },
          { dim: ['ground'], cut: ['leo-iss'], flows: [
            { route: ['pad', 'stack', 'leo', 'burn', 'dest'], color: '#ff8a3d', size: 7, count: 4, speed: 0.14 },
            { route: ['dest', 'burn', 'leo', 'stack', 'pad'], color: '#ffffff', size: 4.5, count: 3, speed: 0.14, phase: 0.12 }] }
        ]
      }
    },
    'the-maths': { mood: 'orbit', cam: { shift: -90 }, landmark: { kind: 'halls', rows: 9, color: '#cfeaff' }, terminal: { palette: { text: '#ffcf8a', dim: '#8a6a45', accent: '#7ad7ff' } } },
    timeline: { mood: 'sunrise', landmark: { kind: 'boulevard', color: '#ff9a4d', colorEnd: '#b58cff' } },
    'the-moon': {
      mood: 'moon',
      landmark: { kind: 'nodes', color: '#e8e8ea', height: 46,
        nodes: [{ label: 'APOLLO 11', dx: 85, dz: 0 }, { label: 'APOLLO 12', dx: 42, dz: 74 }, { label: 'APOLLO 14', dx: -42, dz: 74 }, { label: 'APOLLO 15', dx: -85, dz: 0 }, { label: 'APOLLO 16', dx: -42, dz: -74 }, { label: 'APOLLO 17', dx: 42, dz: -74 }],
        links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] }
    },
    voyager: { mood: 'deep', landmark: { kind: 'cables', count: 9, length: 580, spread: 1520, color: '#b58cff' } },
    golf: { mood: 'regolith', landmark: { kind: 'voxel', model: 'golf', scale: 3.2, emit: { at: [0, 11, 0], count: 14, color: '#d6d2c8', size: 6, alpha: 0.25 } } },
    mars: { mood: 'mars', landmark: { kind: 'hub', label: 'JEZERO', height: 110, color: '#ff6a3d', links: 30 } },
    live: { mood: 'portal', landmark: { kind: 'portal', radius: 40, color: '#44f0c8' }, demo: { url: 'https://www.nasa.gov/', open: 'Open live demo', reset: 'Reset link' } },
    'low-orbit': { mood: 'sunrise', landmark: { kind: 'orbits', shells: 8, radius: 3020, color: '#ffd07a' } },
    landing: { mood: 'void' }
  }
};
