// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Add several listeners at once. Returns the function that removes them. */
export function listen(
  target: EventTarget,
  handlers: readonly (readonly [string, (e: never) => void])[],
): () => void {
  for (const [name, fn] of handlers) target.addEventListener(name, fn as EventListener);
  return () => {
    for (const [name, fn] of handlers) target.removeEventListener(name, fn as EventListener);
  };
}
