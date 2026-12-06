# Glossary

One term per concept across the docs. Each entry has one sentence and a link to the page that owns the fact.

**Brief.** The optional `brief` in the deck settings: the person's `request` and `look` wishes, a thesis, an audience and lists of points to include and to avoid, which the skill and the lint read. See [deck settings](reference/format.md#deck-settings-frontmatter).

**Build step.** One reveal inside a slide, so a slide with `build: items` shows its animated elements one key press at a time. See [add animations](how-to/add-animations.md).

**Deck.** One `deck.md` file with the settings, every slide and the speaker notes of every slide. See [deck format](reference/format.md).

**Layout.** The markup and CSS that draw one slide type, which a project or a theme pack can replace or extend. See [slide types](reference/slide-types.md) and [write a layout](how-to/write-a-layout.md).

**Lint rule.** One check of the browser lint with a stable id, an error code and a fix. See [lint rules](reference/lint-rules.md).

**Look.** The set of drawing and pointer settings (colours, sizes, styles) that the speaker page sends to the deck page so the audience sees marks and the pointer the way you set them. See [presenter settings](reference/presenter-settings.md#look-settings).

**`.pnyx` file.** A file with a header (`pnyx: <kind>` and `v: 1`) that holds data pnyx writes (marks, session, batch, settings) or a design you write (theme, template, layout). The body is YAML 1.2, and JSON is valid YAML. See [pnyx files](reference/pnyx-files.md).

**Marks.** Numbered pins and boxes that you drop on a slide in the speaker page to remember a change, called a mark each. See [mark up slides](how-to/mark-up-slides.md).

**MCP tool.** One of the eight functions that the pnyx MCP server offers an agent, such as `deck_apply`. See [MCP tools](reference/mcp-tools.md).

**Pointer.** Your mouse arrow over the slide preview of the speaker page, mirrored on the deck page as an arrow that moves smoothly and fades when idle. See [point and draw](how-to/present.md#point-and-draw).

**Pin.** A mark with a single point, as opposed to a box that you drag. See [mark up slides](how-to/mark-up-slides.md).

**Plugin.** The Claude Code package that installs the skill and the MCP server together. See [install pnyx](how-to/install.md#where-do-the-skill-and-plugin-files-go).

**Safe area.** The part of the stage inside a 96 px margin at the sides and an 80 px margin at the top and bottom, where text may sit. See [slide types](reference/slide-types.md#shared-rules).

**Schema version.** The `schemaVersion` of a deck, the number of the format it was written for, which tools migrate when it is old. See [the schema version ADR](adr/0013-schema-version-policy.md).

**Skill.** The short instruction folder `skills/pnyx` that teaches an agent the loop of asking, outlining, writing, checking and delivering. See [using pnyx as an AI coding agent](agents/README.md).

**Slide.** One block of a deck with a type, fields, an id and its speaker notes. See [slide types](reference/slide-types.md).

**Speaker page.** The `notes.html` page that shows the current slide, the next slide, the notes and the timer, and that stays in sync with the deck. See [present with the speaker page](how-to/present.md).

**Split view.** The speaker page layout with a large current slide and a narrow column, in one window. See [present with the speaker page](how-to/present.md#pick-a-view).

**Stage.** The fixed 1920 px wide canvas that every slide is drawn on and that the browser scales to the window. See [slide types](reference/slide-types.md#shared-rules).

**Template.** A folder with a starting deck, optional theme and variables that `new` fills in. See [templates](reference/format.md#templates).

**Theme.** A validated file of colours, fonts and shape tokens that compiles to CSS variables. See [themes](reference/themes.md) and [theme schema](reference/theme-schema.md).

**Theme pack.** A folder with a theme and optional layouts, components, icons and a stylesheet. See [restyle a deck](how-to/restyle-a-deck.md#apply-a-theme-pack).

**Trust level.** The `trust` setting of a deck, `strict`, `extended` or `custom`, which says whether it may carry sanitized HTML, project layouts or local scripts. See [trust levels](how-to/trust-levels.md).

**Controls corner.** The bottom corner of the deck page, opposite the pnyx mark, where the view switch, the slide counter and the overview, fullscreen and help buttons stay hidden until the pointer, a tap or Tab visits it. See [present](how-to/present.md#show-the-controls-on-the-deck-page).

**Watermark.** The small pnyx mark in the bottom right corner of every slide by default, which `watermark: false` or `--no-watermark` switches off. See [support pnyx](how-to/support-pnyx.md).
