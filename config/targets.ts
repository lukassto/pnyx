// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Where the generator writes what: which packages read each shared key, where their modules go and
// which of them get one constant per value. Kept apart from the schema, which describes the values.

/**
 * Which packages receive each key of `shared`. A key of a package section goes to that package only.
 * A package name that is not listed here has no generated module.
 */
export const SHARED_TARGETS = {
  defaults: {
    hosts: ['app', 'cli', 'core'],
    network: ['core'],
    files: ['app', 'cli', 'mcp', 'render'],
    pages: ['app', 'lint', 'render', 'runtime'],
    paths: ['app', 'runtime'],
    devFiles: ['app', 'runtime'],
  },
  theme: { stage: ['lint', 'render'] },
} as const;

/** Packages that get `src/config/generated.ts`, as folders relative to the repository root. */
export const PACKAGE_DIRS = {
  core: 'packages/core',
  app: 'packages/app',
  cli: 'packages/cli',
  lint: 'packages/lint',
  mcp: 'packages/mcp',
  render: 'packages/render',
  runtime: 'packages/runtime',
  site: 'site',
} as const;

/**
 * Packages whose bundles have a tight size budget. They get one constant per value instead of one
 * per group, because a bundler inlines a primitive constant but keeps a group object whole.
 */
export const INLINE_PACKAGES = ['runtime'] as const;
