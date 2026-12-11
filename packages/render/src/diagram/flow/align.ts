// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** Gap between two items on the cross axis, in px. */
const GAP = 40;

/** Packs one layer on the cross axis near the wanted centres, in order and with the gap kept. */
function pack(
  layer: readonly string[],
  want: readonly number[],
  cross: (i: string) => number,
): number[] {
  const tops: number[] = [];
  let end = -Infinity;
  layer.forEach((item, i) => {
    const top = Math.max((want[i] ?? 0) - cross(item) / 2, end + GAP);
    tops.push(top);
    end = top + cross(item);
  });
  const centres = tops.map((t, i) => t + cross(layer[i] ?? '') / 2);
  const shift =
    centres.reduce((s, c, i) => s + ((want[i] ?? c) - c), 0) / Math.max(1, centres.length);
  return centres.map((c) => c + shift);
}

/** A link between two items, with where its ends sit inside them on the cross axis. */
export interface Link {
  readonly a: string;
  readonly b: string;
  /** Offset of the end node from the centre of its item: 0 for a node, more inside a group. */
  readonly oa: number;
  readonly ob: number;
}

/**
 * Cross-axis centres: each layer lines up with its neighbours, forward, back and forward again.
 * A link with a plain node at one end lines up with the node it reaches inside a group, not the
 * middle of the group. Two groups line up by their middles, so a chain of groups stays level.
 */
export function crossCentres(
  layers: readonly string[][],
  links: readonly Link[],
  cross: (i: string) => number,
  isGroup: (i: string) => boolean,
): Map<string, number> {
  const centre = new Map<string, number>();
  const layerOf = new Map(layers.flatMap((l, r) => l.map((item) => [item, r] as const)));
  layers.forEach((layer) => {
    pack(
      layer,
      layer.map(() => 0),
      cross,
    ).forEach((c, i) => centre.set(layer[i] ?? '', c));
  });
  const align = (r: number, before: boolean): void => {
    const layer = layers[r] ?? [];
    const want = layer.map((item) => {
      const near = links
        .flatMap((l) =>
          l.a === item
            ? [{ n: l.b, at: l.ob - l.oa }]
            : l.b === item
              ? [{ n: l.a, at: l.oa - l.ob }]
              : [],
        )
        .filter(({ n }) => (layerOf.get(n) ?? r) < r === before && layerOf.get(n) !== r)
        .map(({ n, at }) => (centre.get(n) ?? 0) + (isGroup(item) && isGroup(n) ? 0 : at));
      return near.length === 0
        ? (centre.get(item) ?? 0)
        : near.reduce((s, n) => s + n, 0) / near.length;
    });
    pack(layer, want, cross).forEach((c, i) => centre.set(layer[i] ?? '', c));
  };
  for (let r = 1; r < layers.length; r += 1) align(r, true);
  for (let r = layers.length - 2; r >= 0; r -= 1) align(r, false);
  for (let r = 1; r < layers.length; r += 1) align(r, true);
  return centre;
}
