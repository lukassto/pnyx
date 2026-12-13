# Write a layout

A layout is a folder with three files. It needs `trust: extended`. The example in `examples/showcase` has one, `layouts/pillars`.

## What are the three files?

`layouts/<name>/layout.pnyx` says which fields the layout takes. The first two lines are the [header](../reference/pnyx-files.md) of every `.pnyx` file:

```yaml
pnyx: layout
v: 1
name: pillars
fields:
  heading: { type: markdown, required: true, max: 80 }
  pillars: { type: items, fields: [icon, title, text], maxItems: 4 }
```

Field types are `text`, `markdown`, `list`, `items`, `image` and `icon`. `max` limits characters, `maxItems` limits lists (at most 12).

`layouts/<name>/layout.html` is the template:

```html
<h2 class="pnx-heading">{{{md heading}}}</h2>
{{#each pillars}}
<pnx-component name="pillar" icon="{{icon}}" title="{{title}}" text="{{text}}" />
{{/each}}
```

`layouts/<name>/layout.css` styles it. Every rule is placed under the slides of this layout, and `:scope` is the slide itself.

## Which tags does the template know?

| Tag | Result |
| --- | --- |
| `{{field}}` | The text, escaped. |
| `{{{md field}}}` | The text with `**bold**`, `*italic*`, `code` and links, as safe HTML. |
| `{{#each list}} ... {{else}} ... {{/each}}` | A loop. Inside, `this` is the item, `{{@index}}` and `{{@number}}` count, and outer fields stay visible. |
| `{{#if field}} ... {{else}} ... {{/if}}`, `{{#unless field}}` | A condition. Empty text and empty lists are false. |
| `{{icon "rocket"}}` or `{{icon field}}` | An icon, see [add icons](add-icons.md). |
| `{{asset "images/photo.png"}}` | The URL of an image in the deck folder. |
| `{{> name key="text" other=field}}` | A component from `components/<name>.html`. |

`<pnx-component name="pillar" title="{{title}}" />` is the same as `{{> pillar title=title}}` and works in HTML slides too. There are no expressions, helpers or filters. Limits: 8 nested blocks, 400 loop passes, 120000 characters of output.

## How do I use it?

```markdown
::: custom
layout: pillars
data:
  heading: Three things to **decide** first
  pillars:
    - { icon: rocket, title: Pace, text: How fast ideas arrive }
:::
```

Data that the layout does not declare, or that breaks its limits, is an error with `E_TEMPLATE_DATA`.

## Which limits apply?

The schema sets hard limits so a layout cannot overflow. A file that breaks one fails with `E_FILE_PAYLOAD_INVALID`, which names the file and the field.

| Where | Limit |
| --- | --- |
| `layout.pnyx`, the `fields` of one `items` field | At most 8 |
| `layout.pnyx`, `max` of a field | 1 to 400 characters |
| `layout.pnyx`, `maxItems` of a field | 1 to 12 items |
| `layout.pnyx`, `title` | At most 40 characters |
| `layout.pnyx`, `description` | At most 100 characters |
| `data` of a `custom` slide | At most 24 fields, each key a lower-case name of up to 32 characters |
| One text in `data` | 1 to 400 characters |
| One list in `data` | At most 12 items |

The same limits for `html` slides, and what the sanitizer removes, are in [trust levels](trust-levels.md#known-limits-of-html-slides).

## Can I replace a built-in slide type?

Yes. A layout named `title`, `quote` or any other built-in type replaces it, and it gets the fields of that slide type as data. The order is project, then theme pack, then built-in. Replace one layout, keep the rest.

Layouts do not overflow-check themselves. Check your own with `pnyx lint`, which treats them like built-in ones.

## How does a layout fit every stage shape?

On the [fill stage](../reference/stage.md#the-fill-stage) the canvas follows the window, and its size in design units changes with the window's shape and `typeScale`. Size the layout so that it works on every canvas:

- Use `%`, `fr` and flex for widths, so columns and cards share whatever width the slide has.
- Use px for type, gaps and padding. They stay in proportion, because the whole canvas is scaled to the window.
- Cap running text with `max-width`, such as `max-width: 1500px` or `max-width: 40em`, so a line on a wide canvas stays readable.
- Use the stage properties when a size has to follow the slide: `--pnx-stage-w` and `--pnx-stage-h` are the canvas size, `--pnx-u` is one hundredth of its height. On the fill stage `cqw` and `cqh` work as well.
- Avoid `vw` and `vh`. They describe the browser window, not the slide, and differ in exports and previews.

```css
:scope .pillars {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(480px, 1fr));
  gap: 32px;
}
:scope .pillar-text {
  max-width: 40em;
}
:scope .pillar-icon {
  height: calc(var(--pnx-u) * 8);
}
```

The [stage reference](../reference/stage.md#sizes-for-layout-authors) lists the properties.
