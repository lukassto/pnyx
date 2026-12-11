// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** A directed link between two items of one group. */
export type Pair = readonly [from: string, to: string];

/** Reverse post order of a depth-first walk, with the edges that close a cycle left out. */
function acyclic(
  items: readonly string[],
  pairs: readonly Pair[],
): { order: string[]; kept: Pair[] } {
  const out = new Map<string, string[]>(items.map((i) => [i, []]));
  for (const [a, b] of pairs) out.get(a)?.push(b);
  const state = new Map<string, number>();
  const order: string[] = [];
  const kept: Pair[] = [];
  const visit = (item: string): void => {
    state.set(item, 1);
    for (const next of out.get(item) ?? []) {
      if (state.get(next) === 1) continue;
      kept.push([item, next]);
      if (state.get(next) === undefined) visit(next);
    }
    state.set(item, 2);
    order.push(item);
  };
  for (const item of items) if (state.get(item) === undefined) visit(item);
  return { order: order.reverse(), kept };
}

/**
 * Layers by longest path: every item sits one layer after its latest predecessor. A source then
 * moves up to just before its first successor, so an entry point stands next to what it feeds.
 */
export function rankItems(items: readonly string[], pairs: readonly Pair[]): Map<string, number> {
  const { order, kept } = acyclic(items, pairs);
  const rank = new Map<string, number>(items.map((i) => [i, 0]));
  for (const item of order)
    for (const [a, b] of kept)
      if (a === item) rank.set(b, Math.max(rank.get(b) ?? 0, (rank.get(a) ?? 0) + 1));
  for (const item of items) {
    if (kept.some(([, b]) => b === item)) continue;
    const next = kept.filter(([a]) => a === item).map(([, b]) => rank.get(b) ?? 0);
    if (next.length > 0) rank.set(item, Math.max(0, Math.min(...next) - 1));
  }
  return rank;
}

const barycentre = (
  item: string,
  pairs: readonly Pair[],
  index: ReadonlyMap<string, number>,
): number | undefined => {
  const near = pairs
    .flatMap(([a, b]) => (a === item ? [b] : b === item ? [a] : []))
    .map((n) => index.get(n))
    .filter((n): n is number => n !== undefined);
  return near.length === 0 ? undefined : near.reduce((s, n) => s + n, 0) / near.length;
};

/** Sorts each layer by the mean position of its neighbours in the layer before, then after. */
export function orderLayers(
  items: readonly string[],
  rank: ReadonlyMap<string, number>,
  pairs: readonly Pair[],
): string[][] {
  const count = Math.max(0, ...rank.values()) + 1;
  const layers: string[][] = Array.from({ length: count }, () => []);
  for (const item of items) layers[rank.get(item) ?? 0]?.push(item);
  const sweep = (r: number, from: number): void => {
    const index = new Map((layers[from] ?? []).map((item, i) => [item, i]));
    const layer = layers[r] ?? [];
    const keyed = layer.map((item, i) => ({ item, key: barycentre(item, pairs, index) ?? i }));
    layers[r] = keyed.sort((a, b) => a.key - b.key).map((k) => k.item);
  };
  for (let pass = 0; pass < 3; pass += 1) {
    for (let r = 1; r < count; r += 1) sweep(r, r - 1);
    for (let r = count - 2; r >= 0; r -= 1) sweep(r, r + 1);
  }
  return layers;
}
