# Layouts

Generated from the schema and the render data. Do not edit by hand, run `pnpm --filter @pnyx/mcp docs:generate`.

A deck has at most 60 slides. Every slide has an `id`, `notes` and a `type`. Read only the types you use: `pnyx layout show <type>` prints one type as a deck.md block, `deck_catalog` returns them over MCP, `pnyx layout list --json` adds project layouts.

Text has a character limit and a word limit, and both apply. A statement of 30 words fails the word limit even when it is short in characters.

| Type | Use it for | Fields | Limits |
| --- | --- | --- | --- |
| `title` | The opening slide. One per deck, first. | `title`, `subtitle`, `kicker`, `author`, `date` | title 10 words, subtitle 18 words |
| `section` | A divider between parts of a longer talk. | `title`, `kicker`, `text` | title 10 words |
| `agenda` | After the title in talks over ten minutes. | `title`, `items` | 3 to 6 items of 8 words |
| `statement` | One sentence that carries the point of a part. | `text`, `kicker` | 18 words |
| `stat` | One number that matters, with a label. | `value`, `label`, `kicker` | value 6 characters, label 8 words |
| `cards` | Two to six parallel points, optionally with icons, a number (`numbered: true`) or a short `code` line each. Five and six form a grid of three by two. | `title`, `cards`, `numbered` | 2 to 6 cards, heading 5 words, body 20 words (8 with 4 or more), code 48 characters |
| `compare` | Two options side by side, such as before and after. | `title`, `left`, `right` | 1 to 5 items per side of 10 words |
| `steps` | A process in order, as a row or as a ring (`flow: cycle`), lit step by step with `animate: pulse` or `travel`. In a row a step can show the `command` that does it, and `caption` adds a line under the row. | `title`, `steps`, `caption`, `loop`, `flow`, `arrows`, `animate`, `drive`, `interval`, `repeat` | 3 to 5 steps, label 4 words, description 14 words (10 on a ring), command up to 3 lines of 44 characters (one line less per step beyond 3) |
| `table` | A small comparison of facts. | `title`, `columns`, `rows`, `highlight` | 2 to 5 columns, up to 6 rows, cells 6 words |
| `timeline` | Dated events in order. | `title`, `events` | 4 to 6 events |
| `quote` | A real quotation with its author. Never invent one. | `text`, `author`, `source` | 30 words |
| `code` | A short code sample. | `title`, `language`, `filename`, `code`, `caption`, `highlight`, `callouts` | 28 lines of 80 characters |
| `image` | One to three local images with alt text. A `frame` (browser, device, shadow, round) and an `effect` (duotone) are optional. | `title`, `images`, `frame`, `effect` | 1 to 3 images, caption 20 words |
| `chart` | A number story. One highlighted point. | `kind`, `title`, `labels`, `series`, `highlight`, `unit`, `caption` | 2 to 12 labels, 1 to 5 series, 8 donut segments, 24 bars |
| `diagram` | A process or structure as a Mermaid diagram. Needs Playwright and mermaid at build time. | `title`, `source`, `caption` | 1500 characters, about 40 nodes, 11 kinds |
| `links` | Resources for the audience, usually near the end. | `title`, `links` | 2 to 8 links |
| `list` | Three to eight points with an optional icon, description and tone, such as takeaways or pitfalls. Fills the slide, in two columns from six items on. | `title`, `items` | 3 to 8 items of 8 words, description 14 words |
| `qr` | A link the audience scans. | `title`, `url`, `caption` | one https address |
| `video` | A video from a local mp4 or webm file, or from YouTube or Vimeo by id, with a local poster. A site player plays only after the person accepts the host, else the slide is a link card. | `title`, `src`, `youtube`, `vimeo`, `hash`, `poster`, `start`, `end`, `autoplay`, `muted`, `loop`, `caption`, `frame`, `effect` | exactly one of src, youtube and vimeo, caption 20 words, up to 36000 seconds for start and end |
| `demo` | Something shown live: open a page in a window or inside the deck, or cue a program to switch to, with an optional `command` to type. Key U opens it. | `title`, `kicker`, `url`, `mode`, `app`, `text`, `command`, `qr` | url (https, or http on localhost) or app, text 18 words |
| `scene` |  | `title`, `caption`, `canvas`, `layout`, `lanes`, `nodes`, `edges`, `groups`, `packets`, `steps`, `drive`, `interval`, `repeat`, `summary`, `export` |  |
| `closing` | The last slide: thanks and one call to action. | `title`, `text`, `url`, `qr` | headline 6 words |

## Field shapes and examples

A trailing `?` marks an optional field. Every example is a valid slide. Put `notes` inside the slide object.

Notes may hold cue lines for what the speaker does, one line each after the sentence it belongs to: `[do]`, `[demo]`, `[ask]`, `[point]`, `[pause]`, `[time]`. `[point N]` takes the number of an item of the slide, `[pause]` and `[time]` take a duration such as `5s` or `2m`.

### `title`

- `title`: string (max 80 chars, max 10 words)
- `subtitle?`: string (max 160 chars, max 18 words)
- `kicker?`: string (max 40 chars)
- `author?`: string (max 60 chars)
- `date?`: string (max 24 chars)

```json
{"type":"title","title":"Builds take four minutes"}
```

### `section`

- `title`: string (max 80 chars, max 10 words)
- `kicker?`: string (max 40 chars)
- `text?`: string (max 160 chars, max 18 words)

```json
{"type":"section","title":"Builds take four minutes"}
```

### `agenda`

- `title?`: string (max 80 chars, max 10 words)
- `items`: array of string (max 80 chars, max 8 words) (3 to 6 items)

```json
{"type":"agenda","items":["Short text","Short text","Short text"]}
```

### `statement`

- `text`: string (max 200 chars, max 18 words)
- `kicker?`: string (max 40 chars)

```json
{"type":"statement","text":"One clear sentence"}
```

### `stat`

- `value`: string (max 6 chars)
- `label`: string (max 80 chars, max 8 words)
- `kicker?`: string (max 40 chars)

```json
{"type":"stat","value":"92%","label":"Build time"}
```

### `cards`

- `title?`: string (max 80 chars, max 10 words)
- `cards`: array of { title: string (max 40 chars, max 5 words), text: string (max 160 chars, max 20 words, max 8 words with 4 or more cards), icon?: string (max 24 chars), tone?: "neutral" | "accent" | "good" | "bad", image?: { src: string (max 200 chars), alt: string (max 160 chars) }, code?: string (max 48 chars), animate?: string (max 48 chars) } (2 to 6 items). With 6 cards every text is at most 8 words
- `numbered?`: boolean

```json
{"type":"cards","cards":[{"title":"Builds take four minutes","text":"One clear sentence"},{"title":"Builds take four minutes","text":"One clear sentence"}]}
```

### `compare`

- `title?`: string (max 80 chars, max 10 words)
- `left`: { title: string (max 40 chars, max 5 words), items: array of string (max 120 chars, max 10 words) (1 to 5 items), tone?: "neutral" | "accent" | "good" | "bad" }
- `right`: { title: string (max 40 chars, max 5 words), items: array of string (max 120 chars, max 10 words) (1 to 5 items), tone?: "neutral" | "accent" | "good" | "bad" }

```json
{"type":"compare","left":{"title":"Builds take four minutes","items":["Short text"]},"right":{"title":"Builds take four minutes","items":["Short text"]}}
```

### `steps`

- `title?`: string (max 80 chars, max 10 words)
- `steps`: array of { title: string (max 30 chars, max 4 words), text?: string (max 100 chars, max 14 words, max 10 words with flow: cycle (a warning)), command?: string (max 135 chars), animate?: string (max 48 chars) } (3 to 5 items). A command has up to 3 lines of 44 characters with 3 steps, one line less for each step more, and none with flow: cycle
- `caption?`: string (max 120 chars, max 20 words)
- `loop?`: boolean
- `flow?`: "line" | "cycle"
- `arrows?`: "chevron" | "line" | "curve" | "none"
- `animate?`: "none" | "sequence" | "pulse" | "travel"
- `drive?`: "click" | "auto"
- `interval?`: integer 800 to 6000
- `repeat?`: "once" | "loop"

```json
{"type":"steps","steps":[{"title":"Builds take four minutes"},{"title":"Builds take four minutes"},{"title":"Builds take four minutes"}]}
```

### `table`

- `title?`: string (max 80 chars, max 10 words)
- `columns`: array of string (max 40 chars, max 6 words) (2 to 5 items)
- `rows`: array of array of string (max 60 chars, max 6 words) (1 to 6 items)
- `highlight?`: integer 1 to 5 or array of integer 1 to 5 (1 to 2 items)

```json
{"type":"table","columns":["Option","Cost"],"rows":[["Small","10"],["Large","40"]]}
```

### `timeline`

- `title?`: string (max 80 chars, max 10 words)
- `events`: array of { label: string (max 24 chars), title: string (max 40 chars, max 5 words), text?: string (max 100 chars, max 14 words) } (4 to 6 items)

```json
{"type":"timeline","events":[{"label":"Build time","title":"Builds take four minutes"},{"label":"Build time","title":"Builds take four minutes"},{"label":"Build time","title":"Builds take four minutes"},{"label":"Build time","title":"Builds take four minutes"}]}
```

### `quote`

- `text`: string (max 240 chars, max 30 words)
- `author?`: string (max 60 chars)
- `source?`: string (max 80 chars)

```json
{"type":"quote","text":"One clear sentence"}
```

### `code`

- `title?`: string (max 80 chars, max 10 words)
- `language`: string
- `filename?`: string (max 40 chars)
- `code`: string (max 1200 chars)
- `caption?`: string (max 120 chars, max 20 words)
- `highlight?`: array of integer 1 to (at most 28 items) or string (max 60 chars)
- `callouts?`: array of { lines: string (max 30 chars), title: string (max 32 chars, max 4 words), text: string (max 90 chars, max 12 words) } (1 to 5 items)

```json
{"type":"code","language":"ts","code":"const total = 1 + 2;"}
```

### `image`

- `title?`: string (max 80 chars, max 10 words)
- `images`: array of { src: string (max 200 chars), alt: string (max 160 chars), caption?: string (max 120 chars, max 20 words), frame?: "none" | "browser" | "device" | "shadow" | "round", effect?: "none" | "duotone" } (1 to 3 items)
- `frame?`: "none" | "browser" | "device" | "shadow" | "round"
- `effect?`: "none" | "duotone"

```json
{"type":"image","images":[{"src":"images/photo.png","alt":"A short description of the image"}]}
```

### `chart`

- `kind`: "bar" | "line" | "donut"
- `title?`: string (max 80 chars, max 10 words)
- `labels`: array of number or string (max 18 chars) (2 to 12 items)
- `series`: array of { name?: number or string (max 24 chars), values: array of number or string (max 14 chars) (2 to 12 items) } (1 to 5 items)
- `highlight?`: integer 1 to 12 or string (max 24 chars)
- `unit?`: string (max 8 chars)
- `caption?`: string (max 120 chars, max 20 words)

```json
{"type":"chart","kind":"bar","labels":[1,1],"series":[{"values":[1,1]}]}
```

### `diagram`

- `title?`: string (max 80 chars, max 10 words)
- `source`: string (max 1500 chars)
- `caption?`: string (max 120 chars, max 20 words)

```json
{"type":"diagram","source":"flowchart LR\n  A[Write] --> B[Build]"}
```

### `links`

- `title?`: string (max 80 chars, max 10 words)
- `links`: array of { label: string (max 40 chars, max 6 words), url: string (max 300 chars), note?: string (max 100 chars, max 14 words) } (2 to 8 items)

```json
{"type":"links","links":[{"label":"Build time","url":"https://example.org"},{"label":"Build time","url":"https://example.org"}]}
```

### `list`

- `title?`: string (max 80 chars, max 10 words)
- `items`: array of { text: string (max 80 chars, max 8 words), description?: string (max 100 chars, max 14 words), icon?: string (max 24 chars), tone?: "neutral" | "accent" | "good" | "bad" } (3 to 8 items)

```json
{"type":"list","items":[{"text":"One clear sentence"},{"text":"One clear sentence"},{"text":"One clear sentence"}]}
```

### `qr`

- `title?`: string (max 80 chars, max 10 words)
- `url`: string (max 300 chars)
- `caption?`: string (max 120 chars, max 20 words)

```json
{"type":"qr","url":"https://example.org"}
```

### `video`

- `title?`: string (max 80 chars, max 10 words)
- `src?`: string (max 200 chars)
- `youtube?`: string (max 300 chars)
- `vimeo?`: string (max 300 chars)
- `hash?`: string (max 16 chars)
- `poster?`: string (max 200 chars)
- `start?`: integer 0 to 36000
- `end?`: integer 1 to 36000
- `autoplay?`: boolean
- `muted?`: boolean
- `loop?`: boolean
- `caption?`: string (max 120 chars, max 20 words)
- `frame?`: "none" | "browser" | "device" | "shadow" | "round"
- `effect?`: "none" | "duotone"

```json
{"type":"video","youtube":"a1B2c3D4ecQ"}
```

### `demo`

- `title?`: string (max 80 chars, max 10 words)
- `kicker?`: string (max 40 chars)
- `url?`: string (max 300 chars)
- `mode?`: "window" | "embed"
- `app?`: string (max 40 chars)
- `text?`: string (max 160 chars, max 18 words)
- `command?`: string (max 135 chars). A command has up to 3 lines of 44 characters
- `qr?`: boolean

```json
{"type":"demo","url":"https://example.org"}
```

### `scene`

- `title?`: string (max 80 chars, max 10 words)
- `caption?`: string (max 160 chars, max 24 words)
- `canvas?`: { w: integer 400 to 2000, h: integer 200 to 1200 }
- `layout?`: "free" | "row" | "ring" | "grid" | "lanes"
- `lanes?`: array of { id: string (max 32 chars), label: string (max 60 chars, max 6 words), tone?: "accent" | "accent-alt" | "good" | "bad" | "muted" | "ink" } (1 to 5 items)
- `nodes`: array of { id: string (max 32 chars), shape?: "rect" | "pill" | "circle" | "diamond" | "label" | "image" | "slider", label?: string (max 60 chars, max 6 words), sub?: string (max 100 chars, max 12 words), number?: string (max 4 chars, max 1 words), image?: string (max 200 chars), alt?: string (max 160 chars), at?: value, size?: value, lane?: string (max 32 chars), tone?: "accent" | "accent-alt" | "good" | "bad" | "muted" | "ink", style?: "solid" | "outline" | "dashed" | "ghost", enter?: "pop" | "fade" | "rise" | "draw" | "none", idle?: "none" | "pulse" | "halo" | "breathe", effect?: { kind: "type" | "scramble" | "count", ms?: integer 200 to 4000 }, morph?: string (max 32 chars), before?: { label: string (max 60 chars, max 6 words), image?: string (max 200 chars) }, after?: { label: string (max 60 chars, max 6 words), image?: string (max 200 chars) }, value?: number 0 to 100 } (1 to 24 items)
- `edges?`: array of { id?: string (max 32 chars), from: string (max 32 chars), to: string (max 32 chars), route?: "line" | "orthogonal" | "curve" | "arc-over" | "arc-under", via?: array of value (at most 4 items), arrow?: "end" | "start" | "both" | "none", tone?: "accent" | "accent-alt" | "good" | "bad" | "muted" | "ink", label?: string (max 60 chars, max 3 words), dashed?: boolean, flow?: boolean, draw?: boolean } (at most 32 items)
- `groups?`: array of { id: string (max 32 chars), label?: string (max 60 chars, max 6 words), nodes: array of string (max 32 chars) (1 to 24 items), tone?: "accent" | "accent-alt" | "good" | "bad" | "muted" | "ink" } (at most 6 items)
- `packets?`: array of { id: string (max 32 chars), path: array of string (max 32 chars) (2 to 12 items), alt?: array of string (max 32 chars) (2 to 12 items), mode?: "loop" | "once" | "alternate", speed?: number 40 to 1200, dwell?: integer 0 to 3000, count?: integer 1 to 4, trail?: integer 0 to 6, tone?: "accent" | "accent-alt" | "good" | "bad" | "muted" | "ink", lights?: boolean } (at most 4 items)
- `steps?`: array of { show?: array of string (max 32 chars) (1 to 56 items), hide?: array of string (max 32 chars) (1 to 56 items), highlight?: array of string (max 32 chars) (1 to 56 items), play?: array of string (max 32 chars) (1 to 4 items), caption?: string (max 160 chars, max 24 words), slider?: number 0 to 100 } (at most 12 items)
- `drive?`: "click" | "auto"
- `interval?`: integer 800 to 8000
- `repeat?`: "once" | "loop"
- `summary?`: string (max 200 chars, max 30 words)
- `export?`: "final" or integer 0 to 12

```json
{"type":"scene","nodes":[{"id":"write","label":"Write"},{"id":"build","label":"Build"}],"layout":"row","edges":[{"from":"write","to":"build"}]}
```

### `closing`

- `title`: string (max 80 chars, max 6 words)
- `text?`: string (max 160 chars, max 18 words)
- `url?`: string (max 300 chars)
- `qr?`: boolean

```json
{"type":"closing","title":"Builds take four minutes"}
```

### `html`

- `title?`: string (max 80 chars)
- `html`: string (max 6000 chars)

```json
{"type":"html","html":"<p>Example</p>"}
```

### `custom`

- `layout`: string (max 48 chars)
- `data?`: object of text values

```json
{"type":"custom","layout":"my-layout"}
```

Raw `html` and `custom` slides need trust level `extended`, see [trust levels](trust-levels.md).
