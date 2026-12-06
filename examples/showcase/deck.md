---
schemaVersion: 1
title: Slides that move with purpose
lang: en
duration: 8
theme: bold-gradient
trust: extended
brand:
  name: Showcase
  footer: Motion, icons and layouts
brief:
  thesis: Motion earns its place when it explains the order of ideas.
  audience: Anyone who builds slide decks
---

::: title
id: motion-with-purpose
title: Slides that **move** with purpose
subtitle: Animation presets, icons, backgrounds and a custom layout in one deck
kicker: A short guide
background: aurora
transition: slide-left
anim: fade-up
:::

Notes:
Open with the claim: motion should explain order, not decorate. Everything on the next slides is declared as text, nothing is recorded.

---

::: custom
id: three-pillars
layout: pillars
class: none
data:
  heading: Three things to **decide** first
  intro: Each one is a field in the deck, not a plugin.
  pillars:
    - { icon: rocket, title: Pace, text: "How fast ideas **arrive**" }
    - { icon: orbit, title: Focus, text: Where the eye rests }
    - { icon: shield-check, title: Calm, text: Respect reduced motion }
:::

Notes:
The layout and its cards are templates in the project folder. The orbit icon is a local SVG file.

---

::: html
id: numbers-and-chips
title: Numbers and lists
html: |
  <div class="two-col">
    <div>
      <p class="big-number" data-anim="count-up" data-duration="1400">92%</p>
      <p class="lede">of the room remembers the slide where something moved first.</p>
    </div>
    <ul class="chips" data-anim="stagger">
      <li>Fade up</li>
      <li>Slide in</li>
      <li>Pop</li>
      <li>Count up</li>
      <li>Stagger</li>
    </ul>
  </div>
:::

Notes:
The number counts up when the slide opens. The chips arrive one after the other. Both stop when the system asks for reduced motion.

---

::: html
id: drawing-and-focus
title: Draw, type, spotlight
html: |
  <div class="two-col">
    <svg class="draw" data-anim="draw-svg" data-duration="1800" viewBox="0 0 280 160" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 140 L70 80 L120 110 L190 30 L268 52"/>
      <circle cx="190" cy="30" r="10"/>
    </svg>
    <div data-anim="spotlight" style="padding:48px;border-radius:24px;background:var(--pnx-surface)">
      <p class="lede" data-anim="typewriter" data-duration="2200">Move the pointer over this card.</p>
    </div>
  </div>
:::

Notes:
The line draws itself, the text types out, and the card follows the pointer with a soft light.

---

::: steps
id: reveal-in-order
title: Reveal in order
_build: items
_transition: zoom
steps:
  - title: Set the claim
    text: One idea per slide
  - title: Show the proof
    text: Reveal it step by step
  - title: Land the ask
    text: End on a single action
:::

Notes:
Press the arrow key to reveal each step. The step count is known when the deck is built, so the speaker view stays in sync.

---

::: quote
id: calm-quote
text: Good motion is the kind you only notice when it is missing.
author: A designer's rule of thumb
_background: noise
_transition: fade
:::

Notes:
This slide uses the spot form, so the noise background does not carry over to the closing slide.

---

::: closing
id: thanks
title: Move, then calm down
text: Try the presets, then switch the theme without touching the text.
:::

Notes:
Close by showing the same deck in a second theme pack.
