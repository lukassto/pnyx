---
schemaVersion: 1
title: "{{title}}"
lang: en
duration: 10
theme: themes/journey/theme.pnyx
trust: custom
---

::: title
id: journey
title: JOURNEY
subtitle: "A flight through any topic: one stop per idea, one camera, no slides."
kicker: Template · edit deck.md and custom.js
:::

Notes:
Welcome. This is the template: a presentation as a flight through a procedural city. Each stop is one idea. Press the right arrow to take off.

---

::: custom
id: statement
layout: stop
data:
  kicker: "Layout · stop"
  title: One stop, one idea.
  blocks:
    - { text: "A *stop* has a headline and up to four text cards. Each card appears on its own step.", step: "0" }
    - { text: "Press the right arrow to reveal the next card. When the last step is done, the camera flies on to the next stop.", step: "1" }
    - { text: "Keep a card to two sentences. The big numeral is for the one number people should remember.", step: "2" }
  num: "3"
  caption: cards, one step each
  numStep: "2"
:::

Notes:
Explain what a stop is. Three cards, three steps. The numeral appears on the last step.

---

::: custom
id: diagram
layout: stop-diagram
data:
  kicker: "Layout · stop-diagram"
  title: Diagrams animate their own packets.
  blocks:
    - { text: "A *diagram* is a set of nodes and links defined in custom.js. Every step can send packets along routes, dim nodes and cut links.", step: "0" }
    - { text: "Packets that travel along a route show a process: a request, a data flow, a hand-over.", step: "2" }
    - { text: "A cut link and a red cross show what happens when a part fails or is skipped.", step: "3" }
  captions:
    - "**0** · A diagram is nodes and links. Write one caption per step."
    - "**1** · A blue packet asks the lookup node a question and gets the answer back."
    - "**2** · Packets go out along the fast path. White acknowledgements come back."
    - "**3** · The fast link breaks. Traffic takes the slow path, and one packet is lost on the way."
:::

Notes:
Walk the diagram in four steps: the map, a lookup, packets with acknowledgements, a broken link. The captions are in deck.md, the nodes and flows in custom.js.

---

::: custom
id: terminal
layout: stop-terminal
data:
  kicker: "Layout · stop-terminal"
  title: Terminals type their script.
  blocks:
    - { text: "A *terminal* stop types commands and prints their output, line by line.", step: "0" }
    - { text: "Each step plays one script. Earlier scripts stay on screen. Use real output: people notice invented numbers.", step: "1" }
  termName: tty1 · your-host
  lines:
    - { step: "0", kind: c, text: "$ cat topic.txt" }
    - { step: "0", kind: o, text: "Replace this text in deck.md." }
    - { step: "0", kind: c, text: "$ ls layouts/" }
    - { step: "0", kind: o, text: "title  stop  stop-diagram  stop-terminal" }
    - { step: "0", kind: o, text: "stop-timeline  stop-demo  stop-outro" }
    - { step: "1", kind: c, text: '$ echo "one script per step"' }
    - { step: "1", kind: o, text: "one script per step" }
    - { step: "1", kind: k, text: "# the earlier lines stay above" }
:::

Notes:
The terminal types two scripts, one per step. Replace them with commands that really produce the output you show.

---

::: custom
id: timeline
layout: stop-timeline
data:
  kicker: "Layout · stop-timeline"
  title: Events line up along one boulevard.
  blocks:
    - { text: "The camera flies along the pillars. Each *step* moves it on. Pillars grow taller along the way.", step: "0" }
  num: "10"
  unit: events
  caption: any number up to 12 works, the boulevard grows
  numStep: "4"
  events:
    - { label: Phase 1, text: The first event }
    - { label: Phase 2, text: A second event }
    - { label: Phase 3, text: Something changes }
    - { label: Phase 4, text: A milestone }
    - { label: Phase 5, text: Growth begins }
    - { label: Phase 6, text: A turning point }
    - { label: Phase 7, text: A new standard }
    - { label: Phase 8, text: Everyone joins }
    - { label: Phase 9, text: A surprise }
    - { label: Phase 10, text: Today }
:::

Notes:
Fly the timeline, one press per step. The labels fade in as the camera passes them.

---

::: custom
id: stats
layout: stop
data:
  kicker: "Layout · stop with facts"
  title: Numbers get their own stop.
  blocks:
    - { text: "A stop with *facts* shows one huge numeral and a row of small figure cards.", step: "0" }
    - { text: "Use it when the point of the stop is a number. Always say where the number comes from.", step: "1" }
  num: "42"
  caption: the one number to remember
  numStep: "0"
  facts:
    - { value: "4", label: fact cards fit in a row, step: "1" }
    - { value: "1.5", unit: x, label: units sit beside the value, step: "1" }
    - { value: "100", unit: "%", label: "made up: replace me", step: "1" }
:::

Notes:
The numeral and the fact cards are placeholders. Replace them and name the source in the caption or in these notes.

---

::: custom
id: funny
layout: stop
data:
  kicker: "Layout · stop with a badge"
  title: Keep one story people repeat later.
  badge: True story
  blocks:
    - { text: "A *badge* turns a stop into the place for a true, small, memorable story.", step: "0" }
    - { text: "The sculpture is a list of simple shapes in custom.js, voxelised at load time. Swap it for anything that fits your story.", step: "1" }
  num: "1"
  caption: story per talk is enough
  numStep: "1"
:::

Notes:
Tell the story in one breath. The badge says it is true; make sure it is.

---

::: custom
id: cables
layout: stop
data:
  kicker: "Landmark · cables"
  title: Landmarks are interchangeable.
  blocks:
    - { text: "Any stop can use any *landmark*. Here a stop sits on a lake crossed by streams of packets.", step: "0" }
    - { text: "Nine landmark kinds ship with the template: nodes, mesh, hub, cables, halls, voxel, portal, orbits and boulevard.", step: "1" }
  num: "9"
  unit: kinds
  caption: of landmark
  numStep: "1"
:::

Notes:
Landmarks are chosen per slide id in custom.js. Each has options listed in the how-to.

---

::: custom
id: demo
layout: stop-demo
data:
  kicker: "Layout · stop-demo"
  title: Open the real thing.
  blocks:
    - { text: "A *demo* stop has an editable link. Press the button: it opens in a new window and the deck waits.", step: "0" }
  num: Live
  caption: editable link, remembered in this browser
  numStep: "0"
  demoLabel: Live link · editable
  demoNote: "Opens in a new window. Switch back to this window: the deck waits on this stop."
:::

Notes:
Open the link, show it for ten seconds, come back. No network? Skip the stop: the link is editable.

---

::: custom
id: orbits
layout: stop
data:
  kicker: "Landmark · orbits"
  title: Look up for the big picture.
  side: right
  blocks:
    - { text: "The *orbits* landmark fills the sky with shells of moving packets. The camera looks up from the ground.", step: "0" }
    - { text: "It suits a what-comes-next stop before the ending.", step: "1" }
  num: "8"
  unit: shells
  caption: of packets around the horizon
  numStep: "1"
:::

Notes:
The sky stop. Good for the outlook before the closing.

---

::: custom
id: landing
layout: stop-outro
data:
  kicker: Landing
  title: Thank you.
  blocks:
    - { text: "The last stop shows the closing cards. Press next once more: the lights go out until one packet remains.", step: "0" }
  closingTitle: Thank you.
  closingSub: Questions?
:::

Notes:
Close, then press next once more for the lights-out sequence.
