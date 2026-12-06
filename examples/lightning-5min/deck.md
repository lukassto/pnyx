---
schemaVersion: 1
title: Write the commit message first
lang: en
duration: 5
theme: mono-bw
brand:
  name: Lightning talk
  footer: Write the commit message first
---

::: title
id: write-the-commit-message-first
title: Write the commit message **first**
subtitle: A five minute habit
author: A lightning talk
timing: 20
:::

Notes:
One habit, five minutes. Try it for a week and tell me what changed.

---

::: statement
id: unclear-work
text: Unclear work produces unclear *commits*.
timing: 40
:::

Notes:
When the commit message is hard to write, the work was not clear. Better to find that out before the code than after.

---

::: compare
id: two-orders
title: Two orders of work
left:
  title: Code first
  items:
    - Write the code
    - Wonder what to call it
    - Write a vague message
  tone: bad
right:
  title: Message first
  items:
    - Write the message
    - Write the code
    - Adjust the message
  tone: good
timing: 70
:::

Notes:
Same steps, different order. The message is a tiny plan. If it does not fit in one line, the change is probably two changes.

---

::: steps
id: the-habit
title: The habit
steps:
  - title: Name the change
    text: One line, in the imperative.
  - title: Say why
    text: One sentence on the reason.
  - title: Code it
    text: Keep the diff to what you named.
timing: 70
:::

Notes:
Three small steps. The reason is the part people skip, and it is the part you will want in a year.

---

::: stat
id: one-line
value: "1"
label: line to name the change
timing: 40
:::

Notes:
If the name needs the word "and", split the change.

---

::: qr
id: the-template
title: A commit template
url: https://example.org/commit-template
caption: Copy it into your repository
timing: 30
:::

Notes:
A template makes the habit easy. Replace the address with your own.

---

::: closing
id: try-it-this-week
title: Try it this week
text: Message first, then code
timing: 30
:::

Notes:
Thank you. Find me after the talk to compare notes.
