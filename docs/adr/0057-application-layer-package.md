# 0057: An application layer package between the adapters and the core

Status: Accepted

Related: Revises the import cycle in [0027](0027-optional-peers-and-local-server.md) and extends [0010](0010-dependency-injection.md).

## Context

The services behind the commands lived in `@pnyx/cli`, next to argument parsing, the wizard and the terminal. `@pnyx/mcp` imported them through `@pnyx/cli/services` and declared `@pnyx/cli` as a peer dependency, while the CLI loaded `@pnyx/mcp` by name. That left three problems:

- The package graph had a cycle. `pnpm-workspace.yaml` had to ignore it and the root scripts built `@pnyx/mcp` last on purpose.
- The MCP server could not run without the CLI installed, although it uses none of its terminal code.
- The MCP adapter had grown its own copies of operations that the CLI also had (applying a batch, validating, rendering slide images), its own `Problem` and `Res` types and its own wiring of the real ports. The copies drifted: `deck_build` passed no diagram port, so Mermaid diagrams stayed placeholders over MCP while `pnyx build` drew them, and the template folder was hard coded instead of following the XDG variables.

## Decision

A new package `@pnyx/app` holds everything that is an operation and not a protocol or a terminal:

- The services (`validateService`, `buildService`, `applyOperationsService`, `renderImagesService` and the rest), the port interfaces, `Problem` and `Res`, the message catalog for service errors, the defaults, the export writers and the client configs.
- The real Node ports under `@pnyx/app/node`, with `createNodeDeps` for the wiring that every binary shares. `createNodeDeps` also loads the optional packages, so no binary passes an importer.
- In-memory ports and fakes under `@pnyx/app/testing`, for the tests of every package. They are not for production code.

`@pnyx/cli` and `@pnyx/mcp` become adapters. The CLI maps arguments to service input and results to lines, and keeps the wizard, the terminal, the dev server and the phone clicker. The MCP server maps tool input to service input and results to structured output. Both depend on `@pnyx/app`, `@pnyx/mcp` has no dependency on `@pnyx/cli`, and nothing imports the CLI. The CLI still lists `@pnyx/mcp` as a dependency and loads it with a dynamic import by name.

The two adapters do not share a declarative operation description. A command has positional arguments, config and environment fallbacks and exit codes, a tool has a schema, annotations and workspace confinement. A shared description would force one of the two into the shape of the other. They share the service functions and their input and output types instead.

## Consequences

- The graph is acyclic. `ignoreWorkspaceCycles` goes away and one topological pass builds, type checks, lints the packages and checks their `exports`.
- `@pnyx/mcp` installs and starts alone. A test in `scripts/pack-test.mjs` installs only its tarballs and runs the handshake.
- `@pnyx/cli/services` and `@pnyx/cli/clients` no longer exist. They become `@pnyx/app` and `@pnyx/app/clients`. Nothing was released yet, so this is not a break for a published version.
- `@pnyx/app` carries the runtime dependencies that the CLI had for the services (`yaml`, `zod`). They move and are not new. The optional peers (`playwright-core`, `@cantoo/pdf-lib`, `@cantoo/fontkit`, `mermaid`, `@pnyx/lint`) are declared once, by `app`, the only package that loads them. `cli` and `mcp` declare none.
- Size budgets are measured per package: `app` for the services, the Node ports and the client configs, `cli` without them, `mcp` as before.
- Every error code keeps its string. The catalog of service errors is in `app`, the codes of the command line (usage, config, environment) stay in `cli`, and `CLI_CODES` is the union.

## Where the optional peers are declared

The first cut had each binary pass `import()` from its own package, and `cli` and `mcp` repeated the five peers, on the theory that pnpm links a peer only into the package the person installed. That is not so. pnpm resolves a peer of `app` from the nearest ancestor that has it, up to the project that the person owns, and it links the peer into the copy of `app` that the CLI and the server use. `scripts/pack-test.mjs` proves it on the real tarballs: one project with npm and one with pnpm install `@pnyx/cli` next to the five peers, and `pnyx doctor` must find all of them. Both layouts pass with `app` as the only declarer. Declaring them once removes the importer parameter of the binaries, two copies of the same peer list and a lockfile entry per package. The monorepo itself resolves the peers through the devDependencies of `app`, and `cli` and `mcp` keep a devDependency only where their own tests import the package. The diagram drawing still looks for `mermaid` in the project first and then from `app`, see [0054](0054-diagrams-with-mermaid-at-build-time.md). `createNodeDeps` keeps an optional `importer` option as the seam for tests.

## The public surface

An export is public when an adapter or a test through `@pnyx/app/testing` needs it, or when it is the contract of an exported function. What only `app` itself or one adapter's own tests used is internal: `createEditHandlers` and `hashOf` (the dev service builds the handlers, the CLI server only routes to them), `userDirs`, `compareVersions`, `checkServer`, `locateDeck`, `scriptMarkdown`, `readSession`, `agentsHandoffSection`, and the single ports behind `createNodeDeps` (renderer, browser, PDF, lint, diagrams, system). Their tests live in `app`. Two operations only the MCP server shapes, the lint as a report and the template detail, moved into `@pnyx/mcp`, because they are tool output and not operations. `validateService` is the one validation path of the CLI and the MCP server: it parses in one pass, so a deck with schema errors still gets one missing-image finding per slide.

Exports that one adapter alone uses stay, each for one of three reasons:

- **Operations.** The services of `pnyx doctor`, `export`, `diff`, `connect`, `dev`, `serve`, `update` and the like have no tool of their own today. They run over ports like the others, so the next adapter gets them and their tests need no process. Moving them into the CLI would put file system logic next to argument parsing.
- **Rendering of a service result.** `planLines`, `serverFailText`, `diffLines`, `isEmptyDiff`, `conn`, `fill` and the message catalog format results with texts that the services and the doctor share, so they stay beside the catalog.
- **Ports and shared types.** The port interfaces are the vocabulary that an adapter implements. Input and output types stay with the function that takes or returns them.

`@pnyx/app/clients` offers only what the MCP server needs to document the client configs (`CLIENT_META`, `clientConfig`, `serverSpec` and two types). `@pnyx/app/node` offers `createNodeDeps`, `createNodeFs`, `createGit` and `createLog`, the pieces of the two composition roots. `contracts/exports.json` records the result.
