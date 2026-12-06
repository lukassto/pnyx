# How pnyx compares

This page compares pnyx with other presentation tools, says when to pick them instead, and states what was checked. Star counts and versions were checked on 2026-12-02 and change over time.

## What differs?

pnyx targets one workflow: an agent writes a deck, a person reviews and presents it. The other tools target people or developers who write slides directly. That makes the comparison about fit, not about which tool is better.

| Tool | Stars | Version | License | What it is |
| --- | --- | --- | --- | --- |
| [Slidev](https://github.com/slidevjs/slidev) | 49.7k | v53.2.1 | MIT | Markdown slides on Vue and Vite, with components and live code. |
| [reveal.js](https://github.com/hakimel/reveal.js) | 72.7k | 6.0.2 | MIT | HTML presentation framework with a large plugin ecosystem. |
| [Marp CLI](https://github.com/marp-team/marp-cli) | 4.0k | v4.5.1 | MIT | Markdown to HTML, PDF and PPTX with themes in CSS. |
| [Spectacle](https://github.com/FormidableLabs/spectacle) | 10.2k | not recorded | MIT | React components for slides. |
| [impress.js](https://github.com/impress/impress.js) | 38.2k | last release in 2022 | MIT | CSS3 transforms and a free-form canvas. |
| [frontend-slides](https://github.com/zarazhangrui/frontend-slides) | 33.5k | not recorded | MIT | An agent skill that generates HTML slides. |
| [presenterm](https://github.com/mfontanini/presenterm) | 9.0k | not recorded | BSD-2 | Markdown presentations in the terminal. |
| [mdx-deck](https://github.com/jxnblk/mdx-deck) | not recorded | dormant since 2023 | not recorded | MDX slides built from React components. |

## When should you pick something else?

- **Slidev** when you write slides yourself, want Vue components and live code in them, and accept a Node dev server and a build step for the audience view.
- **reveal.js** when you want a mature framework, a plugin ecosystem and full control over HTML and JavaScript in slides.
- **Marp** when you write Markdown by hand and need PPTX or PDF output with CSS themes.
- **Spectacle or mdx-deck** when your slides are React components. mdx-deck has not seen updates since 2023.
- **impress.js** when you want a zooming, free-form canvas instead of a linear deck.
- **presenterm** when you present in a terminal.
- **frontend-slides** when you want an agent to generate free-form HTML slides in one pass and accept that the layout is not checked by a schema.

## When does pnyx fit?

- An agent produces the deck and you want errors and layout problems caught before a person sees it.
- Speaker notes must stay with their slide and be derived into a speaker script.
- Decks come from a brand template that must be reused as data.
- You want output that is a static folder or one HTML file, with a presenter page that works from `file://`.
- Decks should run no author code unless their author chooses it: a deck is `strict` by default, see [trust levels](../how-to/trust-levels.md).

## What was checked?

Stars, versions and licenses come from the repositories on 2026-12-02. The descriptions state the main purpose of each tool and are not a feature audit. Where a value was not recorded, the table says so instead of guessing.
