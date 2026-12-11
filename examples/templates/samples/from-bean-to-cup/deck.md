---
schemaVersion: 1
title: From bean to cup
lang: en
duration: 12
trust: custom
theme: theme.pnyx
---

::: custom
id: cover
layout: panel
background: image:assets/sunrise.jpg
data:
  chapter: Start
  kicker: A journey in eight steps
  heading: ["Bean", "*to cup*"]
  size: xl
  rule: "yes"
  lead: Every cup of coffee starts as a seed on a hillside and ends in your hands. This is the road in between.
  button: Begin the journey
  footnote: "No. 01 · 15 slides"
  sun: "yes"
:::

Notes:
Open with the sun and the question: where does the cup in your hand come from? Eight steps follow, from the farm to the first sip.

---

::: custom
id: two-species
layout: figure
background: image:assets/paper.jpg
data:
  chapter: Start
  transition: iris
  kicker: Two species
  number: "60"
  numberSmall: "% arabica"
  lead: Roughly six cups in ten are *arabica*, sweeter and more fragrant, grown high and slowly. Most of the rest is robusta, which is bolder, richer in caffeine and happier in the heat.
  dotsOn: "60"
  dotsTotal: "100"
  caption: One dot, one cup in a hundred · rough share of world production
:::

Notes:
The share is approximate and moves from year to year. Arabica grows best at altitude, robusta closer to sea level.

---

::: custom
id: in-the-cup
layout: bars
background: image:assets/crema.jpg
_transition: morph
data:
  chapter: Start
  kicker: What is in your cup
  heading: ["Almost all", "of it is *water.*"]
  lead: A good filter coffee holds only about one percent dissolved coffee. The rest is the water you brewed with, so the water matters as much as the bean.
  bars:
    - { value: "1", prefix: "≈", suffix: "%", caption: "of the cup is", captionB: dissolved coffee, level: "3", tone: ink }
    - { value: "99", prefix: "≈", suffix: "%", caption: "of the cup is", captionB: water, level: "70", tone: deep, share: "yes" }
:::

Notes:
The green block from the last slide became the tall bar, a morph of pnyx. Filter coffee is usually brewed to about 1.15 to 1.35 percent dissolved solids.

---

::: custom
id: farm
layout: chapter
background: image:assets/terraces.jpg
data:
  chapter: I · Farm
  transition: tiles
  veilLeft: "34, 24, 12"
  numeral: I
  kicker: Chapter one
  heading: ["Farm"]
  subtitle: ["A tree on a hillside,", "three years from its first cherry."]
  lead: Coffee grows in the warm belt around the equator, often between 1,000 and 2,000 metres, where cool nights slow the ripening. A new tree needs about three years to bear fruit.
  icon: sprout
  iconPos: bl
:::

Notes:
Altitude is the quiet secret: cooler air means slower ripening and more flavour. The tiles that brought us here are the terraces.

---

::: custom
id: three-needs
layout: cards
background: image:assets/canopy.jpg
data:
  chapter: I · Farm
  transition: liquid
  veilVertical: "14, 28, 18"
  kicker: Three things a coffee tree needs
  heading: ["Shade, rain and *patience.*"]
  cards:
    - { icon: leaf, title: Shade, text: "Taller trees above the coffee keep the soil cool and give birds and insects a home." }
    - { icon: rain, title: "A dry season, then rain", text: "A burst of rain makes the hillside flower for a few days. The white blossoms become green cherries." }
    - { icon: clock, title: Time, text: "Cherries need six to nine months to ripen, and they do not ripen all at once." }
:::

Notes:
The water rose over the slide because the rain is what wakes the trees. One card per key press.

---

::: custom
id: harvest
layout: chapter
background: image:assets/cherries.jpg
data:
  chapter: II · Harvest
  transition: zoom
  veilLeft: "42, 14, 10"
  numeral: II
  kicker: Chapter two
  heading: ["Harvest"]
  subtitle: ["Ripe cherries are red,", "and they are picked one by one."]
  lead: "On steep hillsides most coffee is picked by hand. Good farms walk the same trees again and again so that only ripe cherries are taken. Each cherry holds two seeds: the beans."
  icon: cherry
  iconPos: tr
:::

Notes:
We dived into the cherry of the last slide and opened it. Two seeds sit face to face inside; a single round seed is called a peaberry.

---

::: custom
id: drying
layout: feature
background: image:assets/beds.jpg
data:
  chapter: III · Drying
  transition: cube
  kicker: Chapter three
  number: "11"
  numberSuffix: "%"
  subtitle: ["moisture is what a", "green bean is dried to."]
  lead: Fresh from the cherry a bean is far too wet to keep. It is dried in the sun on raised beds or patios, raked often, for roughly two to four weeks.
  listTitle: Four ways to finish
  tiles:
    - { icon: sun, title: Natural, text: "The whole cherry dries in the sun, fruit and all." }
    - { icon: drop, title: Washed, text: "The fruit is removed first, then the beans are dried." }
    - { icon: leaf, title: Honey, text: "Some of the sticky fruit stays on while the bean dries." }
    - { icon: scale, title: Sorted, text: "Dry beans are hulled and graded by size and density." }
:::

Notes:
Dried to roughly ten to twelve percent moisture, green coffee keeps for months. The cube turned like a bed of beans being raked.

---

::: custom
id: the-road
layout: layers
background: image:assets/sky.jpg
data:
  chapter: IV · Journey
  transition: parallax
  kicker: Chapter four
  heading: ["Green coffee takes", "*the long way.*"]
  lead: Dry beans travel in sacks, often by ship, for weeks. Most coffee is roasted close to where it is drunk, so the beans cross oceans before they ever meet a flame.
  icon: ship
:::

Notes:
The camera moved sideways and the ridges slid at different speeds. Green beans stay fresh far longer than roasted ones, which is why they travel unroasted.

---

::: custom
id: roast
layout: chapter
background: image:assets/ember.jpg
data:
  chapter: V · Roast
  transition: flip
  veilLeft: "40, 18, 8"
  numeral: V
  kicker: Chapter five
  heading: ["Roast"]
  subtitle: ["Near 200 °C a bean turns brown,", "swells and starts to crack."]
  lead: In a hot drum the bean loses water and turns from green to brown. Sugars caramelise and hundreds of aroma compounds form. The first crack, near 200 °C, is a sound roasters listen for.
  icon: flame
  iconPos: bl
:::

Notes:
The slide turned over like beans in a drum. Roasting is a few minutes of careful heat that decides most of the flavour.

---

::: custom
id: levels
layout: columns
background: image:assets/roast.jpg
data:
  chapter: V · Roast
  transition: blinds
  veilSide: "30, 18, 10"
  kicker: Roast levels
  heading: ["Light, medium,", "*or dark?*"]
  numerals: roman
  columns:
    - { title: Light, text: "Short and gentle. Bright, fruity and floral, with the character of the origin up front." }
    - { title: Medium, text: "Balanced. Sweetness and body come forward, with notes of caramel and nuts." }
    - { title: Dark, text: "Long and hot. Smoky, bitter and bold, with less of the origin left." }
:::

Notes:
There is no best roast, only the one you like. Lighter roasts show the farm, darker ones show the roaster.

---

::: custom
id: grind
layout: orbit
background: image:assets/paper.jpg
data:
  chapter: VI · Grind
  transition: lines
  kicker: Chapter six
  heading: ["Grind *just*", "before you brew."]
  lead: Ground coffee loses its aroma within minutes. Grind size sets how fast water gets through, so the shorter the brew, the finer the grind.
  note: A burr grinder cuts an even size, a blade chops unevenly.
  centerIcon: bean
  centerLabel: Beans
  ring1Label: Fine
  ring1:
    - { icon: cup, label: Espresso }
    - { icon: flame, label: Moka pot }
    - { icon: kettle, label: Turkish }
  ring2Label: Coarse
  ring2:
    - { icon: drop, label: Filter }
    - { icon: scale, label: French press }
    - { icon: moon, label: Cold brew }
:::

Notes:
Lines of text left through their masks and a slanted wipe brought the rings. Finer grind means more surface, so water extracts faster.

---

::: custom
id: brew
layout: feature
background: image:assets/steam.jpg
data:
  chapter: VII · Brew
  transition: split
  kicker: Chapter seven
  number: "60"
  numberSuffix: " g"
  subtitle: ["of coffee for a litre", "of water, to start."]
  lead: A good first guess for filter coffee is about 60 grams of ground coffee to a litre of water, just off the boil. Taste it, then change one thing at a time.
  listTitle: Four things to adjust
  tiles:
    - { icon: scale, title: Ratio, text: "More coffee for a stronger cup, less for a lighter one." }
    - { icon: thermometer, title: Water, text: "Between 92 and 96 °C, just off the boil." }
    - { icon: clock, title: Time, text: "About three to four minutes for a filter, half a minute for an espresso." }
    - { icon: drop, title: Quality, text: "Soft, clean water tastes best. Very hard water dulls the cup." }
:::

Notes:
The slide split along a seam like two streams of water. Change one variable at a time or you will never know what helped.

---

::: custom
id: first-sip
layout: panel
background: image:assets/cup.jpg
data:
  chapter: VIII · Sip
  transition: curl
  side: right
  width: "48"
  glass: "yes"
  kicker: Chapter eight
  heading: ["The first", "*sip.*"]
  size: sm
  items:
    - { title: Aroma, text: "Smell it first. Most of what you taste is really smell." }
    - { title: Acidity, text: "A bright, lively edge, like in a good apple. It is not sourness." }
    - { title: Sweetness and body, text: "How round, heavy and sweet the cup feels, and how long it lasts." }
:::

Notes:
A page of the book turned over. Slow down here: the last step is yours.

---

::: custom
id: one-cup
layout: statement
background: image:assets/dawn.jpg
_transition: slide
data:
  chapter: Epilogue
  kicker: One last thought
  heading: ["A whole year of work,", "a hillside and a ship", "in one *small cup*"]
  lead: Next time you drink one, think of the hands that picked it, the sun that dried it and the person who roasted it.
:::

Notes:
The slide pushed the last one aside, a slide transition of pnyx. Leave a moment of quiet before the final slide.

---

::: custom
id: thanks
layout: panel
background: image:assets/sunrise.jpg
data:
  chapter: Epilogue
  transition: dot
  kicker: Thank you
  heading: ["Enjoy", "*your cup.*"]
  size: lg
  rule: "yes"
  lead: Questions are welcome, and so is a second cup.
  button: Start again
  action: home
  footnote: From bean to cup
  sun: "yes"
:::

Notes:
The full stop flew up and became the sun, the same sun the journey began with.
