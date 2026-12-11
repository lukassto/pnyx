'use strict';
/* =========================================================================
   World journey engine for pnyx decks (trust: custom).
   Raw WebGL2 renderer, 2D fallback, no libraries. It draws the city behind the
   slide stage and flies the camera to the stop of the slide pnyx shows. The
   slides, steps, notes, keys, overview and export belong to pnyx. The scene
   data (world, moods, landmarks, cameras) is read from window.JOURNEY, which
   scripts/world-data.js sets. Text and steps come from the slides.
   ========================================================================= */
const J = window.JOURNEY;
const stageEl = document.querySelector('.pnx-stage');
const slideEls = stageEl ? [...stageEl.querySelectorAll('.pnx-slide')] : [];
const LAYOUT_KIND = { 'stop': 'statement', 'stop-diagram': 'diagram', 'stop-terminal': 'terminal', 'stop-timeline': 'timeline', 'stop-demo': 'demo', 'stop-outro': 'outro' };
const textOf = (el, sel) => { const n = el.querySelector(sel); return n ? n.textContent.trim() : ''; };
function stopFromSlide(el, i) {
  const id = el.id.replace(/^s-/, ''), sc = (J.scenes || {})[id] || {};
  const kind = el.dataset.type === 'title' ? 'title' : LAYOUT_KIND[el.dataset.layout] || 'statement';
  let steps = 1;
  el.querySelectorAll('[data-build]').forEach(b => { steps = Math.max(steps, (+b.getAttribute('data-build') || 0) + 1); });
  const s = { ...sc, el, id, kind, steps, title: textOf(el, 'h1,h2,h3') || id, i };
  if (kind === 'demo') s.demo = s.demo || {};
  if (kind === 'timeline') s.timeline = { groups: steps, events: [...el.querySelectorAll('.ev')].map(li => [li.children[0].textContent, li.children[1].textContent]) };
  if (kind === 'terminal') {
    s.scripts = [];
    el.querySelectorAll('.tl').forEach(li => { const m = /^(\d+)\|(.)\|(.*)$/.exec(li.textContent.trim()); if (m) (s.scripts[+m[1]] = s.scripts[+m[1]] || []).push([m[3], m[2]]); });
    for (let k = 0; k < s.scripts.length; k++) s.scripts[k] = s.scripts[k] || [];
    s.steps = Math.max(s.steps, s.scripts.length);
  }
  if (kind === 'diagram') { s.captions = [...el.querySelectorAll('.dcap')].map(li => li.innerHTML); s.steps = Math.max(s.steps, s.captions.length); }
  return s;
}
const DECK = { world: J.world || {}, moods: J.moods, defaultMood: J.defaultMood, closing: J.closing || {}, models: J.models || {}, stops: slideEls.map(stopFromSlide) };
const $ = (s, r = document) => r.querySelector(s);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const QS = new URLSearchParams(location.search);
const store0 = {
  get(k, d) { try { const v = localStorage.getItem('x' + k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('x' + k, v); } catch (e) { /* storage unavailable */ } }
};
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry(DECK.world.seed || 1);
function h2(x, z) { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); return lerp(lerp(h2(xi, zi), h2(xi + 1, zi), u), lerp(h2(xi, zi + 1), h2(xi + 1, zi + 1), u), v); }
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

/* ---------------- vector + matrix ---------------- */
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
};
function perspective(fovy, asp, n, f) {
  const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
  return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]);
}
function viewMat(eye, x, y, z) {
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]);
}
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}
function project(m, p) {
  const x = p[0], y = p[1], z = p[2];
  const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [cx / cw, cy / cw, cw];
}
function bez3(a, b, c, d, t) { const s = 1 - t; return [0, 1, 2].map(k => s * s * s * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t * t * t * d[k]); }
function catmull(pts, step) { // sample a Catmull-Rom spline through pts every ~step units
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(V.dist(p1, p2) / step));
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map(k => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

/* =========================================================================
   Compile the content block: validate, fill defaults, place the stops along the
   route, build the camera poses. Nothing below this line has topic text.
   ========================================================================= */
function fail(msg) { throw new Error('Content block: ' + msg); }
const KINDS = ['title', 'statement', 'stats', 'funny', 'diagram', 'terminal', 'timeline', 'demo', 'outro'];
const LM_KINDS = ['nodes', 'mesh', 'hub', 'cables', 'halls', 'voxel', 'portal', 'orbits', 'boulevard'];
const KIND_LM = { statement: 'hub', stats: 'nodes', funny: 'voxel', diagram: 'mesh', terminal: 'halls', timeline: 'boulevard', demo: 'portal' };
const LM_Y = { nodes: 22, mesh: 28, hub: 80, boulevard: 0, cables: 0, halls: 6, voxel: 30, portal: 52, orbits: 0 };
const LM_CLEAR = { nodes: 170, mesh: 125, hub: 45, halls: 150, voxel: 95, portal: 85, orbits: 120, boulevard: 0, cables: 0 };
const LM_CAM = { nodes: [.55, .44, 270, 80], mesh: [-.35, .4, 320, -90], hub: [-.55, .1, 250, -30], cables: [.25, .42, 430, 0], halls: [.6, .48, 240, 70], voxel: [.62, .18, 200, 70], portal: [.3, .06, 175, 75] };
const BSTYLES = {
  towers: { footprint: { w: [11, 6], d: [11, 6] }, single: .45, clusterSize: 7.2, crown: .5, crownMin: 60, heightMul: 1 },
  slabs: { footprint: { w: [26, 14], d: [10, 5] }, single: .92, clusterSize: 9, crown: .08, crownMin: 40, heightMul: .55 },
  needles: { footprint: { w: [5, 3], d: [5, 3] }, single: .82, clusterSize: 4.2, crown: .85, crownW: .4, crownMin: 38, heightMul: 1.55 }
};
const MOOD_BASE = { stars: .8, lit: .4, den: .0012, grid: .7, sepia: 0, bloom: 1.1, sun: [0, .1, -1, 0] };
const MOOD_COLOURS = ['zen', 'hor', 'fog', 'acc', 'warm', 'ground'];

const Wd = { seed: 1, spacing: 380, sway: 330, width: 900, cell: 22, buildingColor: '#131721', ambientLinks: 720, water: true, ...DECK.world };
if (!BSTYLES[(Wd.buildings || {}).style || 'towers']) fail(`world.buildings.style must be one of: ${Object.keys(BSTYLES).join(', ')}.`);
const BS = { ...BSTYLES[(Wd.buildings || {}).style || 'towers'], ...(Wd.buildings || {}) };
const DENS = { start: .18, end: .8, ramp: 2.6, edgeFade: [520, 380], startQuiet: [560, .55], ...Wd.density };
const HGT = { start: 5, end: 62, curve: 1.25, ...Wd.heights, spikes: { base: .015, extra: .09, scale: [2.1, 1.6], ...((Wd.heights || {}).spikes) } };

function resolveMood(spec, where) {
  let m = spec === undefined ? DECK.defaultMood : spec;
  if (typeof m === 'string') { if (!DECK.moods[m]) fail(`${where}: mood "${m}" is not defined in moods.`); m = DECK.moods[m]; }
  else if (m && m.from) { if (!DECK.moods[m.from]) fail(`${where}: mood.from "${m.from}" is not defined in moods.`); m = { ...DECK.moods[m.from], ...m }; }
  m = { ...MOOD_BASE, ...m };
  for (const k of MOOD_COLOURS) if (!/^#[0-9a-f]{6}$/i.test(m[k] || '')) fail(`${where}: mood.${k} must be a #rrggbb colour.`);
  const o = { ...m, accHex: m.acc };
  for (const k of MOOD_COLOURS) o[k] = hex(m[k]);
  return o;
}
function blendMood(a, b, t) {
  const o = {};
  for (const k in a) {
    if (k === 'accHex') { o[k] = t < .5 ? a[k] : b[k]; continue; }
    o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t);
  }
  return o;
}
const colOf = (c, d) => c === 'acc' ? [-1, 0, 0] : hex(c || d); // "acc" follows the mood accent

function orbit(anchor, az, el, dist, shift = 0) {
  const pos = [anchor[0] + dist * Math.sin(az) * Math.cos(el), anchor[1] + dist * Math.sin(el), anchor[2] + dist * Math.cos(az) * Math.cos(el)];
  const f = V.norm(V.sub(anchor, pos)), r = V.norm(V.cross(f, [0, 1, 0]));
  return { pos, look: V.sub(anchor, V.mul(r, shift)) };
}

const STOPS = DECK.stops;
let LEN = 3000, WATER = [1e7, 1e7 + 1], BEACON = [0, 40, -1500];
const STRIPS = []; // axis-aligned strips kept free of buildings: { x, hw, z0, z1 }
function compileStops() {
  if (!Array.isArray(STOPS) || STOPS.length < 3) fail('the deck needs at least three slides: a title, one stop and an outro.');
  STOPS.forEach((s, i) => {
    const where = `slide ${i + 1} (${s.id})`;
    if ((s.kind === 'title') !== (i === 0)) fail(`${where}: only the first slide is a title.`);
    if ((s.kind === 'outro') !== (i === STOPS.length - 1)) fail(`${where}: only the last slide uses the stop-outro layout.`);
    let lm = s.landmark !== undefined ? s.landmark : KIND_LM[s.kind];
    if (typeof lm === 'string') lm = { kind: lm };
    if (s.kind === 'timeline') lm = { ...(lm || {}), kind: 'boulevard' };
    if (lm && !LM_KINDS.includes(lm.kind)) fail(`${where}: landmark kind "${lm.kind}" is unknown. Use one of: ${LM_KINDS.join(', ')}.`);
    if (lm && lm.kind === 'boulevard' && s.kind !== 'timeline') fail(`${where}: the boulevard landmark belongs to the stop-timeline layout.`);
    s.lm = (s.kind === 'title' || s.kind === 'outro') ? null : lm;
    s.dwell = s.dwell || 7.5;
    s.mood = resolveMood(s.mood, where);
  });
}

function layoutRoute() {
  const sp = Wd.spacing, sway = Wd.sway, road = [];
  let zc = 0, first = true;
  STOPS.forEach((s, i) => {
    if (!s.lm) return;
    const kind = s.lm.kind, gap = first ? sp * .8 : sp; first = false;
    let x = s.at ? s.at[0] : Math.round(sway * Math.sin(i * 1.75 + .6)), z;
    if (kind === 'boulevard') {
      if (!s.at) x = (x >= 0 ? 1 : -1) * Math.max(Math.abs(x), sway * 1.15);
      const n = s.timeline.events.length || 1, dz = s.lm.spacing || 62, evLen = 90 + (n - 1) * dz;
      z = s.at ? s.at[1] : zc - gap * .3;
      s.tl = { x, z0: z - 90, dz, evLen, n };
      STRIPS.push({ x, hw: 52, z0: z - evLen - 20, z1: z + 20 });
      road.push([x, 2, z - 20], [x, 2, z - evLen]);
      zc = Math.min(zc, z - evLen - 20);
      s.anchor = [x, LM_Y.boulevard, z];
    } else if (kind === 'cables') {
      const len = s.lm.length || 580;
      z = s.at ? s.at[1] : zc - len / 2 - 40;
      if (Wd.water && WATER[0] > 1e6) WATER = [z - len / 2 + 65, z + len / 2 - 65];
      s.cableZ = [z + len / 2, z - len / 2];
      road.push([x, 2, z]);
      zc = Math.min(zc, z - len / 2);
      s.anchor = [x, s.lm.y ?? LM_Y[kind], z];
    } else {
      z = s.at ? s.at[1] : zc - gap;
      road.push([x, 2, z]);
      zc = Math.min(zc, z);
      s.anchor = [x, s.lm.y ?? LM_Y[kind], z];
    }
  });
  if (!road.length) fail('at least one stop between the title and the outro needs a landmark.');
  LEN = Math.max(1500, -zc);
  const c = DECK.closing || {};
  BEACON = c.beacon || [0, 40, -LEN * .6];
  const f = road[0];
  return [[0, 2, 420], [f[0] * .5, 2, (420 + f[2]) / 2], ...road];
}

function camFrom(s, spec) {
  const a = s.anchor.slice(); a[1] += spec.lift || 0;
  if (spec.pos) return { pos: V.add(a, spec.pos), look: V.add(a, spec.look || [0, 0, 0]) };
  if (s.lm.kind === 'orbits') return { pos: V.add(a, [0, 70, 250]), look: V.add(a, [0, 430, -210]) };
  const d = LM_CAM[s.lm.kind];
  return orbit(a, spec.az ?? d[0], spec.el ?? d[1], spec.dist ?? d[2], spec.shift ?? d[3]);
}
function compilePoses() {
  const c = DECK.closing || {}, ov = Wd.overview || {};
  STOPS.forEach(s => {
    if (s.kind === 'title') s.poses = [{ pos: (ov.pos || [0, 700, 950]).slice(), look: (ov.look || [0, 0, -1000]).slice() }];
    else if (s.kind === 'outro') {
      const cams = c.cams || [{ pos: [0, 960, -2250], look: [0, -40, 250] }, { pos: [0, 390, -630], look: [0, 150, 0] }];
      s.poses = cams.map(k => ({ pos: V.add(BEACON, k.pos), look: V.add(BEACON, k.look) }));
    } else if (s.lm.kind === 'boulevard') {
      const K = s.timeline.groups, step = K > 1 ? Math.max(0, s.tl.evLen - 240) / (K - 1) : 0;
      s.poses = Array.from({ length: K }, (_, k) => { const z = s.anchor[2] - k * step; return { pos: [s.tl.x, 30, z], look: [s.tl.x, 26, z - 230] }; });
    } else {
      const specs = Array.isArray(s.cam) ? s.cam : [s.cam || {}];
      s.poses = specs.map(sp => camFrom(s, sp));
    }
  });
}
let BACKBONE;
try { compileStops(); BACKBONE = layoutRoute(); compilePoses(); } catch (err) { showFatal(err); throw err; }
const POSES = STOPS.map(s => s.poses);
const INTRO_POSE = Wd.intro || { pos: [0, 3300, 2600], look: [0, 0, -900] };
function showFatal(err) {
  const d = document.createElement('pre');
  d.style.cssText = 'position:fixed;inset:0;z-index:99;margin:0;padding:32px;background:#200;color:#fdd;font:16px/1.5 monospace;white-space:pre-wrap';
  d.textContent = String(err && err.message || err);
  document.body.appendChild(d);
}

const W = { boxes: [], ribbons: [], packets: [], labels: [], tops: [], lines: [], nBoxes: 0 };
const ACC = [-1, 0, 0]; // colour marker: use the current mood accent
function addBox(x, y, z, sx, sy, sz, c, kind, seed, dens) {
  W.boxes.push(x, y, z, sx, sy, sz, c[0], c[1], c[2], kind, seed, dens);
  if (W.hmap) { const k = Math.floor(x / 40) + ',' + Math.floor(z / 40); W.hmap.set(k, Math.max(W.hmap.get(k) || 0, y + sy)); }
}
function hAt(x, z) { let m = 0; const bx = Math.floor(x / 40), bz = Math.floor(z / 40); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) m = Math.max(m, W.hmap.get((bx + i) + ',' + (bz + j)) || 0); return m; }
function addRibbon(pts, col, alpha, width, flat = true) {
  let u = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k], b = pts[k + 1], L = V.dist(a, b), ua = u, ub = u + L; u = ub;
    for (const [s, e] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]])
      W.ribbons.push(a[0], a[1], a[2], b[0], b[1], b[2], s, e, e ? ub : ua, col[0], col[1], col[2], alpha, width);
  }
  if (flat) W.lines.push({ pts, col, alpha });
}
function addPacket(a0, a1, a2, speed, off, size, col, alpha, mode = 0) { W.packets.push(a0[0], a0[1], a0[2], a1[0], a1[1], a1[2], a2[0], a2[1], a2[2], speed, off, size, mode, col[0], col[1], col[2], alpha); }
function arc(a, b, h, n) {
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2], pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; pts.push([0, 1, 2].map(k => s * s * a[k] + 2 * s * t * c[k] + t * t * b[k])); }
  return { pts, c };
}
function streamPackets(pts, n, ups, size, col, alpha, pieceLen = 160) { // packets along a long polyline, in quadratic pieces
  const seg = []; let acc = 0; const key = [pts[0]];
  for (let i = 1; i < pts.length; i++) { acc += V.dist(pts[i], pts[i - 1]); if (acc >= pieceLen / 2) { key.push(pts[i]); acc = 0; } }
  if (key.length < 3) key.push(pts[pts.length - 1]);
  for (let i = 0; i + 2 < key.length; i += 2) seg.push([key[i], key[i + 1], key[i + 2]]);
  for (let k = 0; k < n; k++) {
    const s = seg[k % seg.length]; const L = V.dist(s[0], s[1]) + V.dist(s[1], s[2]);
    const c = V.sub(V.mul(s[1], 2), V.mul(V.add(s[0], s[2]), .5)); // control so the curve passes through s[1]
    addPacket(s[0], c, s[2], ups / L, rnd(), size, col, alpha);
  }
}
function circlePts(c, u, v, r, n) { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push(V.add(c, V.add(V.mul(u, Math.cos(a) * r), V.mul(v, Math.sin(a) * r)))); } return p; }

/* =========================================================================
   World generation: the city, the route, one landmark per stop
   ========================================================================= */
const cOf = (c, d, s) => c === 'acc' ? s.mood.acc.slice() : hex(c || d);
const dim = (c, k) => c.map(v => v * k);

const LM = {
  // named pillars joined by arcs; packets run along every link
  nodes(s, p) {
    const c = cOf(p.color, '#ff9e33', s), a = s.anchor, h = p.height || 52, pts = [];
    (p.nodes || []).forEach(n => {
      const x = a[0] + n.dx, z = a[2] + n.dz;
      addBox(x, 0, z, 8, h, 8, c, 1, rnd(), 1); addBox(x, 0, z, 22, 3, 22, dim(c, .35), 1, rnd(), 1);
      if (n.label) W.labels.push({ p: [x, h + 8, z], html: n.label, stop: s.i });
      pts.push([x, h, z]);
    });
    (p.links || []).forEach(([ai, bi]) => {
      const pa = pts[ai], pb = pts[bi]; if (!pa || !pb) return;
      const ar = arc(pa, pb, 50, 24); addRibbon(ar.pts, c, .9, 1.2);
      for (let q = 0; q < 4; q++) addPacket(q % 2 ? pa : pb, ar.c, q % 2 ? pb : pa, .16, q / 4, 4.5, c, 1);
      const co = p.callout;
      if (co && ((co.link[0] === ai && co.link[1] === bi) || (co.link[0] === bi && co.link[1] === ai))) W.labels.push({ p: ar.pts[7], html: co.html, stop: s.i, step: co.step || 0, cls: 'big' });
    });
  },
  // a ring of towers linked at random
  mesh(s, p) {
    const c = cOf(p.color, '#45ff9c', s), a = s.anchor, n = p.count || 9, [r0, rs] = p.radius || [70, 22], tw = [];
    for (let k = 0; k < n; k++) {
      const an = k / n * Math.PI * 2, r = r0 + (k % 3) * rs, x = a[0] + Math.cos(an) * r, z = a[2] + Math.sin(an) * r, h = 30 + (k * 37 % 50);
      addBox(x, 0, z, 6, h, 6, c, 1, rnd(), 1); tw.push([x, h, z]);
    }
    for (let i = 0; i < tw.length; i++) for (let j = i + 1; j < tw.length; j++) {
      if (!((j - i) === 1 || (j - i) === 3 || rnd() < .2)) continue;
      const ar = arc(tw[i], tw[j], 25, 16); addRibbon(ar.pts, c, .6, .9);
      for (let q = 0; q < 4; q++) addPacket(q % 2 ? tw[i] : tw[j], ar.c, q % 2 ? tw[j] : tw[i], .35 + rnd() * .3, rnd(), 3.4, c, 1);
    }
  },
  // one tall tower with links to rooftops in every direction and rings around it
  hub(s, p) {
    const c = cOf(p.color, '#8cb8ff', s), a = s.anchor, h = p.height || 165;
    addBox(a[0], 0, a[2], 10, h, 10, cOf(p.towerColor, '#ccE0ff', s), 1, .3, 1);
    if (p.label) W.labels.push({ p: [a[0], h + 7, a[2]], html: p.label, stop: s.i });
    const top = [a[0], h - 15, a[2]];
    const near = W.tops.filter(t => { const d = Math.hypot(t[0] - a[0], t[2] - a[2]); return d > 70 && d < 330; });
    for (let k = 0; k < (p.links ?? 42) && near.length; k++) {
      const t = near[Math.floor(rnd() * near.length)], d = Math.hypot(t[0] - top[0], t[2] - top[2]);
      const ar = arc(top, t, d * .15, 16); addRibbon(ar.pts, c, .55, .8);
      addPacket(top, ar.c, t, .25 + rnd() * .2, rnd(), 3, c, 1);
    }
    for (const f of [.24, .48, .73]) { const y = h * f; addRibbon(circlePts([a[0], y, a[2]], [1, 0, 0], [0, 0, 1], 18 + y * .1, 48), c, .7, .7); }
  },
  // the timeline: one pillar per event along a boulevard, taller towards the end
  boulevard(s, p) {
    const T = s.tl, cs = cOf(p.color, '#ff9e40', s), ce = cOf(p.colorEnd || p.color, '#bf8cff', s), n = T.n, ev = s.timeline.events;
    addRibbon([[T.x, .6, s.anchor[2]], [T.x, .6, s.anchor[2] - T.evLen - 30]], cs, .9, 1.4);
    const growth = p.growth ?? 48 / Math.max(n - 1, 1);
    ev.forEach(([y, t], i) => {
      const z = T.z0 - i * T.dz, side = i % 2 ? 1 : -1, x = T.x + side * 36, h = 14 + i * growth, c = V.lerp(cs, ce, n > 1 ? i / (n - 1) : 0);
      addBox(x, 0, z, 5, h, 5, c, 1, rnd(), 1);
      addRibbon([[T.x, .7, z], [x, .7, z]], c, .9, 1);
      W.labels.push({ p: [x, h + 4, z], html: `<b>${y}</b>${t}`, stop: s.i, tl: true });
    });
  },
  // parallel streams of packets across a lake
  cables(s, p) {
    const c = cOf(p.color, '#2ee6ff', s), n = p.count || 9, spread = p.spread || 1520, len = p.length || 580, [zA] = s.cableZ;
    for (let k = 0; k < n; k++) {
      const x0 = -spread / 2 + k * (spread / Math.max(n - 1, 1)) + (rnd() - .5) * 60, drift = (rnd() - .5) * 260, pts = [];
      for (let z = zA; z >= zA - len; z -= 10) { const t = (zA - z) / len; pts.push([x0 + drift * t + Math.sin(z * .012 + k) * 28, .5, z]); }
      addRibbon(pts, c, 1, 2.4); streamPackets(pts, 26, 120, 3.4, c, 1, 120);
      addBox(pts[6][0], 0, pts[6][2], 8, 6, 8, c, 1, rnd(), 1); addBox(pts[pts.length - 7][0], 0, pts[pts.length - 7][2], 8, 6, 8, c, 1, rnd(), 1);
    }
  },
  // four halls of racks with a status light on every rack
  halls(s, p) {
    const a = s.anchor, rack = [.1, .12, .15], white = cOf(p.color, '#e0f5ff', s);
    for (const [hx, hz] of [[-70, -45], [10, -45], [-70, 30], [10, 30]]) {
      const ox = a[0] + hx, oz = a[2] + hz;
      for (let r = 0; r < (p.rows || 9); r++) addBox(ox + r * 7, 0, oz + 3, 3, 9, 44, rack, 2, rnd(), 1);
      for (const [y, al, w] of [[.6, .7, .8], [13, .35, .6]]) addRibbon([[ox - 6, y, oz - 22], [ox + 62, y, oz - 22], [ox + 62, y, oz + 28], [ox - 6, y, oz + 28], [ox - 6, y, oz - 22]], white, al, w);
    }
    for (let k = 0; k < 5; k++) addBox(a[0] - 110, 0, a[2] - 60 + k * 26, 16, 22, 16, [.2, .23, .27], 0, rnd(), .3);
    for (let k = 0; k < 14; k++) {
      const q = [a[0] + (rnd() - .5) * 120, 14, a[2] + (rnd() - .5) * 100], t = W.tops[Math.floor(rnd() * W.tops.length)];
      if (!t || Math.hypot(t[0] - q[0], t[2] - q[2]) > 600) continue;
      const ar = arc(q, t, 60, 20); addRibbon(ar.pts, white, .4, .7); addPacket(q, ar.c, t, .3, rnd(), 3, white, 1);
    }
  },
  // a sculpture of simple shapes, voxelised, with packets rising from it
  voxel(s, p) {
    const M = (DECK.models || {})[p.model];
    if (!M) fail(`stops[${s.i}].landmark.model "${p.model}" is not defined in models.`);
    const vs = p.scale || 3.2, a = s.anchor, pl = M.plinth, baseY = pl ? pl.size[1] : 0;
    if (pl) addBox(a[0] + (pl.dx || 0), 0, a[2], pl.size[0], pl.size[1], pl.size[2], hex(pl.color || '#29141f'), 0, .5, .2);
    const sq = (v) => v * v;
    const inShape = (q, x, y, z) => {
      if (q.shape === 'ellipsoid') return sq((x - q.c[0]) / q.r[0]) + sq((y - q.c[1]) / q.r[1]) + sq((z - q.c[2]) / q.r[2]) <= 1;
      if (q.shape === 'box') return Math.abs(x - q.c[0]) <= q.h[0] && Math.abs(y - q.c[1]) <= q.h[1] && Math.abs(z - q.c[2]) <= q.h[2];
      if (q.shape === 'cylinder') return sq(x - q.c[0]) + sq(z - q.c[2]) <= sq(q.r) && Math.abs(y - q.c[1]) <= q.h;
      if (q.shape === 'capsule') {
        const ab = V.sub(q.b, q.a), ap = V.sub([x, y, z], q.a), t = clamp(V.dot(ap, ab) / (V.dot(ab, ab) || 1), 0, 1);
        return V.dist([x, y, z], V.add(q.a, V.mul(ab, t))) <= q.r;
      }
      fail(`model "${p.model}": unknown shape "${q.shape}". Use ellipsoid, box, cylinder or capsule.`);
    };
    const parts = M.parts.map(q => ({ ...q, rgb: hex(q.color || '#dddddd') }));
    const hit = (x, y, z) => y < 0 ? null : parts.find(q => inShape(q, x, y, z)) || null;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    parts.forEach(q => { // bounding box of every shape, in voxels
      const pts = q.shape === 'capsule' ? [q.a, q.b] : [q.c], e = q.shape === 'ellipsoid' ? q.r : q.shape === 'box' ? q.h : q.shape === 'cylinder' ? [q.r, q.h, q.r] : [q.r, q.r, q.r];
      pts.forEach(pt => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pt[k] - e[k]); hi[k] = Math.max(hi[k], pt[k] + e[k]); } });
    });
    for (let x = Math.floor(lo[0]) - 1; x <= Math.ceil(hi[0]) + 1; x++) for (let y = Math.max(0, Math.floor(lo[1]) - 1); y <= Math.ceil(hi[1]) + 1; y++) for (let z = Math.floor(lo[2]) - 1; z <= Math.ceil(hi[2]) + 1; z++) {
      const q = hit(x, y, z); if (!q) continue;
      if (hit(x + 1, y, z) && hit(x - 1, y, z) && hit(x, y + 1, z) && hit(x, y - 1, z) && hit(x, y, z + 1) && hit(x, y, z - 1)) continue;
      const st = q.stripe, inStripe = st && y >= st.y[0] && y <= st.y[1] && (!st.x || (x > st.x[0] && x < st.x[1]));
      const c = inStripe ? hex(st.color) : dim(q.rgb, .82 + .1 * ((x + y + z) & 1));
      addBox(a[0] + x * vs, baseY + y * vs, a[2] + z * vs, vs, vs, vs, c, 1, rnd(), 1);
    }
    const e = p.emit;
    if (e) {
      const sp = [a[0] + e.at[0] * vs, baseY + e.at[1] * vs, a[2] + e.at[2] * vs], n = e.count || 16;
      for (let k = 0; k < n; k++) addPacket(sp, V.add(sp, [8 + rnd() * 12, 26, (rnd() - .5) * 20]), V.add(sp, [(rnd() - .5) * 40 + 20, 62 + rnd() * 20, (rnd() - .5) * 30]), .12 + rnd() * .06, k / n, e.size || 9, hex(e.color || '#ffffff'), e.alpha ?? .22);
    }
  },
  // a glowing ring that faces the camera, with a swirl of packets
  portal(s, p) {
    const a = s.anchor, pp = s.poses[0], pf = V.norm(V.sub(a, pp.pos)), pu = V.norm(V.cross(pf, [0, 1, 0])), c = cOf(p.color, '#ff45f0', s), R = p.radius || 40;
    const light = c.map(v => v + (1 - v) * .7);
    [[R, c, 1, 1.8], [R * .825, light, .6, .8], [R * 1.175, c, .45, .8]].forEach(([r, col, al, w]) => addRibbon(circlePts(a, pu, [0, 1, 0], r, 96), col, al, w));
    for (let k = 0; k < 90; k++) { const r = R * .9 + rnd() * R * .35; addPacket(a, V.mul(pu, r), [0, r, 0], (k % 2 ? 1 : -1) * (.04 + rnd() * .05), rnd(), 2.6, c, 1, 1); }
    for (let k = 0, tries = 0; k < 40 && tries < 4000 && W.tops.length; tries++) {
      const t = W.tops[Math.floor(rnd() * W.tops.length)]; if (Math.hypot(t[0] - a[0], t[2] - a[2]) > 500) continue;
      k++; addPacket(t, V.add(V.lerp(t, a, .5), [0, 80, 0]), a, .2 + rnd() * .2, rnd(), 3, c, 1);
    }
  },
  // shells of moving packets over the horizon
  orbits(s, p) {
    const a = s.anchor, C = [a[0], a[1] - (p.drop || 2600), a[2] - 50], R = p.radius || 3020, c = cOf(p.color, '#bfaeff', s), shells = p.shells || 8, sats = p.satellites || 34;
    for (let k = 0; k < shells; k++) {
      const tilt = -.5 + k * .14, yaw = k * .4 - 1.2;
      const n = V.norm([Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt) * .3, Math.cos(yaw) * Math.cos(tilt)]);
      const u = V.norm(V.cross(n, [0, 1, 0])), v = V.norm(V.cross(u, n)), rr = R + k * 18;
      const pts = circlePts(C, u, v, rr, 220).filter(q => q[1] > a[1] - 200);
      for (let i = 0, run = []; i <= pts.length; i++) { const q = pts[i]; if (q && (run.length === 0 || V.dist(q, run[run.length - 1]) < 200)) run.push(q); else { if (run.length > 1) addRibbon(run, c, .38, 1.6); run = q ? [q] : []; } }
      for (let i = 0; i < sats; i++) addPacket(C, V.mul(u, rr), V.mul(v, rr), .004 + k * .0002, i / sats + k * .01, 9, [1, .95, .9], 1, 1);
    }
  }
};

function buildWorld() {
  const clear = [], zone = (x, z, r) => clear.push([x, z, r]);
  const lmStops = STOPS.filter(s => s.lm);
  lmStops.forEach(s => { const r = s.lm.clear ?? LM_CLEAR[s.lm.kind]; if (r) zone(s.anchor[0], s.anchor[2], r); });
  POSES.forEach(ps => ps.forEach(p => { if (p.pos[1] < 260) zone(p.pos[0], p.pos[2], 55); }));
  zone(BEACON[0], BEACON[2], 50);
  // route corridor: the buildings stay out of the packet's road
  const bb = catmull(BACKBONE, 12), bucket = new Map();
  bb.forEach(p => { const k = Math.floor(p[0] / 40) + ',' + Math.floor(p[2] / 40); if (!bucket.has(k)) bucket.set(k, []); bucket.get(k).push(p); });
  const nearBB = (x, z, r) => { const bx = Math.floor(x / 40), bz = Math.floor(z / 40); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = bucket.get((bx + i) + ',' + (bz + j)); if (l) for (const p of l) if (Math.hypot(p[0] - x, p[2] - z) < r) return true; } return false; };
  const blocked = (x, z, pad) => {
    if (z < WATER[1] + 15 && z > WATER[0] - 15) return true;
    for (const t of STRIPS) if (Math.abs(x - t.x) < t.hw && z < t.z1 && z > t.z0) return true;
    for (const c of clear) if (Math.hypot(x - c[0], z - c[1]) < c[2] + pad) return true;
    return nearBB(x, z, 9 + pad);
  };
  // keep sight lines open: a corridor from behind each camera pose to its subject
  const corr = [];
  POSES.forEach(ps => ps.forEach(p => { if (p.pos[1] > 260) return; const f = V.norm([p.look[0] - p.pos[0], 0, p.look[2] - p.pos[2]]); corr.push([p.pos[0] - f[0] * 160, p.pos[2] - f[2] * 160, p.look[0], p.look[2]]); }));
  const segD = (x, z, c) => { const dx = c[2] - c[0], dz = c[3] - c[1], l2 = dx * dx + dz * dz || 1; const t = clamp(((x - c[0]) * dx + (z - c[1]) * dz) / l2, 0, 1); return Math.hypot(x - c[0] - dx * t, z - c[1] - dz * t); };
  const campus = lmStops.filter(s => s.lm.kind !== 'boulevard' && s.lm.kind !== 'cables').map(s => s.anchor);
  const CELL = Wd.cell, NX = Math.ceil(2 * Wd.width / CELL), NZ = Math.ceil((640 + LEN + 650) / CELL), base = hex(Wd.buildingColor);
  const [fw0, fw1] = BS.footprint.w, [fd0, fd1] = BS.footprint.d, sp = HGT.spikes;
  W.hmap = new Map();
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const cx = -Wd.width + i * CELL + CELL / 2, cz = 640 - j * CELL - CELL / 2;
    const era = clamp((380 - cz) / (380 + LEN), 0, 1);
    const m = noise(cx * .006, cz * .006), m2 = noise(cx * .02 + 9, cz * .02 - 3);
    let p = (DENS.start + (DENS.end - DENS.start) * smooth(clamp(era * DENS.ramp, 0, 1))) * (.45 + .9 * m) * (1 - smooth(clamp((Math.abs(cx) - DENS.edgeFade[0]) / DENS.edgeFade[1], 0, 1)));
    if (cz > -DENS.startQuiet[0]) p *= DENS.startQuiet[1];
    if (rnd() > p) continue;
    if (blocked(cx, cz, 8)) continue;
    let cd = 1e9; for (const c of corr) cd = Math.min(cd, segD(cx, cz, c));
    if (cd < 30) continue;
    let hb = (HGT.start + (HGT.end - HGT.start) * Math.pow(era, HGT.curve)) * (.45 + m2 * 1.1) * BS.heightMul;
    if (rnd() < sp.base + sp.extra * era * m) hb *= sp.scale[0] + rnd() * sp.scale[1];
    for (const c of campus) hb *= lerp(.22, 1, smooth(clamp((Math.hypot(cx - c[0], cz - c[2]) - 120) / 320, 0, 1)));
    hb *= lerp(.35, 1, smooth(clamp((cd - 30) / 160, 0, 1)));
    const shade = .7 + rnd() * .5, col = dim(base, shade);
    if (rnd() < BS.single || hb > 70 * BS.heightMul) {
      const sx = fw0 + rnd() * fw1, sz = fd0 + rnd() * fd1, h = Math.max(4, hb * (.7 + rnd() * .6));
      addBox(cx, 0, cz, sx, h, sz, col, 0, rnd(), rnd());
      W.tops.push([cx, h, cz]);
      if (h > BS.crownMin && rnd() < BS.crown) addBox(cx, h, cz, sx * (BS.crownW ?? .6), h * (.12 + rnd() * .15), sz * (BS.crownW ?? .6), col, 0, rnd(), rnd());
    } else {
      const o = BS.clusterSize * .64;
      for (const [ox, oz] of [[-o, -o], [o, -o], [-o, o], [o, o]]) {
        if (rnd() < .2) continue;
        const h = Math.max(3, hb * (.35 + rnd() * .7));
        addBox(cx + ox, 0, cz + oz, BS.clusterSize, h, BS.clusterSize, col, 0, rnd(), rnd());
        if (rnd() < .3) W.tops.push([cx + ox, h, cz + oz]);
      }
    }
  }
  // ambient cables between rooftops
  const tops = W.tops.filter(t => t[1] > 14);
  for (let k = 0; k < Wd.ambientLinks && tops.length > 2; k++) {
    const a = tops[Math.floor(rnd() * tops.length)];
    let b = null;
    for (let tries = 0; tries < 12; tries++) { const c = tops[Math.floor(rnd() * tops.length)]; const d = Math.hypot(c[0] - a[0], c[2] - a[2]); if (d > 50 && d < 260) { b = c; break; } }
    if (!b) continue;
    const d = Math.hypot(b[0] - a[0], b[2] - a[2]), ar = arc(a, b, d * .28 + 8, 12);
    addRibbon(ar.pts, ACC, .32, .55, k % 2 === 0);
    const n = 1 + Math.floor(rnd() * 3);
    for (let q = 0; q < n; q++) { const dirn = rnd() < .5; addPacket(dirn ? a : b, ar.c, dirn ? b : a, (40 + rnd() * 60) / (d * 1.2), rnd(), 2.4, ACC, .9); }
  }
  // the route: the packet's road
  addRibbon(bb, ACC, .9, 1.6);
  streamPackets(bb, 160, 90, 3.2, ACC, 1);
  lmStops.forEach(s => LM[s.lm.kind](s, s.lm));
  W.nBoxes = W.boxes.length / 12;
}

const GLSL_COMMON = `
uniform vec3 uCam; uniform vec3 uFog; uniform float uFogDen; uniform vec3 uEnd; uniform float uTime;
float fogF(vec3 w){ float d=length(w-uCam); float f=1.0-exp(-pow(d*uFogDen,1.55)); float hf=mix(0.72,1.0,exp(-max(w.y,0.0)*0.004)); return clamp(f*hf,0.0,1.0); }
float endMask(vec3 w){ return 1.0-smoothstep(uEnd.z-20.0,uEnd.z+70.0,length(w.xz-uEnd.xy)); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
const SH = {
  skyV: `#version 300 es
layout(location=0) in vec2 aP; out vec2 vP; void main(){ vP=aP; gl_Position=vec4(aP,1.0,1.0); }`,
  skyF: `#version 300 es
precision highp float; in vec2 vP; out vec4 o;
uniform vec3 uRight,uUp,uFwd,uZen,uHor,uFog; uniform float uTanH,uAsp,uStars,uTime; uniform vec4 uSun;
float h31(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d=normalize(uFwd+vP.x*uTanH*uAsp*uRight+vP.y*uTanH*uUp);
  float y=d.y;
  vec3 col=mix(uHor,uZen,pow(clamp(y,0.0,1.0),0.42));
  col+=uHor*0.35*exp(-abs(y)*22.0);
  col=mix(col,uFog,1.0-smoothstep(-0.09,0.012,y));
  vec3 sd=normalize(uSun.xyz); float s=max(dot(d,sd),0.0);
  col+=uSun.w*(pow(s,600.0)*2.0+pow(s,40.0)*0.35+pow(s,6.0)*0.12)*vec3(1.0,0.78,0.55);
  if(uStars>0.001){
    vec3 p=d*170.0; vec3 c=floor(p); vec3 f=fract(p)-0.5; float h=h31(c);
    if(h>0.955){
      vec3 off=(vec3(h31(c+1.3),h31(c+2.7),h31(c+5.1))-0.5)*0.55; float dd=length(f-off);
      float tw=0.65+0.35*sin(uTime*(0.8+h*3.0)+h*60.0);
      vec3 sc=mix(vec3(0.7,0.82,1.0),vec3(1.0,0.88,0.75),h31(c+8.0));
      col+=smoothstep(0.16,0.0,dd)*tw*uStars*smoothstep(-0.02,0.2,y)*sc*(0.6+2.0*(h-0.955)/0.045);
    }
  }
  o=vec4(col,1.0);
}`,
  groundV: `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uCam; out vec3 vW;
void main(){ vec3 w=vec3(floor(uCam.x/110.0)*110.0+aP.x*7000.0,0.0,floor(uCam.z/110.0)*110.0+aP.y*7000.0); vW=w; gl_Position=uVP*vec4(w,1.0); }`,
  groundF: `#version 300 es
precision highp float; in vec3 vW; out vec4 o;
uniform vec3 uAcc,uGround,uHor; uniform float uGrid; uniform vec2 uOcean;
${GLSL_COMMON}
float gridL(vec2 p,float s){ vec2 q=p/s; vec2 g=abs(fract(q-0.5)-0.5)/max(fwidth(q),1e-4); return 1.0-min(min(g.x,g.y),1.0); }
void main(){
  vec2 p=vW.xz; float d=length(vW-uCam);
  float fade=exp(-d*0.0011);
  float l1=gridL(p+11.0,22.0), l2=gridL(p,110.0);
  vec3 col=uGround+uAcc*(l1*0.07+l2*0.18)*uGrid*fade+uHor*0.04;
  float w=smoothstep(uOcean.x,uOcean.x+40.0,p.y)*(1.0-smoothstep(uOcean.y-40.0,uOcean.y,p.y));
  float wave=sin(p.x*0.045+uTime*0.7+sin(p.y*0.05+uTime*0.3)*2.0)*sin(p.y*0.08-uTime*0.5);
  vec3 water=vec3(0.0,0.012,0.024)+uHor*0.06+uAcc*smoothstep(0.8,1.0,wave)*0.07*fade;
  col=mix(col,water,w);
  float shore=w*(1.0-w)*4.0; col+=uAcc*shore*0.12;
  col*=mix(1.0,endMask(vW),0.85);
  col=mix(col,uFog,fogF(vW));
  o=vec4(col,1.0);
}`,
  boxV: `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec3 iP; layout(location=3) in vec3 iS; layout(location=4) in vec4 iC; layout(location=5) in vec2 iE;
uniform mat4 uVP; out vec3 vW; out vec3 vN; out vec3 vL; flat out vec4 vC; flat out vec2 vE; flat out vec3 vS;
void main(){ vec3 l=aP*iS; vec3 w=iP+l; vW=w; vN=aN; vL=l; vC=iC; vE=iE; vS=iS; gl_Position=uVP*vec4(w,1.0); }`,
  boxF: `#version 300 es
precision highp float; in vec3 vW; in vec3 vN; in vec3 vL; flat in vec4 vC; flat in vec2 vE; flat in vec3 vS; out vec4 o;
uniform vec3 uAcc,uWarm,uHorL; uniform float uLit;
${GLSL_COMMON}
void main(){
  float kind=vC.a; vec3 base=vC.rgb; float seed=vE.x; vec3 n=normalize(vN);
  float lam=0.35+0.65*max(dot(n,normalize(vec3(0.4,0.85,0.3))),0.0);
  vec2 uv; float hw;
  if(abs(n.x)>0.5){ uv=vec2(vL.z,vL.y); hw=vS.z*0.5; } else if(abs(n.z)>0.5){ uv=vec2(vL.x,vL.y); hw=vS.x*0.5; } else { uv=vL.xz; hw=0.0; }
  float em=endMask(vW); vec3 col;
  if(kind<0.5){
    col=base*lam*0.9+uHorL*0.10*max(n.y,0.0)+uHorL*0.05;
    if(abs(n.y)<0.5){
      vec2 cs=vec2(3.0,4.2); vec2 c=floor(uv/cs); vec2 f=fract(uv/cs);
      float lod=smoothstep(0.3,0.9,length(fwidth(uv/cs)));
      float win=step(0.2,f.x)*step(f.x,0.8)*step(0.26,f.y)*step(f.y,0.76)*step(1.0,c.y);
      float face=n.x+n.z*2.0;
      float r=h21(c+vec2(seed*17.0+face*3.1,seed*5.0));
      float lit=step(r,uLit*(0.45+0.9*vE.y));
      float r2=h21(c+seed+9.0); float fl=r2>0.985?step(0.5,fract(uTime*0.2+r2*10.0)):1.0;
      vec3 wc=mix(uWarm,uAcc,step(0.64,h21(c*1.7+seed)));
      vec3 near=win*lit*fl*wc*(0.55+0.55*r);
      vec3 far=mix(uWarm,uAcc,0.36)*0.42*clamp(uLit*(0.45+0.9*vE.y),0.0,1.0)*0.85*step(4.2,vL.y);
      col+=mix(near,far,lod)*em;
      float ex=smoothstep(0.4,0.0,hw-abs(uv.x)); float tp=smoothstep(0.6,0.0,vS.y-vL.y);
      col+=uAcc*(ex*0.07+tp*0.5)*em;
    } else {
      vec2 dd=vS.xz*0.5-abs(vL.xz); col+=uAcc*smoothstep(0.7,0.0,min(dd.x,dd.y))*0.45*em;
      float lodr=smoothstep(0.25,1.6,length(fwidth(vW.xz)));
      col+=mix(uWarm,uAcc,step(0.6,seed))*lodr*clamp(uLit*(0.3+1.1*vE.y),0.0,1.0)*(0.25+0.35*h21(vec2(seed,3.0)))*em;
    }
  } else if(kind<1.5){
    float e;
    if(abs(n.y)<0.5) e=min(hw-abs(uv.x),min(uv.y,vS.y-uv.y)); else { vec2 dd=vS.xz*0.5-abs(vL.xz); e=min(dd.x,dd.y); }
    float edge=smoothstep(0.45,0.0,e);
    float g=0.85+0.15*sin(uTime*1.4+seed*6.28);
    float grad=0.7+0.45*clamp(vL.y/max(vS.y,1.0),0.0,1.0);
    col=base*((0.3+0.55*lam)*grad*g+edge*0.55);
    col*=mix(0.25,1.0,em);
  } else {
    col=base*lam*0.5;
    if(abs(n.y)<0.5){
      vec2 c=floor(uv/vec2(1.1,1.2)); vec2 f=fract(uv/vec2(1.1,1.2));
      float dm=smoothstep(0.36,0.12,length(f-0.5));
      float r=h21(c+seed*31.0); float bl=step(0.45,fract(uTime*(0.4+r*2.5)+r*7.0));
      vec3 lc=r>0.94?vec3(1.0,0.35,0.25):uAcc;
      col+=dm*bl*lc*step(0.5,r)*em*step(0.6,vL.y)*step(vL.y,vS.y-0.6);
    } else { vec2 dd=vS.xz*0.5-abs(vL.xz); col+=uAcc*smoothstep(0.4,0.0,min(dd.x,dd.y))*0.3*em; }
  }
  if(kind<0.5||kind>1.5) col*=mix(0.1,1.0,em);
  col=mix(col,uFog,fogF(vW));
  o=vec4(col,1.0);
}`,
  ribV: `#version 300 es
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec3 aS; layout(location=3) in vec4 aC; layout(location=4) in float aW;
uniform mat4 uVP; uniform vec2 uRes; uniform float uFocal; uniform vec3 uAcc;
out vec4 vC; out float vSide; out float vU; out vec3 vW; out float vPx;
void main(){
  vec4 ca=uVP*vec4(aA,1.0), cb=uVP*vec4(aB,1.0);
  vSide=aS.x; vU=aS.z; vW=aS.y>0.5?aB:aA; vC=vec4(aC.r<0.0?uAcc:aC.rgb,aC.a);
  if(ca.w<1.0||cb.w<1.0){ gl_Position=vec4(2.0,2.0,2.0,1.0); vPx=0.0; return; }
  vec4 c=aS.y>0.5?cb:ca;
  vec2 sa=ca.xy/ca.w*uRes, sb=cb.xy/cb.w*uRes;
  vec2 dir=sb-sa; dir=length(dir)>1e-4?normalize(dir):vec2(1.0,0.0);
  vec2 nr=vec2(-dir.y,dir.x);
  float px=clamp(aW*uFocal/c.w,1.1,16.0); vPx=px;
  c.xy+=nr*px*aS.x/uRes*c.w;
  gl_Position=c;
}`,
  ribF: `#version 300 es
precision highp float; in vec4 vC; in float vSide; in float vU; in vec3 vW; in float vPx; out vec4 o;
${GLSL_COMMON}
void main(){
  float core=1.0-abs(vSide); float a=pow(core,1.4);
  float pulse=smoothstep(0.86,1.0,fract(vU/70.0-uTime*0.55));
  float thin=clamp(vPx/2.0,0.35,1.0);
  vec3 col=vC.rgb*(0.85+1.3*pulse)*a*vC.a*thin*endMask(vW)*(1.0-fogF(vW));
  o=vec4(col,1.0);
}`,
  pkV: `#version 300 es
layout(location=0) in vec3 a0; layout(location=1) in vec3 a1; layout(location=2) in vec3 a2; layout(location=3) in vec4 aP; layout(location=4) in vec4 aC;
uniform mat4 uVP; uniform float uFocal,uPR; uniform vec3 uAcc;
${GLSL_COMMON}
out vec4 vC;
void main(){
  float t=fract(aP.y+uTime*aP.x); vec3 p; float e=1.0;
  if(aP.w<0.5){ float s=1.0-t; p=s*s*a0+2.0*s*t*a1+t*t*a2; e=smoothstep(0.0,0.07,t)*(1.0-smoothstep(0.93,1.0,t)); }
  else { float th=6.2831853*t; p=a0+cos(th)*a1+sin(th)*a2; }
  vec4 c=uVP*vec4(p,1.0); gl_Position=c;
  gl_PointSize=clamp(aP.z*uFocal/max(c.w,1.0),1.6*uPR,48.0*uPR);
  vC=vec4(aC.r<0.0?uAcc:aC.rgb,aC.a*e*(1.0-fogF(p))*endMask(p)*step(1.0,c.w));
}`,
  pkF: `#version 300 es
precision highp float; in vec4 vC; out vec4 o;
void main(){ float d=length(gl_PointCoord-0.5)*2.0; float a=exp(-d*d*4.5)*0.85+smoothstep(0.4,0.0,d)*0.9; if(d>1.0) discard; o=vec4(mix(vC.rgb,vec3(1.0),smoothstep(0.35,0.0,d)*0.6)*a*vC.a,1.0); }`,
  postV: `#version 300 es
layout(location=0) in vec2 aP; out vec2 vU; void main(){ vU=aP*0.5+0.5; gl_Position=vec4(aP,0.0,1.0); }`,
  brightF: `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uTx; uniform float uThr;
void main(){ vec3 c=(texture(uT,vU+uTx*vec2(-0.5,-0.5)).rgb+texture(uT,vU+uTx*vec2(0.5,-0.5)).rgb+texture(uT,vU+uTx*vec2(-0.5,0.5)).rgb+texture(uT,vU+uTx*vec2(0.5,0.5)).rgb)*0.25;
  float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(uThr,uThr+0.4,l),1.0); }`,
  blurF: `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uDir;
void main(){ vec3 c=texture(uT,vU).rgb*0.2270;
  c+=(texture(uT,vU+uDir*1.3846).rgb+texture(uT,vU-uDir*1.3846).rgb)*0.3162;
  c+=(texture(uT,vU+uDir*3.2308).rgb+texture(uT,vU-uDir*3.2308).rgb)*0.0703; o=vec4(c,1.0); }`,
  compF: `#version 300 es
precision highp float; in vec2 vU; out vec4 o;
uniform sampler2D uS,uB1,uB2; uniform float uBloom,uVig,uTime,uGrain,uCA,uSepia,uFade;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*0.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 cc=vU-0.5; float r2=dot(cc,cc);
  vec3 col; col.r=texture(uS,vU-cc*uCA).r; col.g=texture(uS,vU).g; col.b=texture(uS,vU+cc*uCA).b;
  col+=(texture(uB1,vU).rgb*0.6+texture(uB2,vU).rgb*0.9)*uBloom;
  col=1.0-exp(-col*1.45);
  float lum=dot(col,vec3(0.299,0.587,0.114)); col=mix(col,lum*vec3(1.12,0.94,0.68),uSepia);
  col*=1.0-uVig*r2*1.5;
  col+=(h12(vU*vec2(1931.0,1087.0)+fract(uTime*7.0)*311.0)-0.5)*uGrain;
  o=vec4(col*uFade,1.0);
}`
};

function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); } return { p, u }; };
  const P = {
    sky: prog(SH.skyV, SH.skyF), ground: prog(SH.groundV, SH.groundF), box: prog(SH.boxV, SH.boxF),
    rib: prog(SH.ribV, SH.ribF), pk: prog(SH.pkV, SH.pkF), bright: prog(SH.postV, SH.brightF), blur: prog(SH.postV, SH.blurF), comp: prog(SH.postV, SH.compF)
  };
  const buf = (data, usage = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
  const attr = (loc, size, stride, off, div = 0) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, off * 4); if (div) gl.vertexAttribDivisor(loc, div); };
  // fullscreen triangle
  const triVAO = gl.createVertexArray(); gl.bindVertexArray(triVAO); buf(new Float32Array([-1, -1, 3, -1, -1, 3])); attr(0, 2, 2, 0);
  const quadVAO = gl.createVertexArray(); gl.bindVertexArray(quadVAO); buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])); attr(0, 2, 2, 0);
  // cube
  const cv = [];
  for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
    const c = (a, b) => [n[0] * .5 + u[0] * a * .5 + v[0] * b * .5, n[1] * .5 + u[1] * a * .5 + v[1] * b * .5 + .5, n[2] * .5 + u[2] * a * .5 + v[2] * b * .5];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cv.push(...c(a, b), ...n);
  }
  const boxVAO = gl.createVertexArray(); gl.bindVertexArray(boxVAO);
  buf(new Float32Array(cv)); attr(0, 3, 6, 0); attr(1, 3, 6, 3);
  buf(new Float32Array(W.boxes)); attr(2, 3, 12, 0, 1); attr(3, 3, 12, 3, 1); attr(4, 4, 12, 6, 1); attr(5, 2, 12, 10, 1);
  const ribVAO = gl.createVertexArray(); gl.bindVertexArray(ribVAO);
  buf(new Float32Array(W.ribbons)); attr(0, 3, 14, 0); attr(1, 3, 14, 3); attr(2, 3, 14, 6); attr(3, 4, 14, 9); attr(4, 1, 14, 13);
  const nRib = W.ribbons.length / 14;
  const pkVAO = gl.createVertexArray(); gl.bindVertexArray(pkVAO);
  buf(new Float32Array(W.packets)); for (const [l, s, o] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 4, 9], [4, 4, 13]]) attr(l, s, 17, o);
  const nPk = W.packets.length / 17;
  const fxVAO = gl.createVertexArray(); gl.bindVertexArray(fxVAO);
  const fxData = new Float32Array(17 * 16); const fxBuf = buf(fxData, gl.DYNAMIC_DRAW); for (const [l, s, o] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 4, 9], [4, 4, 13]]) attr(l, s, 17, o);
  gl.bindVertexArray(null);

  // framebuffers
  let F = null; const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const fbTex = (w, h) => { const t = tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  function resize(w, h) {
    if (F) { for (const k of ['scene', 'h1', 'h2', 'q1', 'q2']) { gl.deleteTexture(F[k].t); gl.deleteFramebuffer(F[k].f); } gl.deleteRenderbuffer(F.rc); gl.deleteRenderbuffer(F.rd); gl.deleteFramebuffer(F.ms); }
    F = { w, h };
    F.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms);
    F.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, F.rc);
    if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, F.rc);
    F.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, F.rd);
    if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, F.rd);
    F.scene = fbTex(w, h);
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    F.h1 = fbTex(hw, hh); F.h2 = fbTex(hw, hh); F.q1 = fbTex(qw, qh); F.q2 = fbTex(qw, qh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const fx = { n: 0 };
  function setFx(list) { fx.n = Math.min(16, list.length); list.slice(0, 16).forEach((p, i) => { fxData.set([...p.pos, ...p.pos, ...p.pos, 0, 0, p.size, 0, ...p.col, p.alpha], i * 17); }); if (fx.n) { gl.bindBuffer(gl.ARRAY_BUFFER, fxBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fxData.subarray(0, fx.n * 17)); } }
  function common(p, S) {
    const u = p.u, m = S.mood;
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, S.vp);
    if (u.uCam) gl.uniform3fv(u.uCam, S.cam);
    if (u.uFog) gl.uniform3fv(u.uFog, m.fog);
    if (u.uFogDen) gl.uniform1f(u.uFogDen, m.den);
    if (u.uEnd) gl.uniform3f(u.uEnd, S.endC[0], S.endC[1], S.endR);
    if (u.uTime) gl.uniform1f(u.uTime, S.time);
    if (u.uAcc) gl.uniform3fv(u.uAcc, m.acc);
    if (u.uFocal) gl.uniform1f(u.uFocal, S.focal);
    if (u.uRes) gl.uniform2f(u.uRes, F.w / 2, F.h / 2);
    if (u.uPR) gl.uniform1f(u.uPR, S.pr);
  }
  function pass(target, p, setup) { gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null); gl.viewport(0, 0, target ? target.w : F.w, target ? target.h : F.h); gl.useProgram(p.p); setup(p.u); gl.bindVertexArray(triVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function bindT(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  function render(S) {
    const m = S.mood;
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms); gl.viewport(0, 0, F.w, F.h);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    // sky
    let p = P.sky; gl.useProgram(p.p);
    gl.uniform3fv(p.u.uRight, S.right); gl.uniform3fv(p.u.uUp, S.up); gl.uniform3fv(p.u.uFwd, S.fwd);
    gl.uniform3fv(p.u.uZen, m.zen); gl.uniform3fv(p.u.uHor, m.hor); gl.uniform3fv(p.u.uFog, m.fog);
    gl.uniform1f(p.u.uTanH, S.tanH); gl.uniform1f(p.u.uAsp, S.aspect); gl.uniform1f(p.u.uStars, m.stars * S.starBoost); gl.uniform1f(p.u.uTime, S.time); gl.uniform4fv(p.u.uSun, m.sun);
    gl.bindVertexArray(triVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // ground
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    p = P.ground; gl.useProgram(p.p); common(p, S);
    gl.uniform3fv(p.u.uGround, m.ground); gl.uniform3fv(p.u.uHor, m.hor); gl.uniform1f(p.u.uGrid, m.grid); gl.uniform2f(p.u.uOcean, WATER[0], WATER[1]);
    gl.bindVertexArray(quadVAO); gl.drawArrays(gl.TRIANGLES, 0, 6);
    // boxes
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    p = P.box; gl.useProgram(p.p); common(p, S); gl.uniform3fv(p.u.uWarm, m.warm); gl.uniform3fv(p.u.uHorL, m.hor); gl.uniform1f(p.u.uLit, m.lit);
    gl.bindVertexArray(boxVAO); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, W.nBoxes);
    gl.disable(gl.CULL_FACE);
    // additive
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    p = P.rib; gl.useProgram(p.p); common(p, S); gl.bindVertexArray(ribVAO); gl.drawArrays(gl.TRIANGLES, 0, nRib);
    p = P.pk; gl.useProgram(p.p); common(p, S); gl.bindVertexArray(pkVAO); gl.drawArrays(gl.POINTS, 0, nPk);
    if (fx.n) { gl.bindVertexArray(fxVAO); gl.drawArrays(gl.POINTS, 0, fx.n); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // resolve
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.scene.f);
    gl.blitFramebuffer(0, 0, F.w, F.h, 0, 0, F.w, F.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    // bloom
    bindT(0, F.scene.t);
    pass(F.h1, P.bright, u => { gl.uniform1i(u.uT, 0); gl.uniform2f(u.uTx, 1 / F.w, 1 / F.h); gl.uniform1f(u.uThr, .5); });
    bindT(0, F.h1.t); pass(F.h2, P.blur, u => { gl.uniform1i(u.uT, 0); gl.uniform2f(u.uDir, 1 / F.h1.w, 0); });
    bindT(0, F.h2.t); pass(F.h1, P.blur, u => { gl.uniform2f(u.uDir, 0, 1 / F.h1.h); });
    bindT(0, F.h1.t); pass(F.q1, P.blur, u => { gl.uniform2f(u.uDir, 1.5 / F.h1.w, 0); });
    bindT(0, F.q1.t); pass(F.q2, P.blur, u => { gl.uniform2f(u.uDir, 0, 2 / F.q1.h); });
    bindT(0, F.q2.t); pass(F.q1, P.blur, u => { gl.uniform2f(u.uDir, 3 / F.q1.w, 0); });
    bindT(0, F.q1.t); pass(F.q2, P.blur, u => { gl.uniform2f(u.uDir, 0, 3 / F.q1.h); });
    // composite
    bindT(0, F.scene.t); bindT(1, F.h1.t); bindT(2, F.q2.t);
    pass(null, P.comp, u => {
      gl.uniform1i(u.uS, 0); gl.uniform1i(u.uB1, 1); gl.uniform1i(u.uB2, 2);
      gl.uniform1f(u.uBloom, m.bloom); gl.uniform1f(u.uVig, .55); gl.uniform1f(u.uTime, S.time); gl.uniform1f(u.uGrain, .035);
      gl.uniform1f(u.uCA, .0018); gl.uniform1f(u.uSepia, m.sepia); gl.uniform1f(u.uFade, S.fade);
    });
  }
  return { gl, resize, render, setFx, info: () => ({ boxes: W.nBoxes, ribbonVerts: nRib, packets: nPk, samples }) };
}

/* =========================================================================
   2D fallback renderer (no WebGL): same camera, projected points and lines
   ========================================================================= */
function createFlat(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = []; const sr = mulberry(7);
  for (let i = 0; i < 700; i++) { const a = sr() * Math.PI * 2, y = sr() * .95 + .02, r = Math.sqrt(1 - y * y); stars.push([Math.cos(a) * r, y, Math.sin(a) * r, sr()]); }
  const pts = []; for (let i = 0; i < W.nBoxes; i++) { const b = i * 12; if (W.boxes[b + 9] > .5 || i % 3 === 0) pts.push(i); }
  const pk = []; for (let i = 0; i < W.packets.length / 17; i += 4) pk.push(i);
  let w = 1, h = 1;
  const css = (c, a) => `rgba(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0},${a})`;
  return {
    resize(W2, H2) { w = canvas.width = W2; h = canvas.height = H2; },
    setFx() { },
    render(S) {
      const m = S.mood, vp = S.vp, fogD = 1 / m.den;
      const toS = q => [(q[0] * .5 + .5) * w, (.5 - q[1] * .5) * h];
      const fh = V.norm([S.fwd[0], 0, S.fwd[2]]); const hz = project(vp, V.add(S.cam, V.mul(fh, 9000)));
      const hy = hz[2] > 0 ? (.5 - hz[1] * .5) * h : h * .5;
      const g = ctx.createLinearGradient(0, 0, 0, h); const hyc = clamp(hy / h, .02, .98);
      g.addColorStop(0, css(m.zen, 1)); g.addColorStop(hyc, css(m.hor, 1)); g.addColorStop(Math.min(1, hyc + .02), css(m.fog, 1)); g.addColorStop(1, css(m.ground, 1));
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fff';
      for (const s of stars) { const q = project(vp, V.add(S.cam, V.mul(s, 8000))); if (q[2] <= 0) continue; const [x, y] = toS(q); ctx.globalAlpha = m.stars * (.3 + .7 * s[3]) * (.7 + .3 * Math.sin(S.time * 2 + s[3] * 40)); ctx.fillRect(x, y, 1.6, 1.6); }
      ctx.globalAlpha = 1;
      for (const i of pts) {
        const b = i * 12, top = [W.boxes[b], W.boxes[b + 1] + W.boxes[b + 4], W.boxes[b + 2]];
        const q = project(vp, top); if (q[2] < 2 || q[2] > fogD * 2.2 || Math.abs(q[0]) > 1.2 || q[1] < -1.3) continue;
        const qb = project(vp, [top[0], W.boxes[b + 1], top[2]]); const [x, y] = toS(q), y2 = toS(qb)[1];
        const sz = clamp(W.boxes[b + 3] * S.focal / q[2], 1, 40), fog = 1 - Math.exp(-Math.pow(q[2] * m.den, 1.5));
        const em = W.boxes[b + 9] > .5 && W.boxes[b + 9] < 1.5, c = em ? [W.boxes[b + 6], W.boxes[b + 7], W.boxes[b + 8]] : m.warm;
        ctx.fillStyle = css(c, (em ? .55 : .12) * (1 - fog)); ctx.fillRect(x - sz / 2, y, sz, Math.max(1, y2 - y));
        ctx.fillStyle = css(m.acc, .6 * (1 - fog)); ctx.fillRect(x - sz / 2, y, sz, 1.2);
      }
      ctx.lineWidth = 1.2;
      for (const L of W.lines) {
        ctx.strokeStyle = css(L.col[0] < 0 ? m.acc : L.col, L.alpha * .7); ctx.beginPath(); let pen = false;
        for (const p of L.pts) { const q = project(vp, p); if (q[2] < 2 || q[2] > fogD * 2.5) { pen = false; continue; } const [x, y] = toS(q); if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y); pen = true; }
        ctx.stroke();
      }
      const P = W.packets;
      for (const i of pk) {
        const b = i * 17, t = ((P[b + 10] + S.time * P[b + 9]) % 1 + 1) % 1; let p;
        if (P[b + 12] < .5) { const s = 1 - t; p = [0, 1, 2].map(k => s * s * P[b + k] + 2 * s * t * P[b + 3 + k] + t * t * P[b + 6 + k]); }
        else { const a = t * Math.PI * 2; p = [0, 1, 2].map(k => P[b + k] + Math.cos(a) * P[b + 3 + k] + Math.sin(a) * P[b + 6 + k]); }
        const q = project(vp, p); if (q[2] < 2 || q[2] > fogD * 2) continue; const [x, y] = toS(q);
        const r = clamp(P[b + 11] * S.focal / q[2], 1, 10); const c = P[b + 13] < 0 ? m.acc : [P[b + 13], P[b + 14], P[b + 15]];
        ctx.fillStyle = css(c, P[b + 16] * .8); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      const vg = ctx.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      if (S.fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - S.fade})`; ctx.fillRect(0, 0, w, h); }
    }
  };
}

/* =========================================================================
   The layers behind the slides: GL canvas, flat canvas, projected labels
   ========================================================================= */
const VBOX = { x: 0, y: 0, w: 1920, h: 1080 }; // the window: where the world is drawn and the camera is framed
const hostEl = stageEl.parentElement;
const CLOSE = { seconds: 6.5, ...DECK.closing };
const mk = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
const glCanvas = mk('canvas', 'jr-gl'), flatCanvas = mk('canvas', 'jr-flat'), labelsEl = mk('div', 'ov jr-labels');
glCanvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none';
flatCanvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:none';
// The world fills the whole window behind the stage, whatever the shape of the stage.
hostEl.insertBefore(flatCanvas, stageEl); hostEl.insertBefore(glCanvas, flatCanvas);
stageEl.prepend(labelsEl);
document.documentElement.classList.add('jr-on');
const html = document.documentElement;
const CALM = () => html.classList.contains('pnx-static') || html.classList.contains('pnx-print');
const PRINT = html.classList.contains('pnx-print');
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/#$%';
const setVars = (el, vars) => { for (const k in vars) if (vars[k]) el.style.setProperty(k, vars[k]); };

/* slides: scene-specific furniture that the layouts leave empty */
function furnish() {
  STOPS.forEach(S => {
    const el = S.el;
    if (S.kind === 'title') { const t = el.querySelector('.ttl'); if (t) t.innerHTML = [...t.textContent].map(c => `<span>${esc(c)}</span>`).join(''); }
    if (S.kind === 'diagram') {
      const D = S.diagram, N = D.nodes, host = el.querySelector('.dgsvg');
      let s = `<svg viewBox="${D.viewBox || '0 0 640 340'}" aria-hidden="true">`;
      for (const [a, b] of D.edges || []) s += `<line class="dg-edge" data-e="${a}-${b}" x1="${N[a][0]}" y1="${N[a][1]}" x2="${N[b][0]}" y2="${N[b][1]}"/>`;
      for (const [a, b] of D.edges || []) { const mx = (N[a][0] + N[b][0]) / 2, my = (N[a][1] + N[b][1]) / 2; s += `<path class="dg-x" data-x="${a}-${b}" style="display:none" d="M${mx - 7} ${my - 7} l14 14 M${mx + 7} ${my - 7} l-14 14"/>`; }
      s += '<g class="dgpk"></g>';
      for (const k in N) { const [x, y, l] = N[k], w = l.length * 10 + 24; s += `<g class="dg-node" data-n="${k}"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="5"/><text x="${x}" y="${y + 1}">${esc(l)}</text></g>`; }
      host.innerHTML = s + '</svg>';
      setVars(el, { '--dg': D.color, '--dgw': D.warn });
    }
    if (S.kind === 'terminal' && S.terminal && S.terminal.palette) { const p = S.terminal.palette; setVars(el, { '--tty': p.text, '--tty-d': p.dim, '--tty-k': p.accent }); }
    if (S.kind === 'demo') furnishDemo(S);
    // the figure labels of landmarks come from the scene data
  });
  W.labels.forEach(L => { const e = mk('div', 'lbl ' + (L.cls || ''), labelsEl); e.innerHTML = `<span class="in">${L.html}</span>`; L.el = e; L.op = 0; });
}

/* demo stop: an editable link that opens in a new window */
const store = { get(k, d) { try { const v = localStorage.getItem((J.storageKey || 'journeyDeck') + '.' + k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem((J.storageKey || 'journeyDeck') + '.' + k, v); } catch (e) { /* storage unavailable */ } } };
function demoDefault(S) { return (S.demo && S.demo.url) || 'https://example.org/'; }
function furnishDemo(S) {
  const slot = S.el.querySelector('.demoslot'); if (!slot) return;
  const input = mk('input', '', slot); input.type = 'url'; input.spellcheck = false; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Live link');
  input.value = store.get('demoUrl', demoDefault(S));
  input.addEventListener('input', () => store.set('demoUrl', input.value.trim()));
  input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); openDemo(S, input); } if (e.key === 'Escape') input.blur(); });
  const row = mk('div', 'row', slot);
  const open = mk('button', 'btn', row); open.type = 'button'; open.textContent = S.demo.open || 'Open live demo';
  const reset = mk('button', 'btn ghost', row); reset.type = 'button'; reset.textContent = S.demo.reset || 'Reset link';
  open.addEventListener('click', () => openDemo(S, input));
  reset.addEventListener('click', () => { input.value = demoDefault(S); store.set('demoUrl', demoDefault(S)); });
  slot.setAttribute('data-prevent-swipe', '');
}
function openDemo(S, input) {
  let u = (input.value || demoDefault(S)).trim();
  if (!/^(https?|file):/i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  store.set('demoUrl', u);
  const w = window.open(u, '_blank'); if (w) { try { w.opener = null; } catch (e) { /* cross-origin */ } }
}
const ST = {
  stop: 0, step: 0, shown: -1, shownStep: -1,
  flight: null, pose: { pos: INTRO_POSE.pos.slice(), look: INTRO_POSE.look.slice(), roll: 0 }, arrivedAt: 0,
  moodFrom: STOPS[0].mood, moodTo: STOPS[0].mood, mood: STOPS[0].mood, moodT: 1,
  T: 0, real: 0, paused: false, rm: false, auto: false, autoT: 0, laser: false,
  look: { yaw: 0, pitch: 0, drag: false, rel: 0 }, mouse: [0, 0], ms: [0, 0],
  endT: -1, fade: 0, started: performance.now(), hold: false
};
ST.rm = CALM();

function poseOf(i, s) { const P = STOPS[i].poses; return P[Math.min(s, P.length - 1)]; }
function startFlight(i, s, opt = {}) {
  const to = poseOf(i, s), from = { pos: ST.pose.pos.slice(), look: ST.pose.look.slice() };
  const L = V.dist(from.pos, to.pos);
  const same = opt.same;
  let dur = opt.dur || (same ? clamp(.9 + L / 260, 1, 2.4) : clamp(1.4 + L / 640, 1.7, 4.4));
  if (ST.rm || opt.instant || L < .01) dur = 0;
  const f0 = V.norm(V.sub(from.look, from.pos)), f1 = V.norm(V.sub(to.look, to.pos));
  const k = Math.min(L * .38, 900), lift = opt.intro ? 0 : Math.min(L * .16, 240);
  const P1 = V.add(V.add(from.pos, V.mul(f0, opt.intro ? L * .05 : k)), [0, lift, 0]);
  const P2 = V.add(V.sub(to.pos, V.mul(f1, k)), [0, lift * .6, 0]);
  if (!opt.intro && dur > 0) for (let it = 0; it < 3; it++) { // raise the arc until it clears the rooftops
    let need = 0;
    for (let k = 1; k < 30; k++) { const t = k / 30, q = bez3(from.pos, P1, P2, to.pos, t), bump = 3 * t * (1 - t); const h = hAt(q[0], q[2]) + 22 - q[1]; if (h > 0 && bump > .12) need = Math.max(need, h / bump); }
    if (need <= 0) break; P1[1] += need; P2[1] += need;
  }
  ST.flight = { i, s, from, to, P1, P2, dur, t: 0, intro: !!opt.intro, swap: !same, long: L > 300 };
  ST.moodFrom = ST.mood; ST.moodTo = STOPS[i].mood;
  if (dur === 0) finishFlight();
}
function flightPos(F, e) { return bez3(F.from.pos, F.P1, F.P2, F.to.pos, e); }
function updateFlight(dt) {
  const F = ST.flight; if (!F) return;
  if (!ST.hold) F.t = Math.min(1, F.t + dt / F.dur);
  const e = ease(F.t);
  const pos = flightPos(F, e);
  const tan = V.sub(flightPos(F, Math.min(1, e + .01)), flightPos(F, Math.max(0, e - .01)));
  let look = V.lerp(F.from.look, F.to.look, smooth(e));
  if (F.long && !F.intro) { const w = Math.pow(Math.sin(Math.PI * e), 2) * .55; look = V.lerp(look, V.add(pos, V.mul(V.norm(tan), 400)), w); }
  // banking from heading change
  const hd = x => { const d = V.sub(flightPos(F, Math.min(1, x + .01)), flightPos(F, Math.max(0, x - .01))); return Math.atan2(d[0], -d[2]); };
  let dy = hd(Math.min(1, e + .03)) - hd(Math.max(0, e - .03)); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  let roll = clamp(dy * 2.2, -.38, .38) * Math.sin(Math.PI * e);
  if (F.intro) roll = .5 * Math.pow(1 - e, 2);
  ST.pose = { pos, look, roll };
  ST.moodT = smooth(clamp(e * 1.15, 0, 1));
  ST.mood = blendMood(ST.moodFrom, ST.moodTo, ST.moodT);
  if (F.swap && e > .62) showSlide(F.i, F.s);
  if (F.t >= 1) finishFlight();
}
function finishFlight() {
  const F = ST.flight; ST.pose = { pos: F.to.pos.slice(), look: F.to.look.slice(), roll: 0 };
  ST.mood = ST.moodTo; ST.flight = null; ST.arrivedAt = ST.real; ST.autoT = 0;
  showSlide(F.i, F.s);
}

function go(i, s = 0, opt = {}) {
  i = clamp(i, 0, STOPS.length - 1); s = clamp(s, 0, STOPS[i].steps - 1);
  const same = i === ST.stop && ST.shown === i;
  if (i === ST.stop && s === ST.step && !opt.force && ST.shown === i && !ST.flight) return;
  const fromStop = ST.stop;
  ST.stop = i; ST.step = s; ST.autoT = 0;
  if (!same && ST.shown !== -1 && ST.shown !== i) { hideSlide(ST.shown); ST.shown = -1; }
  if (STOPS[i].kind === 'outro' && s === 1 && !opt.dur) opt = { dur: 6, ...opt };
  const p0 = poseOf(i, s), cur = ST.flight ? ST.flight.to : null;
  const moveCam = !same || (STOPS[i].poses.length > 1 && (!cur || V.dist(p0.pos, ST.pose.pos) > 1));
  if (moveCam) startFlight(i, s, { same, ...opt });
  if (same || !moveCam) showSlide(i, s);
  if (STOPS[i].kind !== 'outro') ST.endT = -1;
  if (fromStop !== i && STOPS[i].kind === 'outro' && s === 1) { ST.endT = 0; ST.endW = 0; }
  
  ST.look.yaw *= .3; ST.look.pitch *= .3;
}

function hideSlide(i) { STOPS[i].el.classList.remove('is-shown'); }
function showSlide(i, s) {
  const S = STOPS[i];
  if (ST.shown !== i) {
    if (ST.shown >= 0) hideSlide(ST.shown);
    ST.shown = i; ST.shownStep = -1;
    stageEl.style.setProperty('--acc', S.mood.accHex);
    S.el.classList.add('is-shown'); S.el.classList.remove('jr-wait');
  }
  if (ST.shownStep === s) return;
  const prevStep = ST.shownStep; ST.shownStep = s;
  onStep(i, s, prevStep);
}

/* per-stop effects: terminal typing, title scramble, diagram packets */
const term = { owner: -1, lines: [], q: [], cur: null, idx: 0, wait: 0 };
const titleFx = { t: -1 };
function onStep(i, s) {
  const S = STOPS[i];
  if (S.kind === 'title') titleFx.t = ST.rm ? -1 : 0;
  if (S.kind === 'terminal') {
    const sc = S.scripts, done = [];
    for (let k = 0; k < Math.min(s, sc.length); k++) done.push(...sc[k]);
    term.owner = i; term.lines = done; term.q = (sc[s] || []).slice(); term.cur = null; term.idx = 0; term.wait = .5;
    if (ST.rm) { term.lines.push(...term.q); term.q = []; }
    renderTerm();
  }
  if (S.kind === 'diagram') {
    S.dgStep = Math.min(s, S.diagram.steps.length - 1);
    S.el.querySelector('.cap').innerHTML = S.captions[S.dgStep] || '';
  }
  if (S.kind === 'outro') { if (s === 1 && ST.endT < 0) { ST.endT = 0; ST.endW = 0; } if (s === 0) ST.endT = -1; }
}
function renderTerm() {
  const S = STOPS[term.owner], el = S && S.el.querySelector('.tty'); if (!el) return;
  let h = term.lines.map(([t, c]) => `<span class="${c}">${esc(t)}</span>`).join('\n');
  if (term.cur) h += (h ? '\n' : '') + `<span class="${term.cur[1]}">${esc(term.cur[0].slice(0, term.idx))}</span>`;
  el.innerHTML = h + '<span class="caret"></span>';
}
function updateTerm(dt) {
  if (ST.shown !== term.owner) return;
  if (term.wait > 0) { term.wait -= dt; return; }
  if (!term.cur) { if (!term.q.length) return; term.cur = term.q.shift(); term.idx = 0; }
  const cmd = term.cur[1] === 'c' || term.cur[1] === 'k';
  term.idx += dt / (cmd ? .045 : .008);
  if (term.idx >= term.cur[0].length) { term.lines.push(term.cur); term.cur = null; term.wait = cmd ? .45 : .06; }
  renderTerm();
}
function updateTitle() {
  if (titleFx.t < 0 || ST.shown !== 0) return;
  if (!titleFx.w0) titleFx.w0 = performance.now();
  titleFx.t = (performance.now() - titleFx.w0) / 1000;
  const spans = STOPS[0].el.querySelectorAll('.ttl span'), word = [...STOPS[0].title];
  spans.forEach((sp, k) => { const lock = .35 + k * .17; sp.textContent = titleFx.t > lock ? word[k] : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]; });
  if (titleFx.t > .35 + word.length * .17) { titleFx.t = -1; titleFx.w0 = 0; }
}
function routePt(N, route, t) {
  const P = route.map(k => { if (k.includes('~')) { const [a, b] = k.split('~'); return [(N[a][0] + N[b][0]) / 2, (N[a][1] + N[b][1]) / 2]; } return N[k]; });
  let L = 0; const seg = [];
  for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(l); L += l; }
  let d = t * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const u = d / seg[i]; return [lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]; } d -= seg[i]; }
  return P[P.length - 1];
}
function updateDiagram() {
  const S = STOPS[ST.shown]; if (!S || S.kind !== 'diagram') return;
  const D = S.diagram, st = D.steps[S.dgStep || 0], g = S.el.querySelector('.dgpk'), t = ST.T, pk = [];
  if (!st || !g) return;
  for (const f of st.flows || []) {
    const n = f.count || 1, sp = f.speed || .14, size = f.size || 7;
    for (let k = 0; k < n; k++) {
      const u = (t * sp + k / n + (f.phase || 0)) % 1, v = f.vanish; let col = f.color || D.color || '#ffffff', r = size, q = u;
      if (v) { if (u >= v.until) continue; q = Math.min(1, u / v.at); if (u > v.at) { col = v.color; r = size * (1 - (u - v.at) / (v.until - v.at)); } }
      pk.push([routePt(D.nodes, f.route, q), col, r]);
    }
  }
  g.innerHTML = pk.map(([p, c, r]) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(r * 2.2).toFixed(1)}" fill="${c}" opacity=".22"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${c}"/>`).join('');
  S.el.querySelectorAll('.dg-node').forEach(n => n.classList.toggle('dim', (st.dim || []).includes(n.dataset.n)));
  const cut = st.cut || [];
  S.el.querySelectorAll('.dg-edge').forEach(e => e.classList.toggle('cut', cut.includes(e.dataset.e)));
  S.el.querySelectorAll('.dg-x').forEach(x => { x.style.display = cut.includes(x.dataset.x) ? '' : 'none'; });
}

const CAM = { fov: 55 * Math.PI / 180 };
function buildCamera(w, h) {
  const p = ST.pose; let pos = p.pos.slice(); let f = V.norm(V.sub(p.look, pos));
  const arrived = !ST.flight;
  // ambient drift + mouse parallax
  if (!ST.rm) {
    const amb = arrived ? clamp((ST.real - ST.arrivedAt) / 2.5, 0, 1) : 0, T = ST.T;
    const r0 = V.norm(V.cross(f, [0, 1, 0]));
    pos = V.add(pos, V.mul(r0, (Math.sin(T * .21) * 5 + ST.ms[0] * 7) * (ST.paused ? 0 : 1) * amb + ST.ms[0] * 0));
    pos[1] += (Math.sin(T * .33) * 2.2 - ST.ms[1] * 4) * amb * (ST.paused ? 0 : 1);
  }
  // free look offsets
  let yaw = Math.atan2(f[0], -f[2]) + ST.look.yaw, pitch = Math.asin(clamp(f[1], -1, 1)) + ST.look.pitch;
  pitch = clamp(pitch, -1.45, 1.45);
  f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f);
  const cr = Math.cos(p.roll), sr = Math.sin(p.roll);
  const up = V.add(V.mul(u, cr), V.mul(r, sr)), right = V.norm(V.cross(f, up));
  const view = viewMat(pos, right, up, V.mul(f, -1));
  const aspect = w / h, proj = perspective(CAM.fov, aspect, 1.5, 14000);
  const vp = mul4(proj, view);
  const tanH = Math.tan(CAM.fov / 2);
  return { cam: pos, fwd: f, up, right, vp, aspect, tanH, focal: h / (2 * tanH) };
}
function updateLabels(C) {
  const w = VBOX.w, h = VBOX.h;
  for (const L of W.labels) {
    let target = 0, x = 0, y = 0;
    const active = ST.shown === L.stop && (L.step === undefined || ST.shownStep >= L.step);
    if (active) {
      const q = project(C.vp, L.p);
      if (q[2] > 1 && Math.abs(q[0]) < 1.05 && Math.abs(q[1]) < 1.05) {
        x = (q[0] * .5 + .5) * w; y = (.5 - q[1] * .5) * h; target = 1;
        if (L.tl) { const d = q[2]; target = clamp((d - 30) / 30, 0, 1) * clamp((270 - d) / 50, 0, 1); }
        if (y < 200) target *= clamp((y - 130) / 70, 0, 1);
      }
    }
    if (target > 0) L.el.style.transform = `translate(${(x - VBOX.x).toFixed(1)}px,${(y - VBOX.y).toFixed(1)}px) translate(0,-100%)`;
    if (Math.abs(target - L.op) > .02) { L.op = target; L.el.style.opacity = target.toFixed(2); }
  }
}

/* =========================================================================
   Pointer: drag to look around, the view returns by itself
   ========================================================================= */
let drag = null;
window.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' || (e.target.closest && e.target.closest('input,button,a,[data-prevent-swipe]'))) return;
  drag = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointermove', e => {
  ST.mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
  if (!drag) return;
  ST.look.drag = true;
  ST.look.yaw += (e.clientX - drag.x) * .0035; ST.look.pitch = clamp(ST.look.pitch - (e.clientY - drag.y) * .0035, -1.2, 1.2);
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = () => { if (drag) { drag = null; ST.look.drag = false; ST.look.rel = ST.real; } };
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);

/* =========================================================================
   Boot: the renderer, the loop, and the link to pnyx
   ========================================================================= */
let R = null, flat = false;
const useFlat = () => { flat = true; glCanvas.style.display = 'none'; flatCanvas.style.display = 'block'; R = createFlat(flatCanvas); };
function initRenderer() {
  try { if (!QS.has('flat')) R = createGL(glCanvas); } catch (err) { R = null; console.warn('WebGL unavailable, using the flat version.', err && err.message); }
  if (!R) useFlat();
  glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!flat) { useFlat(); size = [0, 0]; resize(); } });
}
const perf = { acc: 0, n: 0, q: QS.has('q') ? clamp(+QS.get('q') || 1, .3, 1) : (devicePixelRatio > 1.5 ? .8 : 1), fixed: QS.has('q'), last: 0 };
let size = [0, 0], boxH = 1080;
function resize() {
  const v = hostEl.getBoundingClientRect(), r = stageEl.getBoundingClientRect(), pr = Math.min(devicePixelRatio || 1, 2) * perf.q * (flat ? .75 : 1);
  VBOX.x = r.left - v.left; VBOX.y = r.top - v.top; VBOX.w = v.width; VBOX.h = v.height;
  boxH = PRINT ? 1080 : v.height;
  const w = Math.max(2, Math.round((PRINT ? 1920 : v.width) * pr)), h = Math.max(2, Math.round(boxH * pr));
  if (w === size[0] && h === size[1]) return;
  size = [w, h];
  if (flat) R.resize(w, h); else { glCanvas.width = w; glCanvas.height = h; R.resize(w, h); }
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) { const ro = new ResizeObserver(() => resize()); ro.observe(hostEl); ro.observe(stageEl); }
function adapt(dt) {
  if (perf.fixed || document.hidden) return;
  perf.acc += dt; perf.n++;
  if (perf.n < 40) return;
  const avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
  if (avg > .0205 && perf.q > .5) { perf.q = Math.max(.5, perf.q - .1); resize(); }
  else if (avg < .0128 && perf.q < 1) { perf.q = Math.min(1, perf.q + .05); resize(); }
}

function renderFrame(C, endR, extra) {
  const fx = [];
  if (ST.endT >= 0 || STOPS[ST.stop].kind === 'outro') { const pul = .75 + .25 * Math.sin(ST.real * 3); fx.push({ pos: BEACON, size: 14 * pul, col: [1, 1, 1], alpha: 1 }); fx.push({ pos: BEACON, size: 42, col: [.55, .85, 1], alpha: .35 }); }
  R.setFx(fx);
  const camH = C.cam[1];
  const md = camH > 700 ? { ...ST.mood, den: ST.mood.den / (1 + (camH - 700) / 700) } : ST.mood;
  R.render({ ...C, mood: md, time: ST.T, endC: [BEACON[0], BEACON[2]], endR, fade: ST.fade, pr: size[1] / boxH, starBoost: 1 + clamp((camH - 400) / 1500, 0, 1.2), ...extra });
}

let lastCalm = null;
function syncCalm() {
  const c = CALM(); if (c === lastCalm) return; lastCalm = c;
  document.querySelectorAll('.ov').forEach(o => { o.classList.toggle('calm', c); o.classList.toggle('print', PRINT); });
}
let started = false, last = performance.now(), frameN = 0;
function start(i, s) {
  started = true;
  if (i === 0 && s === 0) { ST.stop = 0; ST.step = 0; startFlight(0, 0, { intro: true, dur: 5.2 }); if (ST.flight) ST.flight.swap = true; }
  else { ST.stop = -1; ST.pose = { ...poseOf(i, s), roll: 0 }; ST.mood = STOPS[i].mood; ST.stop = i; ST.step = s; ST.shown = -1; startFlight(i, s, { instant: true }); ST.fade = 1; }
  requestAnimationFrame(frame);
}
function frame(now) {
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; frameN++;
  ST.rm = CALM(); syncCalm();
  ST.real += dt;
  if (!ST.paused && !ST.rm) ST.T += dt;
  if (ST.rm) ST.T = 37.3;
  ST.fade = Math.min(1, ST.fade + dt / 1.6);
  updateFlight(dt);
  if (!ST.look.drag && ST.real - ST.look.rel > 1.4) { const k = Math.exp(-dt * 3); ST.look.yaw *= k; ST.look.pitch *= k; }
  ST.ms[0] = lerp(ST.ms[0], ST.mouse[0], 1 - Math.exp(-dt * 2)); ST.ms[1] = lerp(ST.ms[1], ST.mouse[1], 1 - Math.exp(-dt * 2));
  let endR = 1e5;
  if (ST.endT >= 0) { if (!ST.endW) ST.endW = performance.now() - ST.endT * 1000; ST.endT = (performance.now() - ST.endW) / 1000; endR = ST.rm ? 60 : lerp(6500, 60, ease(clamp(ST.endT / CLOSE.seconds, 0, 1))); }
  updateTerm(dt); updateTitle(); updateDiagram();
  const C = buildCamera(size[0], size[1]);
  updateLabels(C);
  renderFrame(C, endR);
  adapt(dt);
  requestAnimationFrame(frame);
}

/* export and print: one still frame per stop, laid behind its slide */
function makePosters() {
  resize();
  STOPS.forEach((S, i) => {
    ST.stop = i; ST.step = 0; ST.mood = S.mood; ST.pose = { ...poseOf(i, 0), roll: 0 }; ST.T = 37.3; ST.fade = 1; ST.look.yaw = 0; ST.look.pitch = 0; ST.flight = null;
    const C = buildCamera(size[0], size[1]);
    if (S.kind === 'outro') { ST.endT = 1; ST.pose = { ...poseOf(i, 1), roll: 0 }; }
    renderFrame(S.kind === 'outro' ? buildCamera(size[0], size[1]) : C, S.kind === 'outro' ? 60 : 1e5);
    const img = mk('img', 'jr-poster'); img.alt = ''; img.src = glCanvas.toDataURL('image/jpeg', .86); S.el.prepend(img);
    ST.endT = -1;
  });
  glCanvas.style.display = 'none'; flatCanvas.style.display = 'none';
}

try {
  buildWorld();
  furnish();
  initRenderer();
  resize(); syncCalm();
  if (PRINT) { makePosters(); }
  else {
    // pnyx tells the page where the talk is: pnx:enter and pnx:step on the slide (bubbling to the stage),
    // pnx:pause and pnx:resume on the document. A script that starts late reads the page once.
    const onActivate = d => { try { if (ST.shown !== d.index) slideEls[d.index].classList.add('jr-wait'); if (!started) start(d.index, d.step); else go(d.index, d.step); } catch (err) { console.error('journey:', err); } };
    stageEl.addEventListener('pnx:enter', e => onActivate(e.detail));
    stageEl.addEventListener('pnx:step', e => onActivate(e.detail));
    document.addEventListener('pnx:pause', () => { ST.paused = true; });
    document.addEventListener('pnx:resume', () => { ST.paused = false; });
    ST.paused = html.hasAttribute('data-pnx-paused');
    const act = slideEls.findIndex(e => e.classList.contains('is-active'));
    if (act >= 0 && !started) onActivate({ index: act, step: +(slideEls[act].getAttribute('data-pnx-step') || 0) });
  }
} catch (err) { showFatal(err); throw err; }

// test hook for automated checks
window.__journey = {
  go, state: () => ({ fps: +(frameN / Math.max(ST.real, .001)).toFixed(1), stop: ST.stop, step: ST.step, shown: ST.shown, flying: !!ST.flight, flat, q: perf.q, size, info: R.info ? R.info() : null }),
  hold(i, s, t) {
    const pi = i > 0 ? i - 1 : 0; ST.hold = false; ST.flight = null;
    ST.pose = { ...poseOf(pi, STOPS[pi].steps - 1), roll: 0 }; ST.mood = STOPS[pi].mood; ST.stop = i; ST.step = s;
    if (ST.shown >= 0) hideSlide(ST.shown); ST.shown = -1;
    startFlight(i, s, {}); if (ST.flight) { ST.flight.t = t; ST.hold = true; updateFlight(0); }
  },
  release() { ST.hold = false; }
};
