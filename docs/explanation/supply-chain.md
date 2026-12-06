# Supply chain

How the pnyx packages reach you, what you can check, and what that does not protect against. The release pipeline is described in [how releases work](../how-to/release.md).

## What is published

Seven packages: `@pnyx/cli`, `@pnyx/app`, `@pnyx/core`, `@pnyx/render`, `@pnyx/runtime`, `@pnyx/lint` and `@pnyx/mcp`.

## How is a release made?

- **Trusted publishing and provenance.** The release workflow publishes through npm trusted publishing. The publish job is the only one with `id-token: write`, there is no long-lived npm token, and npm records a provenance statement that names the repository, the workflow and the commit.
- **Signed tags.** Release tags are signed.
- **No install scripts.** The packages declare no `postinstall` or other lifecycle scripts, so installing pnyx runs none of its code.
- **Pinned dependencies.** The repository installs with `pnpm install --frozen-lockfile`. Builds of dependencies are allowed only for reviewed packages, each with a reason (`allowBuilds` in `pnpm-workspace.yaml`).
- **Release age policy.** A dependency version must be at least seven days old before pnpm or Renovate takes it (`minimumReleaseAge`). A compromised release is often found within days.
- **Few runtime dependencies.** Each one needs an ADR, see [AGENTS.md](../../AGENTS.md).
- **No SBOM yet.** pnyx does not publish one. The lockfile is the list of what was built.

## How do I check what I installed?

```sh
npm audit signatures     # registry signatures and provenance of every installed package
```

`pnyx doctor` points at `npm audit signatures` as `package.provenance`. pnyx never runs it itself.

## How do updates arrive?

Only when you ask. `pnyx update --check` asks the npm registry once and prints the command for your install method. pnyx never replaces itself. See [upgrading](upgrading.md) and [ADR 0040](../adr/0040-updates-are-explicit.md).

## What does this not protect against?

- Provenance and signatures prove where a package came from, not that the code is good.
- A registry or dependency compromise that lands before the age window ends.
- A machine on which the installed pnyx itself is replaced.
