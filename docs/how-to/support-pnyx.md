# Support pnyx

pnyx is open source under the MIT License. It is free for everyone, companies included. You do not need to ask, pay or sign anything.

## What does the mark do?

Builds carry a small pnyx mark by default, in the bottom right corner of every slide. It tells people which tool made the deck.

## How do I switch the mark off?

Use any of these. No key and no file are needed.

```sh
npx @pnyx/cli build --no-watermark
```

```yaml
# pnyx.config.yaml
watermark: false
```

In the render API pass `{ watermark: false }`. See the [render API](../reference/render-api.md).

## How can I help?

- Star the repository.
- Report bugs and rough edges as issues.
- Send a fix or an example, see [CONTRIBUTING.md](../../CONTRIBUTING.md).
- Tell others who give talks.
- Sponsor the work through [GitHub Sponsors](https://github.com/sponsors/lukassto). It is optional and changes nothing in the tool.
