# Trust levels

A deck says how much freedom it uses with `trust` in the frontmatter. The default is `strict`.

## Which level do I need?

| Level | What it adds | Can it run code? |
| --- | --- | --- |
| `strict` | Typed slides, plus look fields (`class`, `style`, `background`, `transition`, `anim`, `build`), animation presets, the Lucide icons and local SVG icon packs, theme packs that only set values. | No. |
| `extended` | `html` and `custom` slides, project layouts (`layouts/<name>/`), components, `custom.css`, and layouts and stylesheets of theme packs. | No. HTML is sanitized, CSS is scoped and checked. |
| `custom` | Local scripts that run in the deck page. | Yes, in the page only: no network, no eval, local files only. |

Use the lowest level that does the job: typed slides first, then look fields and presets, then a layout template, then HTML, and scripts only when nothing else works.

Network access is a separate switch and not a trust level. A `video` or `demo` slide is a typed slide that pnyx renders itself, so it works at `strict`. Showing a player of YouTube or Vimeo, or a page inside the deck, needs the owner to accept the host, see [embed video and live demos](embed-video-and-demos.md#how-do-i-allow-a-host).

## Why are there levels?

Decks are written by agents that read untrusted text. If a deck could carry markup or scripts by default, one prompt injection could put a script on a stage. At `strict` nothing an agent sends can run code. Each step up is a visible choice of the person who owns the deck, and the build tells you about it.

## What the sanitizer allows

At `extended`, HTML in `html` slides and the output of layout templates pass an allowlist:

- Structure and text tags (`div`, `span`, `p`, headings, lists, tables, `figure`, `blockquote`, `code`, `pre`, `section`, `article`, `aside`), `a`, `img` and a set of SVG shapes and gradients.
- Attributes: `class`, `id`, `title`, `lang`, `dir`, `aria-label`, `aria-hidden`, `role`, the `data-anim`, `data-delay`, `data-duration`, `data-stagger`, `data-trigger` and `data-build` attributes, `href` on links, `src`, `alt`, `width` and `height` on images, and SVG geometry and paint attributes.
- Links are https, mailto or relative. Images come from the deck folder or are base64 raster data URIs. Inline `style` keeps layout and colour properties and never `url()`.
- Class names and ids cannot start with `pnx-` or `s-`, except the hooks `pnx-heading`, `pnx-hero`, `pnx-kicker`, `pnx-lead`, `pnx-ico` and `pnx-icon-chip`.
- Never allowed: `script`, `style`, `iframe`, `form` and its controls, `object`, `embed`, `header`, `footer`, media tags, event handlers, `javascript:` links.

Removed parts are reported as warnings with the tag or attribute and the reason.

## What `custom.css` may contain

Style rules, `@media` and `@keyframes`. Every selector is placed under `.pnx-stage`, `:scope` means the stage itself, and keyframe names are renamed so two files cannot clash. `@import`, `@font-face`, external `url()`, `expression()`, `position: fixed` and selectors on `html`, `body` or `:root` are dropped with `E_TRUST_CSS_REJECTED`. The file is limited to 20000 bytes and 300 rules.

## How do scripts work at `custom`?

Files in `RenderInput.project.scripts` are written inline after the runtime, each in a strict-mode function, and listed by hash in the Content-Security-Policy. The policy still says `default-src 'none'` and `connect-src 'none'`, so a script cannot load anything, and eval stays off. A script talks to the deck through `window.pnyx.onSlideActivate(fn)`, which runs on every slide and step change with `{ index, id, step, element }`. The build prints `E_TRUST_CUSTOM_CODE` and the page data records `trust.level` and `trust.scripts`. Lint runs at every level.

## How do I change the level?

Set `trust` in the frontmatter yourself. An agent that changes it through a batch of operations gets `E_TRUST_CONFIRM_REQUIRED` unless the batch sets `confirmTrust: true`. The agent skill tells the agent to ask you first. Files that need a higher level than the deck has are ignored with `E_TRUST_FILE_IGNORED`, which names the level to ask for.

Content from other sources, such as a template you downloaded, should be read before you raise the level. Files in your own deck folder count as written by you or your agent.

See also: [threat model](../explanation/threat-model.md), [ADR 0028](../adr/0028-html-sanitizer-allowlist.md) and [ADR 0030](../adr/0030-scoped-author-css.md).
