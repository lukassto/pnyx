// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Template } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';

export interface BuiltinTemplate {
  readonly template: Template;
  readonly deck: string;
}

const VARIABLES: Template['variables'] = [
  { key: 'title', label: 'Deck title', type: 'text', default: 'My talk' },
];

const EMPTY = `---
title: "{{title}}"
lang: en
---

::: title
id: opening
title: "{{title}}"
:::
`;

const BLANK = `---
title: "{{title}}"
lang: en
duration: 5
---

::: title
id: opening
title: "{{title}}"
:::

Notes:
Say who you are and what this talk gives the audience.

---

::: closing
id: thank-you
title: Thank you
text: Questions are welcome
:::

Notes:
Leave this slide up during questions.
`;

const TALK = `---
title: "{{title}}"
lang: en
duration: 10
---

::: title
id: opening
title: "{{title}}"
:::

Notes:
Say who you are and what this talk gives the audience.

---

::: agenda
id: agenda
title: What we cover
items:
  - The problem
  - The idea
  - How it works
  - What to do next
:::

Notes:
Four parts, one sentence each.

---

::: statement
id: the-point
text: One idea per slide keeps the room with you.
:::

Notes:
Pause after this slide.

---

::: cards
id: three-ideas
title: Three ideas
cards:
  - title: First
    text: Name the problem in one line.
  - title: Second
    text: Show what changes in one line.
  - title: Third
    text: End with what to do next.
:::

Notes:
One idea per card, then move on.

---

::: closing
id: thank-you
title: Thank you
text: Questions are welcome
:::

Notes:
Leave this slide up during questions.
`;

export const BUILTIN_TEMPLATES: Readonly<Record<string, BuiltinTemplate>> = {
  empty: {
    template: {
      name: 'empty',
      title: 'Empty',
      description: 'One title slide and nothing else. Add the other slides yourself.',
      deck: APP_DEFAULTS.files.deck,
      variables: VARIABLES,
    },
    deck: EMPTY,
  },
  blank: {
    template: {
      name: 'blank',
      title: 'Blank',
      description: 'A title slide and a closing slide.',
      deck: APP_DEFAULTS.files.deck,
      variables: VARIABLES,
    },
    deck: BLANK,
  },
  talk: {
    template: {
      name: 'talk',
      title: 'Short talk',
      description: 'Title, agenda, one statement, three cards and a closing slide.',
      deck: APP_DEFAULTS.files.deck,
      variables: VARIABLES,
    },
    deck: TALK,
  },
};

export const DEFAULT_TEMPLATE = 'blank';
