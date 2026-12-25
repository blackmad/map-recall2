/**
 * Tile ordinals for a one-spot compile (`world:compile --at`).
 *
 * A building's ordinal is its place in its source tile, and a tile usually spans several cells. When a tile gained or
 * lost buildings since the published compile, its new ordinals clash with the ones in the cells the spot compile leaves
 * alone; the browser refuses a tile that holds an ordinal twice (assembleTile), and the whole tile loses its detail.
 * So a rebuilt cell keeps the published ordinals of the buildings it already held, and a building new to it gets a
 * number past the tile's highest.
 */
export type Placed = { id: string; tile: string; ordinal: number };

export function keepPublishedOrdinals(rows: readonly Placed[], published: ReadonlyMap<string, readonly Placed[]>, rebuilt: ReadonlySet<string>): number[] {
  const next = new Map<string, number>(), held = new Map<string, number>();
  const keyOf = (p: Placed) => `${p.tile} ${p.id}`;
  for (const [cell, list] of published) for (const p of list) {
    next.set(p.tile, Math.max(next.get(p.tile) ?? 0, p.ordinal + 1));
    if (rebuilt.has(cell)) held.set(keyOf(p), p.ordinal);
  }
  return rows.map(r => {
    const key = keyOf(r), kept = held.get(key);
    if (kept !== undefined) { held.delete(key); return kept; } // once: a second row of the same id is a new number
    const fresh = next.get(r.tile) ?? 0;
    next.set(r.tile, fresh + 1);
    return fresh;
  });
}
