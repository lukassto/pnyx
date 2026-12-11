---
schemaVersion: 1
title: How a change reaches production
lang: en
duration: 10
theme: cyan-mint
brand:
  slideNumber: true
  progress: bar
---

::: title
id: opening
kicker: Engineering basics
title: How a change reaches **production**
subtitle: From a commit to a running service, with the checks in between
timing: 40
:::

Notes:
Ten minutes on the path every change takes. One diagram, one config file, three commands.

---

::: diagram
id: pipeline
title: Every change passes the same three gates
source: |
  flowchart LR
    dev[Commit] --> ci
    subgraph build[Build]
      direction TB
      ci[Checks] --> img[(Image)]
      lint[Lint] --> ci
      tests[Tests] --> ci
    end
    subgraph stage[Staging]
      direction TB
      s1[Deploy] --> smoke[Smoke test]
    end
    subgraph prod[Production]
      direction TB
      p1[Canary] --> p2[Full rollout]
    end
    img --> s1
    smoke --> p1
caption: Nothing reaches production without passing staging first.
timing: 90
:::

Notes:
Read it from left to right. The build bundles lint and tests into one gate.
The image is built once and promoted, never rebuilt.

---

::: code
id: pipeline-config
title: The pipeline is a file in the repository
language: yaml
filename: pipeline.yaml
code: |
  name: release
  on:
    push:
      branches: [main]
  jobs:
    build:
      steps:
        - run: npm ci
        - run: npm test
        - run: docker build -t app:${SHA} .
    deploy:
      needs: build
      environment: staging
      steps:
        - run: ./deploy.sh staging app:${SHA}
callouts:
  - lines: "2-4"
    title: trigger
    text: Every push to main starts a run.
  - lines: 8-9
    title: checks
    text: A failing test stops the run here.
  - lines: "10"
    title: one image
    text: Built once and tagged with the commit.
  - lines: "12"
    title: needs
    text: Deploy waits for a green build.
timing: 90
:::

Notes:
The whole pipeline in fifteen lines. Point at each callout in turn.

---

::: steps
id: release-steps
title: Releasing is three commands
steps:
  - title: Tag
    text: Mark the commit that goes out.
    command: git tag v1.4.0
  - title: Promote
    text: Move the tested image to production.
    command: ./deploy.sh prod app:v1.4.0
  - title: Watch
    text: Follow the rollout and its error rate.
    command: ./status.sh prod
caption: The same image runs in staging and production.
timing: 80
:::

Notes:
Three commands, each one small enough to undo.

---

::: cards
id: principles
title: Three rules keep the pipeline fast
numbered: true
cards:
  - title: Cache dependencies
    text: Installs take seconds when nothing changed.
    code: npm ci --prefer-offline
  - title: Run tests in parallel
    text: Split the suite across workers.
    code: npm test -- --shard=1/4
  - title: Fail early
    text: Lint first, since it is the cheapest check.
    code: npm run lint
timing: 70
:::

Notes:
Speed matters because people wait for the pipeline.

---

::: table
id: environments
title: Each environment has one job
columns:
  - ""
  - Staging
  - Production
rows:
  - [Data, Generated, Real]
  - [Deploys, Every merge, Tagged releases]
  - [Who checks, The pipeline, The pipeline and people]
highlight: 3
timing: 60
:::

Notes:
The corner cell stays empty on purpose.

---

::: list
id: pitfalls
title: Four habits that slow a team down
items:
  - text: Rebuilding the image per environment
    description: What you tested is not what you ship.
    tone: bad
  - text: Skipping staging for small fixes
    description: Small fixes break things too.
    tone: bad
  - text: Manual steps in the release
    description: They get forgotten under pressure.
    tone: bad
  - text: No way back
    description: Keep the last image ready for a rollback.
    tone: bad
timing: 70
:::

Notes:
Four habits, quickly. Each one has cost a team a weekend.

---

::: closing
id: questions
title: Questions?
text: The pipeline file is the best documentation of how a team ships.
timing: 100
:::

Notes:
Thank you. Take questions for the rest of the time.
