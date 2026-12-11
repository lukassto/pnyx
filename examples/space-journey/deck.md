---
schemaVersion: 1
title: "Ascent: a flight through space exploration"
lang: en
duration: 12
theme: themes/journey/theme.pnyx
trust: custom
brief:
  thesis: Space exploration went from a beeping sphere to a crewed station in sixty years.
  audience: Anyone curious about how spaceflight got here
---

::: title
id: ascent
title: ASCENT
subtitle: Follow the climb from a beeping sphere to a crewed station, one landmark at a time.
kicker: Space exploration · 1957 to today
:::

Notes:
Welcome. Over the next few minutes we fly through sixty-odd years of space exploration, one stop per idea. Every landmark in the city stands for a moment or a place.

---

::: custom
id: sputnik
layout: stop
data:
  kicker: "1957 · Sputnik 1 · the first satellite"
  title: It started with a beeping sphere.
  blocks:
    - { text: "On 4 October 1957 the Soviet Union launched *Sputnik 1*, the first artificial satellite: a polished metal sphere 58 cm across.", step: "0" }
    - { text: "It weighed 83.6 kg and carried a radio transmitter. The beeps went on for about 21 days, until the batteries ran out.", step: "1" }
    - { text: "It fell back into the atmosphere on 4 January 1958. Three months in orbit were enough to start a race.", step: "2" }
  num: "83.6"
  unit: kg
  caption: mass of Sputnik 1 (NASA)
  numStep: "1"
:::

Notes:
Start in 1957. A 58 cm sphere, 83.6 kilograms, a transmitter that beeped for about three weeks.

---

::: custom
id: reaching-orbit
layout: stop-diagram
data:
  kicker: "Physics · how a rocket reaches orbit"
  title: Orbit is sideways speed, not height.
  blocks:
    - { text: "To stay up, a spacecraft must move sideways so fast that it keeps missing the ground. Height only gets it out of the air.", step: "0" }
    - { text: "In low Earth orbit that speed is about *7.7 km/s*, roughly 27,600 km/h.", step: "2" }
    - { text: "The same burns decide where you go. A longer one at the right moment leaves for the Moon. Apollo crews needed about three days.", step: "3" }
  captions:
    - "**0** · Every flight is a chain: pad, rocket, low orbit. Ground control watches all of it."
    - "**1** · Telemetry flows down to the ground the whole way up, and commands flow back."
    - "**2** · Option one: climb to low orbit and meet the space station."
    - "**3** · Option two: skip the station and burn for the Moon. The station link is cut, the burn takes over."
:::

Notes:
The key idea: orbit is not about height, it is about sideways speed. Walk the diagram in four steps. The last one is the same rocket with a different burn: toward the Moon instead of the station.

---

::: custom
id: the-maths
layout: stop-terminal
data:
  kicker: "Maths · two lines of Python"
  title: Check the speed yourself.
  blocks:
    - { text: "Circular orbital speed needs one number, Earth's gravitational parameter: about `398600` km³/s². At 400 km height the radius is 6,771 km, and the speed comes out at *7.67 km/s*.", step: "0" }
    - { text: "One lap takes 2π times the square root of r³ over that number: about *92 minutes*. The ISS circles Earth roughly 15.5 times a day.", step: "1" }
  termName: tty1 · mission control
  lines:
    - { step: "0", kind: c, text: '$ python3 -c "print(round((398600/(6371+400))**.5, 2))"' }
    - { step: "0", kind: o, text: "7.67" }
    - { step: "0", kind: k, text: "# km/s at 400 km altitude: sqrt(mu / r)" }
    - { step: "1", kind: c, text: '$ python3 -c "import math; print(round(2*math.pi*(6771**3/398600)**.5/60, 1))"' }
    - { step: "1", kind: o, text: "92.4" }
    - { step: "1", kind: k, text: "# minutes per lap, about what the ISS needs" }
:::

Notes:
Run the two commands live if you like: they are real. 7.67 kilometres per second at 400 kilometres height, 92.4 minutes per lap. Both are the textbook values the ISS flies at.

---

::: custom
id: timeline
layout: stop-timeline
data:
  kicker: "1957 → 2023 · timeline"
  title: Sixty-six years of firsts.
  blocks:
    - { text: "Each pillar is a first. Flying people, landing machines and living in orbit went from impossible to routine.", step: "0" }
  num: "2000"
  caption: the ISS has been crewed without a break since 2 November (NASA)
  numStep: "4"
  events:
    - { label: "1957", text: Sputnik 1 beeps }
    - { label: "1961", text: Gagarin orbits Earth }
    - { label: "1969", text: Humans land on the Moon }
    - { label: "1971", text: "First space station, Salyut 1" }
    - { label: "1977", text: Voyager probes launch }
    - { label: "1981", text: The Space Shuttle flies }
    - { label: "1990", text: Hubble opens its eye }
    - { label: "2000", text: Crews live on the ISS }
    - { label: "2012", text: Curiosity lands on Mars }
    - { label: "2015", text: A booster lands upright }
    - { label: "2021", text: A helicopter flies on Mars }
    - { label: "2023", text: Chandrayaan-3 lands near the south pole }
:::

Notes:
Fly the timeline one press per group. Pause at 1961 (first human in space, Vostok 1, 12 April), 1969 (Apollo 11, 20 July) and 2000. End on the number: people have lived on the station continuously since November 2000.

---

::: custom
id: the-moon
layout: stop
data:
  kicker: "1969 → 1972 · Apollo"
  title: Twelve people have walked on the Moon.
  blocks:
    - { text: "Six crewed landings, from July 1969 to December 1972. *Apollo 17* was the last.", step: "0" }
    - { text: "The crews brought back about 382 kg of Moon rock. The Moon is 384,400 km away on average, so light needs about 1.3 seconds to cross.", step: "1" }
  num: "12"
  caption: people on the lunar surface, 1969 to 1972 (NASA)
  numStep: "0"
  facts:
    - { value: "6", label: crewed landings, step: "1" }
    - { value: "382", unit: kg, label: of samples returned (NASA), step: "1" }
    - { value: "1.3", unit: s, label: light from the Moon to Earth, step: "1" }
:::

Notes:
Six landings: Apollo 11, 12, 14, 15, 16 and 17. Apollo 13 never landed. Twelve people walked on the surface, and Apollo 17 left in December 1972. Each pillar here is one landing site.

---

::: custom
id: voyager
layout: stop
data:
  kicker: "1977 → today · Voyager"
  title: The farthest message takes a day.
  blocks:
    - { text: "Voyager 1 and 2 launched in 1977 to fly past the outer planets. *Voyager 1* entered interstellar space in 2012, and both probes still send data.", step: "0" }
    - { text: "Radio travels at the speed of light and still needs more than 22 hours to reach Voyager 1. A command and its reply take about two days.", step: "1" }
  num: "22"
  unit: "+ h"
  caption: one-way signal time to Voyager 1 (NASA JPL)
  numStep: "1"
:::

Notes:
Voyager 1 is the most distant human-made object. In 2025 its signal needed more than 22 hours one way, so a question and its answer take about two days. It crossed into interstellar space in 2012.

---

::: custom
id: golf
layout: stop
data:
  kicker: "1971 · Apollo 14 · Fra Mauro"
  title: Someone played golf on the Moon.
  badge: True story
  blocks:
    - { text: "In February 1971 Apollo 14 commander Alan Shepard carried a golf club head to the Moon and fitted it to a sample tool.", step: "0" }
    - { text: 'He hit two balls and joked that they went "miles and miles and miles". Later analysis of the pictures suggests they went far less.', step: "1" }
  num: "14"
  caption: the Apollo mission that went golfing (NASA)
  numStep: "1"
:::

Notes:
A true story with a punch line. Shepard took a six-iron head along as a personal item. Low gravity and no air do help a golf ball, but a spacesuit does not help the swing. The photos show it went much shorter than he said.

---

::: custom
id: mars
layout: stop
data:
  kicker: "2012 → 2024 · Mars"
  title: Mars is hard, and far.
  blocks:
    - { text: "*Curiosity* landed in August 2012 and *Perseverance* in February 2021, both nuclear powered rovers the size of a car.", step: "0" }
    - { text: "In April 2021 the small helicopter Ingenuity made the first powered, controlled flight on another planet. It flew 72 times before the mission ended in January 2024.", step: "1" }
  num: "3 to 22"
  unit: min
  caption: one-way radio delay Earth to Mars, depending on the orbits (NASA)
  numStep: "1"
:::

Notes:
Mars is far enough that rovers must drive and decide on their own: a message takes between about 3 and 22 minutes one way. Ingenuity was meant to fly five times and flew 72.

---

::: custom
id: live
layout: stop-demo
data:
  kicker: "Your turn · live"
  title: See what is flying today.
  blocks:
    - { text: "Open a live page and look for the next launch or the current crew on the station. The link is editable.", step: "0" }
  num: Live
  caption: editable link, remembered in this browser
  numStep: "0"
  demoLabel: Live link · editable
  demoNote: "Opens in a new window. Switch back to this window: the deck waits on this stop."
:::

Notes:
Open the link, scroll for ten seconds, come back. No network? Skip it. Replace the link with any launch schedule or tracker page you prefer.

---

::: custom
id: low-orbit
layout: stop
data:
  kicker: "Today · low Earth orbit"
  title: Low orbit is a busy neighbourhood.
  side: right
  blocks:
    - { text: "The International Space Station circles Earth about every 92 minutes at roughly 400 km. Its crews see about *16 sunrises* a day.", step: "0" }
    - { text: "Boosters now land upright and private capsules carry crews. The next goals are a lasting presence at the Moon and, later, crews on Mars.", step: "1" }
  num: "16"
  caption: sunrises per day on the ISS (NASA)
  numStep: "0"
:::

Notes:
Bring it home: the station is the longest-running outpost, and its orbit is exactly the maths from the terminal stop. The goals at the end are goals, not promises.

---

::: custom
id: landing
layout: stop-outro
data:
  kicker: Landing
  title: Every launch stands on the last one.
  blocks:
    - { text: "Sputnik led to Gagarin, Gagarin to Apollo, Apollo to the station. Each step stood on the one before.", step: "0" }
    - { text: "The next chapter is still open.", step: "0" }
  closingTitle: Thank you.
  closingSub: Questions?
:::

Notes:
Close. Then press next once more: the lights go out until one small packet remains. Thank you, questions.
