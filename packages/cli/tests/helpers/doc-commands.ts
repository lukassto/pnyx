/** Splits a shell line into words. Double quotes group, and the quotes are dropped. */
export const words = (line: string): string[] =>
  [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((m) => m[1] ?? m[2] ?? '');

/**
 * Maps a command of the docs to the arguments of the built CLI.
 * `npx @pnyx/cli <args>`, `npx -y @pnyx/cli <args>` and `pnyx <args>` all run the local binary.
 * Returns undefined for any other command, so a test can refuse what it does not know.
 */
export function cliArgs(line: string): string[] | undefined {
  const [head = '', ...rest] = words(line);
  if (head === 'pnyx') return rest;
  if (head !== 'npx') return undefined;
  const at = rest.findIndex((w) => !w.startsWith('-'));
  return rest[at] === '@pnyx/cli' ? rest.slice(at + 1) : undefined;
}
