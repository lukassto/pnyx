# World journey

A presentation as a flight. The camera moves through a procedural 3D city, one stop per topic. Each stop has its own sky, fog and landmark, and the overlay text appears step by step. It is one HTML file with no dependencies: raw WebGL2, no libraries, no network requests. It works from `file://`.

| Folder | What it is |
| --- | --- |
| `template/index.html` | The engine plus a placeholder journey that explains every stop kind. Copy this file and edit the content block. |
| `samples/space-journey/index.html` | A complete second journey made from the template, about the history of space exploration. Same engine, a different world: needle-like towers, a sparse city, amber and violet moods. |

These files are standalone examples. They are not rendered by the `pnyx` CLI and are not part of a `deck.md`.

## Open it

Double-click the file, or open it with `file://` in a current Chromium, Firefox or Safari. Press `→` to take off. Without WebGL2 the page switches to a flat 2D version of the same scene.

## Make your own journey in three steps

1. Copy `template/index.html` to a new folder.
2. Edit the content block between `CONTENT BLOCK START` and `CONTENT BLOCK END` at the top of the script: replace the stops, then the moods and the world numbers if you want another look.
3. Open the file and fly through it. If a field is wrong, the page shows a red message that names the field.

Nothing below the content block needs to change. An agent can do all three steps by editing one JavaScript object. Check every figure and name you put in: the sample names a source for each number in a comment at the top of its content block.

## The content block

One object, `DECK`, with these top-level fields:

| Field | What it holds |
| --- | --- |
| `meta` | `title` (tab title), `storageKey` (prefix for what the page remembers in the browser), `lang`. |
| `ui` | Every string of the interface: hints, the key list, flag names, toasts, the notes panel and the demo panel. Translate these to change the language of the chrome. Text may contain `{n}` where a number is inserted. |
| `world` | How the city is generated, see [the world](#the-world). |
| `moods` | Named palettes with fog and time of day, see [moods](#moods). |
| `defaultMood` | The mood of every stop that sets none. |
| `stops` | The journey, see [stops](#stops). |
| `closing` | The final lights-out sequence, see [the closing sequence](#the-closing-sequence). |
| `models` | Voxel sculptures for the `voxel` landmark, see [voxel models](#voxel-models). |

Colours are `"#rrggbb"` strings. Positions are `[x, y, z]` in world units, roughly one metre. The route runs from `z = 0` towards negative `z`, `x` is left and right, `y` is up. Text fields accept inline HTML (`<em>`, `<code>`, `<small>`, `<kbd>`). Escape `&` and `<` when you mean them literally, and do not paste untrusted text into the block.

### Stops

The first stop must be `kind: 'title'` and the last `kind: 'outro'`. Everything in between is a landmark stop. Each stop is one idea. The fields:

| Field | Meaning |
| --- | --- |
| `kind` | Required. One of the kinds below. |
| `title` | Required. The headline. On the `title` stop it is one short word of up to about eight letters, shown with a scramble effect. |
| `kick` | Small line above the headline. |
| `nav` | Short name in the HUD and the overview. Defaults to `title`. |
| `sub` | Sentence under the big word. `title` stop only. |
| `notes` | Speaker notes, inline HTML. |
| `blocks` | Text cards: `[{ t: 'html', step: 0, until: 2 }]` or plain strings. A card appears on `step` and stays until `until` (default: the last step). |
| `num` | One big numeral: `{ v: '83.6<small>kg</small>', c: 'caption with the source', step: 0 }`. |
| `facts` | A row of small figure cards: `[{ v, c, step }]`. Any kind may use it, the `stats` kind is built around it. |
| `badge` | A small label under the headline. `funny` shows `ui.funnyBadge` unless you set another text or `false`. |
| `side` | `'right'` mirrors the text to the right half. |
| `mood` | A name from `moods`, or `{ from: 'name', acc: '#...' }` to override single values. |
| `landmark` | A landmark kind or `{ kind, ...options }`. Every stop kind has a default. |
| `cam` | The camera, see [cameras](#cameras). |
| `at` | `[x, z]` places the landmark exactly instead of on the automatic route. |
| `dwell` | Seconds that auto-play waits on this stop. Default 7.5, the title 5, a terminal 10. |
| `steps` | Number of steps. Derived from the content, so you rarely set it. |

A step is one press of `→`. A stop with three steps reveals its content in three presses, then the camera flies to the next stop. A stop with one step flies on at the next press.

#### Stop kinds

| Kind | What it shows | Extra fields | Default landmark |
| --- | --- | --- | --- |
| `title` | The big word, a sentence, a hint to start. The camera starts high and sinks into the city. | `sub` | none |
| `statement` | A headline, text cards, an optional numeral. | | `hub` |
| `stats` | Like `statement`, built for a numeral and fact cards. | `num`, `facts` | `nodes` |
| `funny` | A statement with a badge. Use it for one true, memorable story. | `badge` | `voxel` |
| `diagram` | An animated SVG diagram with a caption per step. | `diagram` | `mesh` |
| `terminal` | A terminal that types a script per step. | `terminal` | `halls` |
| `timeline` | Pillars along a boulevard. The camera flies along them. | `timeline` | `boulevard` |
| `demo` | An editable link and an open button for a live demonstration. | `demo` | `portal` |
| `outro` | The closing cards, then the lights-out sequence. | `closing` (top level) | none |

`diagram`:

```js
diagram: {
  color: '#45ff9c', warn: '#ff4d5e',          // lines and nodes, and the colour of a cut link
  viewBox: '0 0 640 340',                     // optional
  nodes: { a: [62, 262, 'START'], b: [188, 262, 'NEXT'] },   // id: [x, y, label]
  edges: [['a', 'b']],
  steps: [                                    // one entry per step
    { caption: 'html', dim: ['b'], cut: ['a-b'], flows: [
      { route: ['a', 'b'], color: '#45ff9c', size: 7, count: 4, speed: 0.14, phase: 0,
        vanish: { at: 0.6, until: 0.8, color: '#ff4d5e' } } ] }
  ]
}
```

A route is a list of node ids. `'a~b'` is the middle of the link between `a` and `b`. `dim` fades nodes, `cut` draws a link dashed and red with a cross (`'a-b'` names the link as listed in `edges`). A flow draws `count` packets that travel the route at `speed` laps per second. `vanish` makes a packet turn to the warning colour at `at` of the way and disappear at `until`.

`terminal`:

```js
terminal: {
  name: 'tty1 · host',                         // title in the bar
  palette: { text: '#7dffb1', dim: '#5b8a6c', accent: '#78a9ff' },   // optional
  scripts: [ [['$ ls', 'c'], ['file.txt', 'o']], [['# next step', 'k']] ]   // one script per step
}
```

Line classes: `c` command, typed slowly. `o` output. `d` dim output. `k` accent, typed like a command, good for a comment. Earlier scripts stay on screen. With the still mode on, a script appears at once.

`timeline`: `{ groups: 5, events: [['1969', 'Caption'], ...] }`. Events are `[label, text]` pairs along the boulevard. `groups` is the number of camera steps of the flight, so five means five presses.

`demo`: `{ url: 'https://example.org/' }`. The page remembers the edited link in the browser. `D` opens it in a new window, `B` returns to this stop.

### Landmarks

A landmark is the object a stop is about. Set `landmark: 'name'` or `landmark: { kind: 'name', ...options }`. Options common to all kinds: `y` (height of the anchor) and `clear` (radius kept free of buildings).

| Kind | Looks like | Options |
| --- | --- | --- |
| `nodes` | Named pillars joined by arcs with packets on every link. | `nodes: [{ label, dx, dz }]`, `links: [[i, j]]`, `color`, `height`, `callout: { link: [i, j], html, step }` |
| `mesh` | A ring of towers linked at random. | `count`, `radius: [base, step]`, `color` |
| `hub` | One tall tower with links to rooftops and rings around it. | `height`, `label`, `links`, `color`, `towerColor` |
| `boulevard` | One pillar per event along a road. Only for the `timeline` kind. | `color`, `colorEnd` (the pillars blend between them), `spacing`, `growth` |
| `cables` | Parallel streams of packets across a lake. | `count`, `length`, `spread`, `color` |
| `halls` | Four halls of racks with blinking lights. | `rows`, `color` |
| `voxel` | A sculpture built from voxels, with packets rising from it. | `model`, `scale`, `emit: { at, count, color, size, alpha }` |
| `portal` | A glowing ring facing the camera, with a swirl of packets. | `radius`, `color` |
| `orbits` | Shells of moving packets in the sky. The camera looks up. | `shells`, `radius`, `satellites`, `drop`, `color` |

The first `cables` landmark also creates the lake that the ground shows. Set `world.water: false` to switch the lake off.

### Cameras

Each landmark has a default camera that orbits it. Override it with `cam`:

```js
cam: { az: 0.55, el: 0.44, dist: 270, shift: 80, lift: 0 }   // orbit: azimuth, elevation, distance, sideways shift
cam: { pos: [0, 40, 200], look: [0, 20, 0] }                 // explicit, relative to the landmark
cam: [ { ... }, { ... } ]                                    // an array gives one camera per step
```

`shift` moves the subject sideways on screen: a positive value pushes it right, a negative one left. Leave room for the text, which sits bottom left (or bottom right with `side: 'right'`). The flight between two stops is a curved path that climbs over the rooftops, banks into turns and eases in and out.

### The world

`world` controls the generated city. Everything is optional.

| Field | Meaning |
| --- | --- |
| `seed` | The same seed gives the same city. |
| `spacing`, `sway` | Distance between stops along the route and how far the route swings sideways. |
| `width`, `cell` | Half width of the city and the size of one grid cell. A smaller cell is denser and slower. |
| `buildingColor` | Base colour of the towers. |
| `buildings.style` | `'towers'` (boxes and clusters), `'slabs'` (wide low blocks) or `'needles'` (thin spires). |
| `buildings.*` | Any number of the style can be overridden: `footprint: { w: [min, range], d: [min, range] }`, `single` (share of single towers, the rest are clusters of four), `clusterSize`, `crown` (share with a roof tier), `crownW`, `crownMin`, `heightMul`. |
| `density` | `start` and `end` (share of occupied cells at the start and end of the route), `ramp`, `edgeFade: [from, width]` (thinning towards the sides), `startQuiet: [z, factor]` (thinning near the start). |
| `heights` | `start`, `end`, `curve` (growth along the route) and `spikes: { base, extra, scale: [min, range] }` for the occasional very tall tower. |
| `ambientLinks` | Rooftop cables with travelling packets. `0` switches them off. |
| `water` | `false` removes the lake of the first `cables` landmark. |
| `overview`, `intro` | `{ pos, look }` for the first view and for where the opening flight starts. |

The city grows denser and taller along the route, thins out near every landmark and keeps a corridor free along the route and in front of every camera, so a stop is never hidden behind a tower. The ground is a flat plane with a grid and an optional lake.

### Moods

A mood sets the look of a stop. The camera blends between moods during a flight.

| Field | Meaning |
| --- | --- |
| `zen`, `hor` | Sky colour at the top and at the horizon. |
| `fog`, `ground` | Colour of the distance fog and of the floor. |
| `acc` | Accent: lines, lit windows, text accents. |
| `warm` | Colour of lit windows. |
| `stars` | Star brightness, 0 to 1. |
| `lit` | Share of lit windows, 0 to 1. |
| `den` | Fog density. Around `0.0004` is clear, `0.0017` is misty. |
| `grid` | Strength of the floor grid. |
| `sepia` | Film tint, 0 to 1. |
| `bloom` | Glow strength. |
| `sun` | `[dx, dy, dz, strength]`: a sun near the horizon. Strength `0` means none. |

Time of day is a combination: a night has `stars: 1`, `lit` around 0.5 and `sun` strength 0. A dusk or dawn has a warm `hor`, fewer stars and a `sun` at `dy` near 0.05 with strength around 1. A grey day has `stars: 0` and a high `den`.

### The closing sequence

The last stop is the `outro`. Its text cards show on the first step. The next press starts the lights-out sequence: the city goes dark around one glowing packet and a big message appears.

```js
closing: {
  title: 'Thank you.', sub: 'Questions?',   // big text and the line with a cursor
  beacon: null,                              // [x, y, z] of the last packet, null = middle of the route
  seconds: 6.5,                              // how long the lights take to go out
  cams: [ { pos, look }, { pos, look } ]     // optional, relative to the beacon: step 0 and step 1
}
```

### Voxel models

`models` maps a name to a list of simple shapes that are voxelised when the page loads. Units are voxels with `y = 0` on the ground. The first matching shape colours a voxel.

```js
models: { mug: {
  plinth: { size: [92, 8, 62], color: '#29141f' },                 // optional base
  parts: [
    { shape: 'cylinder', c: [0, 8, 0], r: 8.5, h: 8, color: '#f2d9cf', stripe: { y: [6, 7], color: '#ff6b8c' } },
    { shape: 'capsule', a: [8, 12, 0], b: [14, 11, 0], r: 1.6, color: '#f2d9cf' } ] } }
```

Shapes: `ellipsoid { c, r: [rx, ry, rz] }`, `box { c, h: [hx, hy, hz] }` (half sizes), `cylinder { c, r, h }` (`h` is half the height), `capsule { a, b, r }`. `stripe` paints a band between two heights, optionally limited to a range of `x`.

## Keys, flags and the address bar

| Key | Action |
| --- | --- |
| `→` `Space` `Enter` | Next step or stop. |
| `←` | Previous. |
| `1` to `9`, `0` | Jump to stop 1 to 10. `Home` and `End` jump to the first and the last. |
| `O` | Overview with a minimap and a card for every stop. |
| `A` | Auto-play, using each stop's `dwell`. |
| `P` | Pause the ambient motion. |
| `L` | Laser pointer. |
| `F` | Fullscreen. |
| `N` | Speaker notes with the next step and a running timer. |
| `D`, `B` | Open the live demo link, and return to the demo stop. |
| `R` | Return from free look. |
| `M` | Still mode. |
| `?` | The key list. |
| Drag, swipe | Drag looks around, a quick swipe navigates. |

The address bar follows the journey: `#3` is stop 3 and `#3.2` is step 2 of stop 3. A reload or a shared link lands on the same place.

| Flag | Effect |
| --- | --- |
| `#5`, `#5.2` | Start at a stop or step. |
| `?still` | Still mode: flights become cuts and the scene freezes. It is also on when the system asks for reduced motion. |
| `?flat` | Force the 2D version of the scene. |
| `?q=0.6` | Fix the render scale between 0.3 and 1 and switch off the automatic scaling. |

The render scale adapts to the frame rate by itself, between half and full resolution, and the pixel ratio is capped at 2. A lost WebGL context switches to the flat version.

## What is inside

The engine builds the city into instanced boxes, ribbons and packets, and draws a sky, a ground, instanced buildings with procedural windows, camera-facing ribbons and GPU-moved packets. The result goes through a bloom pass, then a final pass with vignette, grain and a slight chromatic split. The 2D fallback projects the same data with the same camera. Everything is in `template/index.html`: the content block at the top, the engine below. `window.__deck` exposes `go(stop, step)`, `next()`, `prev()` and `state()` for automated checks.

Known limits: the world is a flat plane, so there are no hills. A landmark placed with `at` can sit on top of another one, because only the automatic route keeps them apart. Keep a title to one short word, and keep text cards to two sentences, because the layout does not grow to fit more.
