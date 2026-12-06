---
schemaVersion: 1
title: Planning a deck with a brief
lang: en
duration: 8
theme: cyan-mint
brand:
  name: Agent brief
  footer: Planning a deck with a brief
brief:
  thesis: A short brief lets an agent plan the deck before it writes a slide.
  audience: People who ask an agent for a presentation
  mustInclude:
    - The four brief fields
    - A worked example
    - What the agent does next
  mustAvoid:
    - Slides that repeat the notes
    - More than one idea per slide
---

::: title
id: planning-a-deck-with-a-brief
title: Planning a deck with a **brief**
subtitle: What an agent decides before it writes the first slide
kicker: Working with agents
author: An example deck
timing: 40
:::

Notes:
This deck is its own example. The frontmatter at the top of its file holds a brief, and every slide was planned against it.

---

::: statement
id: the-thesis
text: A short *brief* lets an agent plan before it writes.
timing: 50
:::

Notes:
This is the thesis from the brief, shown as a slide. A deck has one thesis, and every slide should serve it. An agent that knows the thesis can say no to a slide that does not.

---

::: table
id: the-four-brief-fields
title: The four brief fields
columns:
  - Field
  - What it holds
  - Agent use
rows:
  - - thesis
    - The one claim
    - Orders the outline
  - - audience
    - Who listens
    - Sets depth and tone
  - - mustInclude
    - Required points
    - Becomes slides
  - - mustAvoid
    - Things to leave out
    - Checked at the end
timing: 90
:::

Notes:
Every field is optional, and the brief can be a single line. These four are enough for an agent to plan. The skill reads them before the outline, and the lint step can check the finished deck against them.

---

::: steps
id: how-the-agent-plans
title: How the agent plans
steps:
  - title: Read the brief
    text: Thesis, audience, must include.
  - title: Outline
    text: One slide per required point.
  - title: Choose layouts
    text: A type that fits each point.
  - title: Write and check
    text: Validate, render, look.
timing: 90
:::

Notes:
The outline comes before any slide text. The agent names each slide and says which required point it covers. Then it picks a slide type for each point, writes the content, validates and looks at the rendered images.

---

::: compare
id: with-and-without
title: With and without a brief
left:
  title: No brief
  items:
    - The agent guesses the audience
    - Topics drift
    - You edit the result a lot
  tone: bad
right:
  title: A short brief
  items:
    - The audience sets depth
    - Slides follow the thesis
    - Edits are small
  tone: good
timing: 80
:::

Notes:
A worked example of the difference. Without a brief, the first draft is a guess and most of the time goes into corrections. With one, the draft already points the right way.

---

::: code
id: a-worked-example
title: A worked example
language: yaml
code: |
  brief:
    thesis: Reviews catch risk, not typos.
    audience: New engineers
    mustInclude:
      - Review order
      - Three comments
    mustAvoid:
      - Tool talk
caption: A brief for a talk on code review
timing: 80
:::

Notes:
A brief for a different talk. From this, the agent would plan about a dozen slides: one for the order, one for each example comment, and a few to frame the thesis. It would leave out any comparison of tools.

---

::: closing
id: what-the-agent-does-next
title: What the agent does next
text: Plan, write, validate, look
timing: 50
:::

Notes:
After the brief it plans, writes, validates and renders. You review the images and the notes, and ask for changes in plain words.
