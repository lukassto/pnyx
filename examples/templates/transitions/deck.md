---
schemaVersion: 1
title: "{{title}}"
lang: en
duration: 10
trust: custom
theme: theme.pnyx
---

::: custom
id: cover
layout: panel
background: image:assets/dawn.jpg
data:
  chapter: Start
  kicker: A pnyx template
  heading: ["Moving", "*slides*"]
  size: xl
  rule: "yes"
  lead: Thirteen transitions of its own next to those of pnyx, ten layouts, counters, line icons and a progress bar that stretches. Press the right arrow to begin.
  button: Begin
  footnote: "No. 01 · 14 slides"
  sun: "yes"
:::

Notes:
Say what the template is: one deck where every slide names the way it arrives. The sun on the cover is the start of the first transition.

---

::: custom
id: the-idea
layout: figure
background: image:assets/paper.jpg
data:
  chapter: Start
  transition: iris
  kicker: The idea
  number: "13"
  numberSmall: transitions
  lead: Every slide names the way it arrives. This one opened like an *iris* from the sun on the cover.
  dotsOn: "13"
  dotsTotal: "20"
  caption: One dot for each transition of the script, room for seven more
:::

Notes:
The number counts up when the slide arrives. Each dot is one transition. Adding your own takes a few lines in scripts/transitions.js.

---

::: custom
id: in-the-box
layout: bars
background: image:assets/warm.jpg
_transition: morph
data:
  chapter: Start
  kicker: What is in the box
  heading: ["Ten layouts.", "*Thirteen* ways", "to arrive."]
  lead: Layouts decide where things go. Transitions decide how a slide gets there. They never depend on each other.
  bars:
    - { value: "10", caption: layouts, captionB: in layouts/, level: "22", tone: ink }
    - { value: "45", caption: line icons, captionB: in icons/, level: "70", tone: deep, share: "yes" }
:::

Notes:
The green block travelled from the previous slide to this bar. A shared element is marked with data-morph on both slides, and the slide asks pnyx for the morph with _transition: morph.

---

::: custom
id: layouts
layout: chapter
background: image:assets/fields.jpg
data:
  chapter: I · Layouts
  transition: split
  veilLeft: "66, 26, 12"
  numeral: I
  kicker: Chapter one
  heading: ["Layouts"]
  subtitle: ["Ten shapes for a slide,", "one block of data each."]
  lead: A custom slide names a layout and fills its fields. The text is plain data, so an agent can write it and you can read it.
  icon: sprout
  iconPos: bl
:::

Notes:
The slide broke along a diagonal seam. Every layout is a folder in layouts/ with a template, a stylesheet and the list of its fields.

---

::: custom
id: three-to-start
layout: cards
background: image:assets/canopy.jpg
data:
  chapter: I · Layouts
  transition: tiles
  veilVertical: "18, 30, 22"
  kicker: Three to start with
  heading: ["Pick the shape that *fits.*"]
  cards:
    - { icon: book, title: Panel, text: "A column of text beside a picture. Use it for covers, endings and lists of points." }
    - { icon: layers, title: Figure and bars, text: "One big counted number, or bars that count up. The coloured block can travel to the next slide." }
    - { icon: mountain, title: Chapter, text: "A huge heading over a picture with a line icon. The icon can be the way into the next slide." }
:::

Notes:
Each card arrives with a key press. The tiles that brought this slide in are a grid that grows in a diagonal wave.

---

::: custom
id: motion
layout: chapter
background: image:assets/sea.jpg
data:
  chapter: II · Motion
  transition: liquid
  veilLeft: "16, 34, 46"
  high: "yes"
  ripples: "yes"
  kicker: Chapter two
  heading: ["Motion"]
  subtitle: ["*Everything moves*", "for a reason."]
  lead: "Text rises through masks, strokes draw themselves and numbers count up. A move can be turned back at any moment: press the left arrow in the middle of a transition."
  icon: wave
  iconPos: tr
:::

Notes:
The water rose over the cards and the old heading wobbled under it. Try pressing the arrow keys quickly: moves are reversed or cut short, never lost.

---

::: custom
id: by-name
layout: feature
background: image:assets/city.jpg
data:
  chapter: III · Names
  transition: zoom
  kicker: Chapter three
  number: "13"
  subtitle: ["transitions,", "by name."]
  lead: Set transition in the data of a slide. The name is the only thing the slide needs to know. The transitions of pnyx work beside them.
  listTitle: A few of them
  tiles:
    - { icon: sun, title: Iris, text: "A circle opens from a sun." }
    - { icon: layers, title: Cube, text: "The slide is a face that turns." }
    - { icon: clock, title: Flip, text: "A card turned over." }
    - { icon: book, title: Curl, text: "A page of a book." }
:::

Notes:
The camera dived through the icon of the previous slide and this one opened inside it. Name the focal icon with the class tx-focal.

---

::: custom
id: fits-together
layout: orbit
background: image:assets/mist.jpg
data:
  chapter: III · Names
  transition: cube
  kicker: How it fits together
  heading: ["pnyx stays in *charge.*"]
  lead: The deck file holds the words. Layouts, icons and the script hold the look. Speaker notes, timing, the overview and export come from pnyx itself.
  note: Press S for the speaker page.
  centerIcon: gear
  centerLabel: Script
  ring1Label: In the deck
  ring1:
    - { icon: book, label: Slides }
    - { icon: note, label: Notes }
    - { icon: clock, label: Timing }
  ring2Label: In the template
  ring2:
    - { icon: layers, label: Layouts }
    - { icon: star, label: Icons }
    - { icon: spark, label: Colours }
:::

Notes:
The two slides were faces of a cube. The rings draw themselves one key press at a time.

---

::: custom
id: make-it-yours
layout: panel
background: image:assets/hills.jpg
data:
  chapter: IV · Yours
  transition: lines
  width: "50"
  glass: "yes"
  kicker: Chapter four
  heading: ["Make it", "*yours*", "in minutes."]
  size: l
  lead: Change the palette, swap the pictures, edit the words. The transitions come along.
  statValue: "3"
  statText: "steps: palette, pictures, words"
:::

Notes:
Lines slid out through their masks, a slanted wipe brought this slide and the lines rose in.

---

::: custom
id: three-steps
layout: columns
background: image:assets/fields.jpg
data:
  chapter: IV · Yours
  transition: flip
  veilSide: "28, 22, 18"
  kicker: Three steps
  heading: ["Swap the topic", "in *three steps.*"]
  numerals: roman
  columns:
    - { title: Write the words, text: "Edit deck.md. Every slide is one block of data for a layout." }
    - { title: Swap the pictures, text: "Run tools/make-backgrounds.py for new ones or put your own into assets/." }
    - { title: Change the palette, text: "Colours live in theme.pnyx and in the first lines of custom.css." }
:::

Notes:
The slide turned over like a card. Mid-way you could see the thin edge of the card.

---

::: custom
id: layers
layout: layers
background: image:assets/mist.jpg
data:
  chapter: V · Depth
  transition: blinds
  kicker: Chapter five
  heading: ["Layers move at", "*their own pace.*"]
  lead: The ridges and the mist are drawn by the layout and slide at different speeds when the camera moves. Any layer with a depth class takes part.
  icon: birds
:::

Notes:
Blinds opened one slat after the other. The next transition moves the camera sideways, so watch the ridges.

---

::: custom
id: still-works
layout: panel
background: image:assets/cool.jpg
data:
  chapter: V · Depth
  transition: parallax
  side: right
  width: "48"
  glass: "yes"
  kicker: Good to know
  heading: ["Everything else", "keeps *working.*"]
  size: sm
  items:
    - { title: Speaker page, text: "Press S. Notes, the timer and the next slide come from pnyx." }
    - { title: Overview and jumps, text: "Press G. A jump over several slides cross-fades instead of playing each transition." }
    - { title: Reduced motion, text: "With reduced motion, or ?static, the deck shows complete still slides." }
:::

Notes:
The camera moved sideways and each layer slid at its own speed.

---

::: custom
id: last-thought
layout: statement
background: image:assets/warm.jpg
data:
  chapter: End
  transition: curl
  kicker: One last thought
  heading: ["A slide should arrive", "the way its idea *does*"]
  lead: Pick a transition because it says something, not because it is there.
:::

Notes:
The page turned over the spine of a book. The full stop at the end of the heading is the dot of the next transition.

---

::: custom
id: start-again
layout: panel
background: image:assets/dawn.jpg
data:
  chapter: End
  transition: dot
  kicker: Start
  heading: ["Make the", "*next one*", "yours."]
  size: lg
  rule: "yes"
  lead: Copy this folder, change the words, keep the motion.
  button: Start again
  action: home
  footnote: Transitions template
  sun: "yes"
:::

Notes:
The dot flew along an arc and grew into the sun. The button goes back to the first slide.
