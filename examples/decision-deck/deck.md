---
schemaVersion: 1
title: "Build or buy"
lang: en
duration: 20
theme: themes/decision/theme.pnyx
trust: custom
---

::: custom
id: build-or-buy
layout: dd-title
data:
  left: "Decision brief · **Internal tools**"
  right: "Illustrative sample"
  kicker: "Internal tooling · a decision in numbers"
  word1: "BUY"
  word2: "BUILD"
  connector: "or"
  sub: "Should we build our next internal tool or buy one? A small, honest cost model with every assumption on the table."
  chips:
    - { value: "{in.users|int}", label: "users", key: "users" }
    - { value: "{in.years|int}", label: "years", key: "years" }
    - { value: "3", label: "options", key: "opts" }
  caption: "BUY ⇄ BUILD"
:::

Notes:
Open with the question, not the answer. This deck compares three ways to get an internal tool and ends with one concrete ask: an eight-week proof of concept. Every number you will see is an illustrative assumption that can be changed live, so challenge anything.

---

::: custom
id: the-decision
layout: dd-hero
data:
  section: "The decision"
  tag: "Context"
  heading: "This is a six-figure decision, not a tooling preference."
  label: "Status quo, {yearsLabel} cost of buying"
  value: "{A.tco|money}"
  text: "Licences, admin time, support and onboarding for everyone who uses the tool. Switching approach moves this number up or down by **hundreds of thousands**, and it changes how every user works each day."
  cards:
    - { label: "Users", value: "{in.users|int}", text: "Assumed team size. Change it on the model slide.", key: "users" }
    - { label: "Horizon", value: "{in.years|int}", suffix: " yrs", text: "A typical life for an internal tool before a rewrite.", key: "years" }
    - { label: "Options", value: "3", text: "Buy a product, build in-house, or buy and extend.", key: "opts" }
  source: "Model values are illustrative assumptions for discussion, not facts or quotes. All of them are editable on the model slide."
transition: morph
applies: this
:::

Notes:
Frame the size: on the default assumptions the status quo costs close to a million dollars over three years. The point is not the exact figure, it is that the choice moves a large number and touches every user every day.

---

::: custom
id: three-options
layout: dd-options
data:
  section: "The options"
  tag: "Definitions"
  heading: "Three ways to get the tool your team needs."
:::

Notes:
Define the three options. Buying is fast but the fee never ends. Building fits exactly but needs a team for months before the first user. The mixed option is not a compromise slogan, it reflects that most of a tool is commodity and only a small part is where we differ.

---

::: custom
id: licence-price-reference
layout: dd-bars
data:
  section: "Price reference"
  tag: "Illustrative tiers"
  heading: "A seat licence is a metered utility: a business tier lists at *{in.licence|money0} a month* per user."
  label: "Business tier · per user · list price"
  sublabel: "per user per month"
  value: "{in.licence|money0}"
  text: "With **{in.users|int} users** that is **{buyLicences|money|c-2}** a year in licences alone, before admin, integration and support."
  source: "**Note:** the tiers are made up for this sample and do not describe any vendor. Replace them with the price pages of the products you compare."
:::

Notes:
These tiers are illustrative reference points. Real quotes depend on volume and negotiation. A self-hosted open-source product is cheaper per seat but then we operate it ourselves.

---

::: custom
id: engineering-reference
layout: dd-cards
data:
  section: "Effort reference"
  tag: "Team cost"
  heading: "An engineer-year costs about *{in.fteCost|money0}*, and a build needs several of them."
  cards:
    - { label: "Loaded cost of one engineer-year", value: "{in.fteCost|money0}", text: "Salary, benefits, tools and overhead.", accent: "1", flag: "yes" }
    - { label: "Build effort", value: "{d.buildYrs|dec1}", text: "years of calendar time before the first release." }
    - { label: "Build team", value: "{in.buildFte|plain}", text: "engineers working full time until launch." }
  span: "yes"
  source: "**Source:** assumptions only. Replace with your own finance numbers."
:::

Notes:
The build has a long runway before any user benefits. The mixed option shortens it, because only the extensions are built.

---

::: custom
id: hidden-costs
layout: dd-breakdown
data:
  section: "Where the money goes"
  tag: "Buying, per year"
  heading: "The licence is {licShare|pct|hl} of what buying costs each year."
  label: "Buying, cost per year"
  value: "{buyRun|money}"
  source: "**Note:** ticket and training volumes are assumptions. Time saved is shown separately on the next slides."
:::

Notes:
The licence is the visible part. Admin effort, tickets and training are real but rarely appear next to the price quote.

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
    - { label: "Build saves", label2: "{yearsLabel} total", value: "{save|money|c-2}", kind: "hero " }
    - { label: "Buy, TCO", value: "{A.tco|money|c-1}" }
    - { label: "Build, TCO", value: "{B.tco|money|c-2}" }
    - { label: "Mix, TCO", value: "{C.tco|money|c-3}" }
    - { label: "Payback (build)", value: "{payback|months}" }
    - { label: "Per user / mo", label2: "Buy · Build", value: "{A.perUnit|money0|c-1} · {B.perUnit|money0|c-2}", kind: "small" }
    - { label: "Cost only", label2: "(0 min saved)", value: "{costOnly|moneys}", kind: "small" }
transition: rise
applies: this
:::

Notes:
Invite the room to change anything. The hero number is the three-year saving of building versus buying. Point at the cost-only line: without any time effect, building is slightly more expensive. That tells us where the real question is.

---

::: custom
id: cost-waterfall
layout: dd-chart
data:
  section: "Total cost of ownership"
  tag: "{yearsLabel} · buy → build"
  kind: "waterfall"
  heading: "Building trades licence fees for a team and a large up-front effort."
  source: "Bars: `■` cost added by building · *■* cost removed. \"Time saved\" values minutes at the loaded rate. All values illustrative."
:::

Notes:
Read left to right. Licences and training go down. People, hosting and the up-front build effort go up. The last bar, time saved, decides the sign of the result. Without it, the two options are nearly even.

---

::: custom
id: break-even
layout: dd-breakeven
data:
  section: "Break-even"
  tag: "Cumulative cost"
  cross: "With these assumptions, building pays back its up-front effort in *month {paybackMonth}*."
  none: "With these assumptions, building `does not pay back` within {years} years."
  label: "Payback"
  text: "After the crossing, every month saves **{monthlySave|money|c-2}**. The shaded area is the cumulative saving by the end of the horizon."
transition: wipe
applies: this
:::

Notes:
Both lines are cumulative cost. Building starts higher because of the up-front effort and then grows more slowly. Where they cross is the payback month. Press once more to reveal the saved area.

---

::: custom
id: what-if
layout: dd-whatif
data:
  section: "What if"
  tag: "Toggle A · B · C (keys 1 2 3)"
  heading: "Per user per month, the options are closer than the headlines suggest."
  l1: "Per user per month"
  l2: "{yearsLabel} TCO"
  l3: "Run-rate per year"
  l4: "Cash out in month 1"
  stackLabel: "Gross cost composition over the horizon"
  cmpSuffix: "per user / month"
transition: iris
applies: this
:::

Notes:
Use the toggle or keys 1, 2, 3. Every number animates to the selected option. The hatched bar under the stack is the value of time saved, which is subtracted from the gross cost.

---

::: custom
id: sensitivity
layout: dd-chart
data:
  section: "Sensitivity"
  tag: "Tornado · one assumption at a time"
  kind: "tornado"
  heading: "{top|text|hl} moves the answer more than any price on the bill."
  source: "Each bar swings one assumption across a plausible range (illustrative) while holding the others at their current value. X axis: saving of building over the horizon; the centre line is today's setting."
:::

Notes:
This is the most important analytical slide. Licence price and team cost matter, but the effect on user time dominates. Since that is also the least certain number, it is exactly what a proof of concept should measure.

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
  source: "Each threshold solves the model for break-even (build TCO = buy TCO) by changing only that one assumption. Thresholds update live with the model."
:::

Notes:
Turn the debate from opinions into testable statements. For example: building breaks even if each user saves a little more than a minute a day. Everyone can judge whether that is plausible, and the proof of concept can measure it.

---

::: custom
id: scale
layout: dd-chart
data:
  section: "Scale and price"
  tag: "Small multiples · cumulative saving"
  kind: "multiples"
  heading: "Scale matters: a fixed build team makes building expensive for small groups."
  source: "Each cell: cumulative saving of building over the horizon for one team size and one licence price, all other assumptions as on the model slide. *Green* ends in profit, `pink` in loss."
:::

Notes:
Read across: bigger teams spread the fixed build cost over more users. Read down: a higher licence price favours building. Below roughly fifty users, buying is hard to beat.

---

::: custom
id: risks-and-trade-offs
layout: dd-ledger
data:
  section: "Risks and trade-offs"
  tag: "Not in the numbers"
  heading: "Every option gives something up. Here is the honest ledger."
  items:
    - { icon: "dd-clock", color: "1", title: "Time to first value", tag: "BUY", tagc: "1", text: "A bought tool is live in weeks. A build delivers nothing for months and may miss the moment it was needed." }
    - { icon: "dd-puzzle", color: "2", title: "Fit to our workflow", tag: "BUILD", tagc: "2", text: "Built exactly for how we work, with no features we pay for and never use." }
    - { icon: "dd-lock", color: "w", title: "Vendor lock-in", tag: "RISK", tagc: "n", text: "Data and habits stay in one product. Insist on export formats and an exit clause." }
    - { icon: "dd-people", color: "w", title: "Key-person risk", tag: "RISK", tagc: "n", text: "A small build team knows everything. If two of them leave, the tool stalls." }
    - { icon: "dd-shield", color: "2", title: "Control of data", tag: "BUILD", tagc: "2", text: "Data stays inside our boundary and our access rules, and we choose what to log." }
    - { icon: "dd-bolt", color: "1", title: "Roadmap not ours", tag: "BUY", tagc: "1", text: "Someone else decides which features come next and when old ones disappear." }
    - { icon: "dd-coin", color: "w", title: "Cost predictability", tag: "BUY", tagc: "1", text: "A fee per seat is easy to budget. A build can overrun, and upkeep never stops." }
    - { icon: "dd-rings", color: "3", title: "Mix as hedge", tag: "MIX", tagc: "3", text: "Buys the commodity, builds the edge, and keeps an exit path if either half disappoints." }
:::

Notes:
Be fair: buying wins on speed and predictable cost. Building wins on fit and control. Lock-in and key-person risk are risks we can manage, not reasons to stop.

---

::: custom
id: delivery-risk
layout: dd-spotlight
data:
  section: "Delivery risk"
  tag: "Unpriced downside"
  heading: "Delivery risk is the largest line we deliberately left out of the model."
  label: "Cost of a six-month slip in the build, from the model"
  value: "{slipCost|money}"
  text: "We do not predict a slip; we price one. It is half a year of the build team plus half a year of the time-saving benefit that does not arrive."
  cards:
    - { label: "Mitigations", tone: "2", text: "Fixed scope for the first release · a named product owner · monthly demo to real users · a stop rule agreed in advance." }
    - { label: "What stays open", tone: "1", text: "Estimates for new software are unreliable at the start · people leave mid-build · the market may ship the missing feature first." }
  source: "**Source:** derived from the model values on the model slide. A thought experiment, not a forecast."
:::

Notes:
We left delivery risk out of the totals on purpose because any probability would be speculative. The figure is context, not a saving. The honest story: building concentrates risk in the schedule.

---

::: custom
id: recommendation
layout: dd-matrix
data:
  section: "Recommendation"
  tag: "Decision matrix"
  heading: "Recommendation: **buy and extend**. Buy the commodity, build only the edge."
  text: "The mix leads on weighted criteria because it keeps **delivery risk** low while still building the **few things that fit us**."
  footnote: "Scores 1 to 5 are a judgement for discussion. The proof of concept replaces them with measurements."
:::

Notes:
The matrix weights cost at a quarter, then time to value and fit. Pure build is cheapest on paper but fails on speed and risk. The mix has no criterion below 3.

---

::: custom
id: proof-of-concept
layout: dd-plan
data:
  section: "Proof of concept"
  tag: "Scope · metrics · duration"
  heading: "Prove it with {in.pocUsers|int} users in {in.pocWeeks|int} weeks before we commit."
  weeks: "8"
  phases:
    - { from: "1", to: "2", color: "3", label: "Set up", detail: "W1 to W2\nintegration, access" }
    - { from: "3", to: "6", color: "2", label: "Run: one team, daily work", detail: "W3 to W6 · old tool stays available" }
    - { from: "7", to: "8", color: "w", label: "Evaluate", detail: "W7 to W8\ngo / no-go gate" }
  metrics:
    - { label: "Time saved", value: "≥ {leverPilot|int} min / day", text: "Net time saved per user (break-even {leverBE|dec1}): task timings, survey and telemetry." }
    - { label: "Onboarding", value: "< 1 day", text: "From access to first completed task, for every new user in the proof." }
    - { label: "Experience", value: "score ≥ 4 / 5", text: "Weekly satisfaction pulse, not worse than today." }
    - { label: "Cost", value: "±15% of forecast", text: "Spend per user per month against the model." }
    - { label: "Support", value: "−30% tickets", text: "Tickets per user versus the same team last quarter." }
    - { label: "Security", value: "0 findings", text: "Security and data review passed for the chosen product." }
:::

Notes:
Scope: one team of about twenty-five users who keep their current tool as a fallback. Duration: eight weeks. Exit: we scale only if the time-saved threshold from the "what would have to be true" slide is met.

---

::: custom
id: the-ask
layout: dd-ask
data:
  section: "Decision"
  tag: "Today"
  heading: "The ask: approve an eight-week proof of concept."
  label: "Proof of concept budget"
  value: "{pocCost|money}"
  items:
    - { lead: "Approve", text: "{in.pocUsers|int} users on the mixed option for {in.pocWeeks|int} weeks, old tool kept." }
    - { lead: "Staff", text: "a part-time product owner and a small extension team." }
    - { lead: "Defer", text: "the long-term build decision until the proof of concept reports." }
  button: "Approve proof ✓"
  stamp: "POC GO"
transition: iris
applies: this
:::

Notes:
State the ask plainly: approve the budget, staff the owner, and hold the long-term decision until the result. Click the button or advance once to show the decision animation.

---

::: custom
id: sources-and-method
layout: dd-sources
data:
  section: "Sources and method"
  tag: "Illustrative sample"
  heading: "Sources and method."
  items:
    - { text: "Licence tiers on the price slide: invented for this sample, modelled on the usual shape of per-seat price pages. No vendor data.", ref: "replace with the price pages of the products you compare" }
    - { text: "Engineer cost: a round assumption for a loaded engineer-year. Replace with the figure from finance.", ref: "internal finance, current planning rate" }
    - { text: "Build effort and run team: an estimate for a mid-sized internal tool. Replace with an estimate from the team that would build it.", ref: "engineering estimate" }
    - { text: "Minutes saved per user per day: the least certain input. Measured, not guessed, in the proof of concept.", ref: "proof of concept telemetry and survey" }
    - { text: "Ticket and training volumes: assumptions drawn from a typical support desk. Replace with your own ticket export.", ref: "service desk export" }
  mlabel: "Method."
  mtext: "Annual cost per option = people + licences + hosting + support + training − value of time saved; TCO = annual × years + up-front effort. All model inputs are illustrative assumptions."
  mref: "The model runs locally in this file; edit it on the model slide."
:::

Notes:
Point out which numbers are placeholders and which would come from finance. Vendor productivity claims are deliberately not used as inputs; the default of five minutes a day is a hypothesis to test.
