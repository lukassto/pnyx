---
schemaVersion: 1
title: How to review a pull request well
lang: en
duration: 30
theme: clean-light
brand:
  name: Review notes
  footer: How to review a pull request well
---

::: title
id: how-to-review-a-pull-request-well
title: How to review a pull request **well**
subtitle: A calm order of work and comments the author can act on
kicker: Engineering practice
author: A talk skeleton
timing: 60
:::

Notes:
Welcome. This is a thirty minute skeleton. Replace the examples with your own team's habits. The aim today: leave with an order of work for a review and a way to word comments.

---

::: agenda
id: what-we-cover
title: What we cover
items:
  - Why we review
  - How to read a change
  - How to write a comment
  - How to work together
timing: 60
:::

Notes:
Four parts. Reading and commenting take most of the time. Say that questions are welcome at any point.

---

::: section
id: why-we-review
title: Why we review
kicker: Part one
timing: 30
:::

Notes:
Start with the purpose. Without it, reviews turn into style debates.

---

::: statement
id: risk-not-typos
text: A review is a conversation about *risk*, not a hunt for typos.
timing: 60
:::

Notes:
Tools catch formatting and many typos. A person is needed for the questions a tool cannot answer. Will this break something? Can the next person understand it? Is this the right place for the change?

---

::: cards
id: three-goals
title: Three goals of a review
cards:
  - title: Correctness
    text: Does the change do what the description says, including the edge cases?
    icon: shield-check
    tone: accent
  - title: Clarity
    text: Could a new teammate read this in six months and follow it?
    icon: eye
  - title: Shared ownership
    text: More than one person understands the code and can change it later.
    icon: users
    tone: good
timing: 150
:::

Notes:
Take one goal at a time and give a short story for each. Correctness is the one people expect. Clarity and shared ownership are the long-term payoff, so spend a moment on them.

---

::: stat
id: one-idea
value: "1"
label: idea per pull request
kicker: A size rule
timing: 90
:::

Notes:
Review quality drops as a change grows. One idea per pull request keeps the diff small and the discussion focused. If you find a second idea while working, put it in its own change.

---

::: section
id: how-to-read-a-change
title: How to read a change
kicker: Part two
timing: 30
:::

Notes:
Now the practical part: in which order to look at things.

---

::: steps
id: review-order
title: A review order that works
steps:
  - title: Read the description
    text: What is the goal and what is out of scope?
  - title: Look at the tests
    text: Do they show the behaviour that should change?
  - title: Read the diff
    text: Start with the core change, then the edges.
  - title: Run it
    text: Try the one path you worry about most.
timing: 180
:::

Notes:
Reading the description first gives you the author's intent, so you judge the change against what it set out to do. Tests come second because they are the shortest statement of behaviour. Only then read the diff. Running the change is optional for small edits and worth it for risky ones.

---

::: compare
id: helpful-or-not
title: Comments that help and comments that do not
left:
  title: Less helpful
  items:
    - This is wrong.
    - Why did you do it like this?
    - Fix all of this.
  tone: bad
right:
  title: More helpful
  items:
    - The loop skips the last item. Try two items.
    - Would a map be clearer here? What do you think?
    - Could you split this into two functions?
  tone: good
timing: 180
:::

Notes:
Read one pair aloud. The left side is judgement without a reason. The right side names the problem, gives a way to check it, or asks a real question. Tone matters more than length.

---

::: code
id: comment-with-a-suggestion
title: A comment with a suggestion
language: markdown
code: |
  suggestion: use i < n
  why: n - 1 skips the last
  happy to pair on a test
caption: Say what, why and a way forward
highlight:
  - 1
timing: 180
:::

Notes:
A good comment has three parts: what you see, why it matters and a way forward. The label at the start tells the author how much weight it carries. The offer to pair turns a verdict into teamwork.

---

::: section
id: how-to-work-together
title: How to work together
kicker: Part three
timing: 30
:::

Notes:
The last part is about people and time.

---

::: table
id: comment-labels
title: Labels that set expectations
columns:
  - Label
  - Meaning
  - Blocks merge
rows:
  - - blocker
    - Must change before merge
    - Yes
  - - suggestion
    - Better, but your call
    - No
  - - question
    - I want to understand
    - Sometimes
  - - nit
    - Small taste point
    - No
timing: 180
:::

Notes:
A label removes guesswork. The author knows at once what must change and what is optional. Agree on the labels as a team, and keep the list short so everyone remembers it.

---

::: timeline
id: a-review-day
title: The life of one review
events:
  - label: Hour 0
    title: Open
    text: The author writes a clear description.
  - label: Hour 4
    title: First look
    text: A reviewer replies, even if only to say when.
  - label: Day 1
    title: Discussion
    text: Questions are answered, changes are pushed.
  - label: Day 1
    title: Approve
    text: The reviewer checks the changes made.
  - label: Day 2
    title: Merge
    text: The author merges and tells the team.
timing: 120
:::

Notes:
The times are examples. What matters is that nobody waits without knowing why. A first reply, even a short one, tells the author the change has not been forgotten.

---

::: quote
id: working-agreement
text: We review the change, not the person, and we assume good intent.
author: A team working agreement
timing: 90
:::

Notes:
Many teams write this down. Reading it aloud sets the tone for the whole review culture. Ask the audience which line they would add to their own agreement.

---

::: cards
id: author-checklist
title: Before you ask for a review
cards:
  - title: Read it yourself
    text: Look at your own diff first. You will find the easy points.
    icon: eye
  - title: Explain the why
    text: The description says why, not only what.
    icon: file-text
  - title: Keep it small
    text: Split unrelated changes into their own pull requests.
    icon: layers
timing: 150
:::

Notes:
Review is a two-sided job. A good author makes the reviewer's work easier. These three habits cost five minutes and save much more later.

---

::: statement
id: small-changes
text: Small changes get *better* reviews.
timing: 60
:::

Notes:
Repeat the main point. Small changes are read with care, large ones are skimmed.

---

::: qr
id: take-the-checklist
title: Take the checklist
url: https://example.org/review-checklist
caption: A one page version of this talk
timing: 60
:::

Notes:
Leave this up for a moment while people take a photo. Replace the address with your own page.

---

::: closing
id: thank-you
title: Thank you
text: Questions and stories welcome
timing: 90
:::

Notes:
Open the floor. A good first question to ask the room: what was the best review comment you ever received?
