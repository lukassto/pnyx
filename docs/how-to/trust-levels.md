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

At `extended`, HTML in `html` slides and the output of layout templates pass an allowlist. The full lists are in the [HTML sanitizer reference](../reference/html-sanitizer.md), generated from the sanitizer itself.

- Structure and text tags (`div`, `span`, `p`, headings, lists, tables, `figure`, `blockquote`, `code`, `pre`, `section`, `article`, `aside`), `a`, `img` and a set of SVG shapes and gradients.
- Attributes: `class`, `id`, `title`, `lang`, `dir`, `aria-label`, `aria-hidden`, `role`, the `data-anim`, `data-delay`, `data-duration`, `data-from`, `data-ease`, `data-stagger`, `data-trigger` and `data-build` attributes, `href` on links, `src`, `alt`, `width` and `height` on images, and SVG geometry and paint attributes.
- Links are https, mailto or relative. Images come from the deck folder or are base64 raster data URIs.
- Inline `style` keeps the properties of the [reference list](../reference/html-sanitizer.md#style-properties) and never `url()`. A refused declaration is dropped alone and named in a warning, the other declarations of the same `style` stay.
- Inline `style` also keeps custom properties of your own (`--i: 3`, `--delay: 120ms`, `--glow: #3fd9c2`) with a plain number, length or colour, `position` other than `fixed`, `left`, `top`, `right`, `bottom`, `inset`, `font`, `offset-path` with `path()` data only, `offset-distance`, `offset-rotate`, `clip-path` shapes, `animation-delay` and `animation-duration`. Your CSS reads them, for example `animation-delay: calc(var(--i) * 80ms)`. Names that start with `--pnx-` follow the theme rule.
- `data-morph="<id>"` with a slug marks an element for `transition: morph`: the element with the same id on the next slide flies to its place.
- Class names and ids cannot start with `pnx-` or `s-`, except the hooks `pnx-heading`, `pnx-hero`, `pnx-kicker`, `pnx-lead`, `pnx-ico` and `pnx-icon-chip`.
- Never allowed: `script`, `style`, `iframe`, `form` and its controls, `object`, `embed`, `header`, `footer`, media tags, event handlers, `javascript:` links.

Removed parts are reported as warnings with the tag, attribute or style declaration and the reason: `E_TRUST_HTML_TAG`, `E_TRUST_HTML_ATTR` and `E_TRUST_HTML_STYLE`.

## Known limits of html slides

What bites most often, taken from the sanitizer and the schema. Put what an html slide cannot carry into `custom.css`, a layout or a typed slide.

| What you write | What happens | Do this instead |
| --- | --- | --- |
| `kbd`, `tfoot`, `caption`, `details`, `summary`, `abbr` | The tag is removed and its text stays. | Use `code`, `span` with a class, or `tbody`. |
| `animate`, `set`, `use`, `foreignObject`, `image` inside SVG | Removed with everything inside. | Animate with `data-anim` or with `@keyframes` in `custom.css`. |
| SVG attributes `vector-effect`, `letter-spacing`, `font-family` | Removed, they are not on the SVG attribute list. | Put the property in `style`: `letter-spacing` and `font-family` are style properties. |
| A property in `style` that is not on the [property list](../reference/html-sanitizer.md#style-properties), including a custom property that does not start with `--pnx-` | Only that declaration is removed, with `E_TRUST_HTML_STYLE`. | Use a class with the rule in `custom.css` or a layout. |
| `url()` in `style`, `<style>`, `<script>`, event handlers | Removed. | Use an `img`, or a background of the slide. |
| A `data-` attribute that is not listed, such as `data-item` | Removed with `E_TRUST_HTML_ATTR`. | Use the listed `data-` attributes, or a class. |
| More than 6000 characters in the `html` field | The deck does not validate. | Split the slide, or move the markup into a layout. |
| Layout output of more than 40000 characters, or nesting deeper than 24 | The excess is cut with `E_TRUST_HTML_LIMIT`. | Keep the markup smaller. |
| An attribute value of more than 4000 characters | The attribute is removed. Text attributes such as `title` are cut at 400 characters. | Keep values short. |
| More than 24 declarations in one `style` | The rest are dropped without a warning. | Move the rules into a class. |

Absolute positioning has one more rule. The block under the title of an `html` slide is the containing block of its content: `.pnx-html-body` is positioned, so `position: absolute` inside it is placed against that block, and the entrance animation of the block does not change that. Wrap what you place in an element of your own, give the element `position: relative` and a height in `custom.css`, and place the children inside it. The padding of the slide frame is not part of the block.

## What `custom.css` may contain

Style rules, `@media` and `@keyframes`. Every selector is placed under `.pnx-stage`, `:scope` means the stage itself, and keyframe names are renamed so two files cannot clash. `@import`, `@font-face`, external `url()`, `expression()`, `position: fixed` and selectors on `html`, `body` or `:root` are dropped with `E_TRUST_CSS_REJECTED`. The file is limited to 20000 bytes and 300 rules.

## How do scripts work at `custom`?

Files in `RenderInput.project.scripts` are written inline after the runtime, each in a strict-mode function, and listed by hash in the Content-Security-Policy. The policy still says `default-src 'none'` and `connect-src 'none'`, so a script cannot load anything, and eval stays off. A script talks to the deck through `window.pnyx.onSlideActivate(fn)`, which runs on every slide and step change with `{ index, id, step, element }`. The build prints `E_TRUST_CUSTOM_CODE` and the page data records `trust.level` and `trust.scripts`. Lint runs at every level.

## How do I change the level?

Set `trust` in the frontmatter yourself. An agent that changes it through a batch of operations gets `E_TRUST_CONFIRM_REQUIRED` unless the batch sets `confirmTrust: true`. The agent skill tells the agent to ask you first. Files that need a higher level than the deck has are ignored with `E_TRUST_FILE_IGNORED`, which names the level to ask for.

Content from other sources, such as a template you downloaded, should be read before you raise the level. Files in your own deck folder count as written by you or your agent.

## How do I turn on free mode?

Free mode is a setting of the person who owns the machine, not of a deck. It names one trust level that every deck builds at without a `trust` field of its own, and that is also the highest level any deck may ask for. Set it in one of three places. The flag wins over the environment, and the environment over the project file.

```sh
npx @pnyx/cli build --trust extended
PNYX_TRUST=extended npx @pnyx/cli dev
```

```yaml
# pnyx.config.yaml
trust:
  default: extended
```

- A deck without `trust` builds at the owner's level. A deck that asks for more is built at the owner's level with `E_TRUST_CAPPED`, so a deck you received cannot raise itself. A deck that asks for less keeps its own level.
- Above `strict`, word limits of the schema and the lint findings about fit and density (`overflow`, `safe-area`, `overlap`, `density`, `title-wraps`, `fill`, `column-balance`) are warnings, not errors. Character limits, contrast, safety and missing files stay errors.
- The build prints `E_TRUST_FREE_MODE` with the level and its source: the flag, `PNYX_TRUST` or the project config file.
- A `pnyx.config.yaml` in or above the deck folder can come with a deck you received, so it may set `strict` or `extended` only. `custom` there is ignored with `E_TRUST_CONFIG_IGNORED`. Use the flag or `PNYX_TRUST` for `custom`.
- The flag works on `build`, `dev`, `present`, `serve` and `lint`. The environment and the config file also apply to `render` and the exports. In an agent session the flag is refused with `E_CLI_AGENT_SESSION`: an agent asks you once, and you set `PNYX_TRUST` in your shell profile or `trust.default` in the config file.
- `trust.default: strict` locks every deck down to `strict`, whatever its frontmatter says.

The MCP server keeps its own ceiling, `PNYX_MCP_MAX_TRUST`. The reason for the shape is in [design decisions](../explanation/design-decisions.md#free-mode).

See also: [threat model](../explanation/threat-model.md) and [design decisions](../explanation/design-decisions.md#rendering-and-safety).
