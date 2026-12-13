<!-- pnyx-release-footer -->
## Install

```sh
npx @pnyx/cli@{{version}} new my-talk
npm install --global @pnyx/cli@{{version}}
```

## Packages on npm

All packages share the version {{version}} and carry npm provenance, so `npm audit signatures` verifies where they were built.

| Package | npm |
| --- | --- |
{{#each packages}}| `{{name}}` | [{{version}}](https://www.npmjs.com/package/{{name}}/v/{{version}}) |
{{/each}}
## Links

- [Live site](https://lukassto.github.io/pnyx/) and [documentation](https://lukassto.github.io/pnyx/docs/)
{{#if previousTag}}- [Full changelog](https://github.com/{{repo}}/compare/{{previousTag}}...{{tag}}), from {{previousLabel}} to {{tag}}
{{/if}}
