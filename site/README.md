# pnyx-site

The website of pnyx: landing page, documentation, themes and changelog. It is an Astro and Starlight site, a private workspace package that is never published. Docs come from `../docs`, some Starlight components are replaced, colours are OKLCH tokens and Geist is self-hosted.

## Commands

```sh
pnpm --filter pnyx-site build   # sync docs, write llms files, copy brand, render live and scene decks, type-check, build, Pagefind index and sitemap
pnpm --filter pnyx-site dev     # dev server on port 4173 (use another port for previews, for example `astro preview --port 4399`)
pnpm --filter pnyx-site test    # Vitest: docs transform, data modules, scene script, llms files, licence wording
```

## Where things live

| Path | Role |
| --- | --- |
| `src/config/site.ts` | Name, tagline and the paths of the site. The origin, base path and repository URLs come from `site` in `../config/defaults.yaml`. |
| `src/config/docs-map.ts` | Which files of `docs/` are published, and where. Missing sources are skipped with a warning. |
| `scripts/sync-docs.ts` | Copies `docs/` into the git-ignored content collection, title from H1, links rewritten. |
| `scripts/live-demos.ts`, `scripts/build-live.ts` | Render `examples/starter` with `@pnyx/core` and `@pnyx/render` once per theme and aspect into `public/live/` (git-ignored), plus a static preview per theme with its own sync id. |
| `scripts/copy-brand.mjs` | Copies the final favicon set, app icons and social preview from `assets/logo` into `public/`. |
| `scripts/copy-demos.mjs` | Copies `examples/*/dist` into `public/demos`. The Showcase section appears when `examples/showcase/dist` exists. |
| `src/lib/theme-lab/` | The theme editor: pure state, validation (core schema), contrast (render), derived colours, YAML export, storage, history. `element.ts` and `frames.ts` are the only DOM parts. |
| `src/components/LiveDemo.astro`, `ThemeLab.astro` | Two real pages in iframes (presenter left, deck right) and the editor that drives them. |
| `src/data/edit-ways.ts`, `src/lib/prompt-gallery.ts` | The prompt gallery and the diff example on the landing page are read from `docs/how-to/`, so the docs stay the only place for the text. `tests/docs-snippets.test.ts` validates every deck.md snippet of the edit page with `@pnyx/core`. |
| `src/data/talk-script.ts`, `src/data/scene-deck.ts` | The "Talk to your deck" scene: prompts, tool lines, replies and every timing in one file, and the neutral demo deck behind it. |
| `src/lib/talk-scene/`, `src/components/landing/TalkScene.astro`, `src/styles/talk.css` | The scene as HTML. `timeline.ts` makes absolute times, `state.ts` is a pure function of time, `element.ts` paints it. `scripts/scene-demos.ts` renders four whole decks and one single-slide deck per slide and theme with the real packages. |
| `scripts/build-llms.ts`, `src/lib/llms.ts`, `src/lib/docs-pages.ts` | llms.txt, llms-full.txt, robots.txt and a Markdown copy of every published page, all from docs-map. See `adr/0001-llms-txt-own-script.md`. |
| `../scripts/record-agent-demo.ts`, `../scripts/assemble_demo.py` | Record the scene frame by frame from the built site and write `../assets/agent-demo.webp` and `../assets/agent-demo-static.png` (budget 800 KB). |
| `diagram-cache/` | Tracked on purpose. One JSON file per Mermaid diagram of the docs, keyed by a hash of the source and the drawing recipe, with a light and a dark SVG, written by `scripts/render-diagrams.ts`. A build reads it, so it needs no headless browser. Regenerate it with `pnpm --filter pnyx-site render:diagrams` after a diagram changes. |
| `src/data/*` | Landing copy and numbers. Counts come from `@pnyx/core`, colours from `@pnyx/render`. |

## Design notes

### Landing structure

1. The top of the landing is three separate blocks with generous space: the hero alone (headline, one sentence, two buttons, the pronunciation line), the install tabs as a quiet block of their own, then the live try-out as a full width section. An earlier version put the live pair inside the hero; it felt squeezed, and the presenter text was too small to read next to a headline row. Now the first screen at 1440 by 900 shows the hero and the start of the install block, and the pair begins below it.
2. The try-out embeds the real product: the example deck is rendered at build time by the real packages and shown as two same-origin iframes, `notes.html?mode=presenter` on the left and `index.html?mode=deck` on the right, so each frame opens in its intended view. The presenter view is the control surface, the deck mirrors it through the runtime's own BroadcastChannel sync. On phones one frame shows the split view of the presenter page at the real screen width. The theme editor sits below as a separate panel with its own heading.
3. Static previews (Format section, theme gallery) get their own deck id by title, because pages of one id converge on one slide and would fight each other. Theme links open `?mode=deck`, otherwise a link to a deck page could open the presenter view.
4. The theme editor follows the copy-the-tokens pattern of shadcn themes and Radix: edit, see it live, copy or download the result. Output is a `theme.pnyx` plus the one-line CLI command. Every value goes through the core's `validateTheme`. Contrast uses the renderer's WCAG pairs and only warns.
5. Edits set `--pnx-*` custom properties on the root of both iframes. Names are mirrored from `compileThemeCss` and a test fails when the renderer emits a name the editor does not know. The watermark and the new chrome use their own colours and are not touched by these properties.
6. Switching theme or aspect swaps the iframe to another pre-rendered variant, because signature CSS and stage height are per theme and aspect. The slide is kept through the URL hash.
7. The presenter page is laid out at a desktop window size (1040 by 660) and scaled with CSS `zoom` on wide screens. `transform` is avoided: Chromium once crashed a tab on a view transition inside an iframe, and the runtime now falls back to a CSS cross-fade when it is framed.
8. The live decks are free-tier output on purpose, so every slide carries the small pnyx mark. The caption under the pair says so: free builds carry a small pnyx mark, `--no-watermark` switches it off.
9. Social preview: 1280 by 640 PNG from `assets/logo`, keep text inside the central 87 percent. Brand: black and white mark via `currentColor`; the accent stays cyan from the cyan-mint theme. Numbers (slide types, themes, limits) are read from `@pnyx/core` at build time. Astro 7.4.13 and Starlight 0.43.1 are pinned (the 7 day release-age rule).

### Licence wording

10. The site says MIT and links the licensing and support pages (the Licence group of docs-map). A test scans the site code for the words source-available, noncommercial and PolyForm. The fonts are under the SIL OFL. A sentence that still contains the placeholder `<project-domain>` is replaced by "Contact: see the repository." and no address is ever invented. The "About the name" hint sits in the footer.

### Agent scene design rules

1. One neutral palette and one accent. The accent marks state only: the caret, the check mark, the running dot, the active card.
2. No window chrome and no bubbles. The user turn is a soft filled block, the agent answers in plain text, work is a list of rows.
3. Type: 13.5/1.6 sans for prose, 12 px mono for tool lines, metadata in the tertiary colour. Only tool names and the final answer are bright.
4. A tool call is one row: status mark, name, dim arguments, result at the right edge. The running ring turns into a drawn check in 320 ms.
5. Streaming text is laid out in full from the start and the unseen part is transparent, so wrapping never moves. The caret has no width, stays solid while text arrives and blinks (1060 ms cycle) at rest.
6. Motion is short and decelerating (cubic ease-out, 260 to 650 ms, offsets of 4 to 6 px). A new slide arrives after the old one has left. The same slide in another look dissolves.
7. The product is shown as itself: the decks are iframes of pages that the real packages rendered, never a drawing.
8. The scene is a pure function of time. Pause, replay, seeking, reduced motion (the finished state) and the README recording share one code path, and every element is laid out from the first frame, so nothing shifts.

### Scene mechanics

- The script (`src/data/talk-script.ts`) is a scripted replay of a real workflow, not a live model, and the caption says so. Tool names are checked against the table of `docs/reference/mcp-tools.md` by a test.
- Frames are real pages: four stage decks (`scene-stage-*`) and one single-slide deck per slide and theme (`scene-card-*`) under `public/live`, every one with its own title so no two follow each other through sync. Builds are stepped with the arrow key sent to the real page.
- Lazy start through an IntersectionObserver, loads only same-origin files, loops with a 2 second rest, Pause and Replay buttons with toasts. `?t=<ms>` opens the page in seek mode for frame capture (`window.pnyxScene.seek(ms)`), `&still` hides the caret, `&loop` applies the loop fade.
- Static pages (`?static`) show all build steps at once, so the deck with builds is loaded without it in the recording and given time to settle after each change.

### README animation

`node scripts/record-agent-demo.ts` (after a site build) writes `assets/agent-demo.webp` and `assets/agent-demo-static.png`. The README uses this markup:

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/agent-demo-static.png">
  <img src="assets/agent-demo.webp" alt="A chat with an agent beside the rendered deck. The agent builds five slides, restyles them in a warm editorial look, adds a roadmap slide and makes the priorities appear one at a time. A scripted replay of a real workflow." width="960">
</picture>
```

### llms.txt

The site serves `/llms.txt`, `/llms-full.txt`, `/robots.txt`, a sitemap and `/<slug>/index.md` for every published page. Every docs page has `<link rel="alternate" type="text/markdown">`. The summary line is read from the repository's `llms.txt`, so the two cannot disagree.
