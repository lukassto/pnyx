---
schemaVersion: 1
title: "{{title}}"
lang: en
duration: 20
theme: themes/decision/theme.pnyx
trust: custom
---

::: custom
id: title
layout: dd-title
data:
  left: "Decision brief · **Audience or team**"
  right: "Month Year"
  kicker: "Topic · a decision in numbers"
  word1: "FIRST"
  word2: "SECOND"
  connector: "or"
  sub: "State the question in one or two sentences. Say that every assumption is on the table."
  chips:
    - { value: "{in.units|int}", label: "units", key: "units" }
    - { value: "{in.years|int}", label: "years", key: "years" }
    - { value: "3", label: "options", key: "opts" }
  caption: "FIRST ⇄ SECOND"
:::

Notes:
Open with the question, not the answer. Say that every number is an illustrative assumption that can be changed live.

---

::: custom
id: the-decision
layout: dd-hero
data:
  section: "The decision"
  tag: "Context"
  heading: "State the size of the decision as a claim."
  label: "Status quo, {yearsLabel} cost"
  value: "{A.tco|money}"
  text: "One short paragraph that explains why this number matters. Use **bold** for the part to remember."
  cards:
    - { label: "Units", value: "{in.units|int}", text: "Assumed size. Change it on the model slide.", key: "units" }
    - { label: "Horizon", value: "{in.years|int}", suffix: " yrs", text: "Why this horizon.", key: "years" }
    - { label: "Options", value: "3", text: "Name the three options.", key: "opts" }
  source: "Model values are illustrative assumptions for discussion, not facts or quotes."
transition: morph
applies: this
:::

Notes:
Frame the size of the decision.

---

::: custom
id: the-options
layout: dd-options
data:
  section: "The options"
  tag: "Definitions"
  heading: "Three ways to solve the same problem."
:::

Notes:
Define the three options. Make clear what is the same in all of them.

---

::: custom
id: price-reference
layout: dd-bars
data:
  section: "Reference"
  tag: "Public numbers"
  heading: "A reference price as a claim: it lists at *{in.feeA|money0} a month*."
  label: "What the number is · list price"
  sublabel: "per unit per month"
  value: "{in.feeA|money0}"
  text: "With **{in.units|int} units** that is **{feesA|money|c-2}** a year."
  source: "**Sources:** name the price pages or reports behind these numbers."
:::

Notes:
Say which numbers are public and which are assumptions.

---

::: custom
id: second-reference
layout: dd-cards
data:
  section: "Reference"
  tag: "Cost basis"
  heading: "Three reference numbers and a timeline."
  cards:
    - { label: "Assumed cost of one FTE-year", value: "{in.fteCost|money0}", text: "What it includes.", accent: "1", flag: "yes" }
    - { label: "One-time cost", value: "{in.setupB|money}", text: "What it pays for." }
    - { label: "Staff", value: "{in.staffB|plain}", text: "FTE needed to run option B." }
  span: "yes"
  source: "**Source:** where these numbers come from."
:::

Notes:
Explain the reference numbers.

---

::: custom
id: where-the-money-goes
layout: dd-breakdown
data:
  section: "Where the money goes"
  tag: "Option A, per year"
  heading: "The visible line is only {feeShare|pct|hl} of the yearly cost."
  label: "Option A, cost per year"
  value: "{runA|money}"
  source: "**Note:** volumes are assumptions."
:::

Notes:
Explain the hidden lines.

---

::: custom
id: the-model
layout: dd-model
data:
  section: "The model"
  tag: "Live · editable"
  heading: "Every number in this model is an assumption you can change."
  badge: "illustrative, not facts"
  kpis:
    - { label: "Option B saves", label2: "{yearsLabel} total", value: "{save|money|c-2}", kind: "hero " }
    - { label: "A, TCO", value: "{A.tco|money|c-1}" }
    - { label: "B, TCO", value: "{B.tco|money|c-2}" }
    - { label: "C, TCO", value: "{C.tco|money|c-3}" }
    - { label: "Payback (B)", value: "{payback|months}" }
    - { label: "Per unit / mo", label2: "A · B", value: "{A.perUnit|money0|c-1} · {B.perUnit|money0|c-2}", kind: "small" }
    - { label: "Cost only", label2: "(0 min saved)", value: "{costOnly|moneys}", kind: "small" }
transition: rise
applies: this
:::

Notes:
Invite the room to change anything. Point at the cost-only line.

---

::: custom
id: cost-waterfall
layout: dd-chart
data:
  section: "Total cost of ownership"
  tag: "{yearsLabel} · A → B"
  kind: "waterfall"
  heading: "Say what option B trades for what."
  source: "Bars: `■` cost added · *■* cost removed. All values illustrative."
:::

Notes:
Read left to right.

---

::: custom
id: break-even
layout: dd-breakeven
data:
  section: "Break-even"
  tag: "Cumulative cost"
  cross: "With these assumptions, option B pays back in *month {paybackMonth}*."
  none: "With these assumptions, option B `does not pay back` within {years} years."
  label: "Payback"
  text: "After the crossing, every month saves **{monthlySave|money|c-2}**. Press once more to reveal the shaded saving."
transition: wipe
applies: this
:::

Notes:
Both lines are cumulative cost. Where they cross is the payback month.

---

::: custom
id: what-if
layout: dd-whatif
data:
  section: "What if"
  tag: "Toggle A · B · C (keys 1 2 3)"
  heading: "Per unit per month, the options may be closer than they look."
  l1: "Per unit per month"
  l2: "{yearsLabel} TCO"
  l3: "Run-rate per year"
  l4: "Cash out in month 1"
  stackLabel: "Gross cost composition over the horizon"
  cmpSuffix: "per unit / month"
transition: iris
applies: this
:::

Notes:
Use the toggle or keys 1, 2, 3.

---

::: custom
id: sensitivity
layout: dd-chart
data:
  section: "Sensitivity"
  tag: "Tornado · one assumption at a time"
  kind: "tornado"
  heading: "{top|text|hl} moves the answer more than anything else."
  source: "Each bar swings one assumption across a plausible range while holding the others at their current value."
:::

Notes:
The biggest bar is the number to measure first.

---

::: custom
id: what-would-have-to-be-true
layout: dd-chart
data:
  section: "What would have to be true"
  tag: "Break-even thresholds"
  kind: "thresholds"
  heading: "The answer flips if any one of these crosses its line."
  steps: "1"
  source: "Each threshold solves the model for break-even by changing only that one assumption."
:::

Notes:
Turn opinions into testable statements.

---

::: custom
id: scale
layout: dd-chart
data:
  section: "Scale and price"
  tag: "Small multiples · cumulative saving"
  kind: "multiples"
  heading: "How the result changes with size and price."
  source: "Each cell: cumulative saving over the horizon. *Green* ends in profit, `pink` in loss."
:::

Notes:
Read across and down.

---

::: custom
id: risks-and-trade-offs
layout: dd-ledger
data:
  section: "Risks and trade-offs"
  tag: "Not in the numbers"
  heading: "Every option gives something up."
  items:
    - { icon: "dd-clock", color: "1", title: "Risk one", tag: "A", tagc: "1", text: "One or two sentences." }
    - { icon: "dd-puzzle", color: "2", title: "Risk two", tag: "B", tagc: "2", text: "One or two sentences." }
    - { icon: "dd-lock", color: "w", title: "Risk three", tag: "RISK", tagc: "n", text: "One or two sentences." }
    - { icon: "dd-people", color: "w", title: "Risk four", tag: "CHECK", tagc: "n", text: "One or two sentences." }
    - { icon: "dd-shield", color: "2", title: "Gain one", tag: "B", tagc: "2", text: "One or two sentences." }
    - { icon: "dd-bolt", color: "1", title: "Gain two", tag: "A", tagc: "1", text: "One or two sentences." }
    - { icon: "dd-coin", color: "w", title: "Risk five", tag: "A", tagc: "1", text: "One or two sentences." }
    - { icon: "dd-rings", color: "3", title: "The mix as hedge", tag: "C", tagc: "3", text: "One or two sentences." }
:::

Notes:
Be fair to every option.

---

::: custom
id: unpriced-factor
layout: dd-spotlight
data:
  section: "Left out of the model"
  tag: "Unpriced"
  heading: "Name the biggest thing the model deliberately leaves out."
  label: "What the number is"
  value: "{slipCost|money}"
  text: "Explain what the number means and what it does not claim."
  cards:
    - { label: "Mitigations", tone: "2", text: "What reduces the risk." }
    - { label: "What stays open", tone: "1", text: "What does not go away." }
  source: "**Source:** where the number comes from."
:::

Notes:
Explain why this is context and not a saving.

---

::: custom
id: recommendation
layout: dd-matrix
data:
  section: "Recommendation"
  tag: "Decision matrix"
  heading: "Recommendation: **option C**. One sentence on why."
  text: "Say why the leader leads, in **two or three words** worth remembering."
  footnote: "Scores 1 to 5 are a judgement for discussion. The trial replaces them with measurements."
:::

Notes:
Explain the weights, then the scores.

---

::: custom
id: trial-plan
layout: dd-plan
data:
  section: "Trial plan"
  tag: "Scope · metrics · duration"
  heading: "Prove it with {in.trialUnits|int} units in {in.trialWeeks|int} weeks before committing."
  weeks: "8"
  phases:
    - { from: "1", to: "2", color: "3", label: "Set up", detail: "W1 to W2\nwhat happens" }
    - { from: "3", to: "6", color: "2", label: "Run", detail: "W3 to W6 · what happens" }
    - { from: "7", to: "8", color: "w", label: "Evaluate", detail: "W7 to W8\ngo / no-go gate" }
  metrics:
    - { label: "Benefit", value: "≥ {leverPilot|int} min / day", text: "Break-even is {leverBE|dec1} minutes: measured, not guessed." }
    - { label: "Metric two", value: "target", text: "How it is measured." }
    - { label: "Metric three", value: "target", text: "How it is measured." }
    - { label: "Cost", value: "±15% of forecast", text: "Spend against the model." }
    - { label: "Metric five", value: "target", text: "How it is measured." }
    - { label: "Metric six", value: "target", text: "How it is measured." }
:::

Notes:
Scope, duration and exit rule.

---

::: custom
id: the-ask
layout: dd-ask
data:
  section: "Decision"
  tag: "Today"
  heading: "The ask: approve the trial and a go / no-go date."
  label: "Trial budget"
  value: "{trialCost|money}"
  items:
    - { lead: "Approve", text: "the scope in one line." }
    - { lead: "Staff", text: "who is needed." }
    - { lead: "Defer", text: "what waits for the result." }
  button: "Approve ✓"
  stamp: "GO"
transition: iris
applies: this
:::

Notes:
State the ask plainly.

---

::: custom
id: sources-and-method
layout: dd-sources
data:
  section: "Sources and method"
  tag: "Accessed Month Year"
  heading: "Sources and method."
  items:
    - { text: "Source one: what it supports.", ref: "address or document name" }
    - { text: "Source two: what it supports.", ref: "address or document name" }
    - { text: "Source three: what it supports.", ref: "address or document name" }
  mlabel: "Method."
  mtext: "Annual cost = fees + staff + support − benefit; TCO = annual × years + one-time cost. All model inputs are illustrative assumptions."
  mref: "The model runs locally in this file."
:::

Notes:
Say which numbers are public and which are assumptions.
