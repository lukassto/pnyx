---
schemaVersion: 1
title: Charts, diagrams and inline icons
lang: en
duration: 8
theme: cyan-mint
brand:
  name: pnyx
  footer: Visuals in one text file
---

::: title
id: show-the-data
title: Show the **data**
subtitle: Charts, diagrams, icons, frames and code steps in one deck
kicker: Visuals
:::

Notes:
This deck uses every visual feature once. Charts and icons need nothing at build time, diagrams need Playwright and Mermaid.

---

::: chart
id: revenue-by-quarter
kind: bar
title: Revenue grew every quarter but one
labels:
  - Q1
  - Q2
  - Q3
  - Q4
series:
  - values:
      - 12
      - 18
      - 15
      - 24
highlight: 4
unit: M
caption: Revenue in millions, the last quarter highlighted
:::

Notes:
One highlighted bar carries the message, the others stay quiet.

---

::: cards
id: icons-in-text
title: Icons :icon{lucide:sparkles} in text
cards:
  - title: :icon{lucide:rocket} Fast
    text: Icons follow the size and colour of the text around them.
    tone: accent
  - title: :icon{lucide:shield} Safe
    text: Names are checked against the icon registry at build time.
:::

Notes:
The syntax is colon, icon, then the pack and name in braces.

---

::: chart
id: adoption-by-team
kind: line
title: Two teams moved, one did not
labels:
  - Jan
  - Feb
  - Mar
  - Apr
  - May
  - Jun
series:
  - name: Platform
    values:
      - 20
      - 34
      - 48
      - 61
      - 77
      - 90
  - name: Design
    values:
      - 15
      - 22
      - 30
      - 41
      - 52
      - 60
  - name: Support
    values:
      - 12
      - 14
      - 13
      - 15
      - 14
      - 16
highlight: Platform
unit: "%"
:::

Notes:
Lines are labelled at their end, so nobody has to look up a legend.

---

::: image
id: framed-screens
title: Framed screens
images:
  - src: images/screen.svg
    alt: A grey layout of a dashboard with a sidebar and four panels
    caption: A browser frame
    frame: browser
  - src: images/screen.svg
    alt: The same grey layout in a duotone treatment
    caption: A device frame with duotone
    frame: device
    effect: duotone
:::

Notes:
Frames and the duotone effect are plain CSS, the image file stays untouched.

---

::: chart
id: where-time-goes
kind: donut
title: Where the week goes
labels:
  - Meetings
  - Writing
  - Review
  - Other
series:
  - values:
      - 8
      - 14
      - 10
      - 8
highlight: Writing
unit: h
:::

Notes:
The share in the middle follows the highlighted segment.

---

::: diagram
id: how-a-deck-is-built
title: From text to a deck
source: |
  flowchart LR
    A[deck.md] --> B{Valid?}
    B -->|yes| C[Render]
    B -->|no| D[Fix]
    D --> A
    C --> E[index.html]
caption: The build loop
:::

Notes:
Diagrams are drawn at build time. The built deck needs no browser.

---

::: code
id: step-by-step
title: Walk through the code
language: ts
code: |
  const deck = parse(source);
  const issues = validate(deck);
  if (issues.length > 0) {
    report(issues);
  }
  const files = render(deck);
  await write(files);
caption: Three steps, one highlight each
highlight: 1-2|3-5|6-7
:::

Notes:
Press the right arrow to move the highlight to the next group of lines.

---

::: statement
id: auf-deutsch
text: Dieser Satz ist **deutsch**, der Rest des Decks englisch.
lang: de
:::

Notes:
A slide can carry its own language for hyphenation and screen readers.
