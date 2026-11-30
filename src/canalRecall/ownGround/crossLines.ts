/**
 * holeCarry's crossers (groundStore.ts planWayDecks): the ground-level streets and tracks of a 3x3 whose box meets a
 * deck's box, in the game frame (lane hitch-aerial-ground 2026-11-30).
 *
 * The plan converted every highway and railway way of the 3x3 to the game frame on its first deck with a hole range
 * (thousands of ways, the first `waydecks-survey` step of a cell: 12-23 ms slices from the air). The frame is affine with
 * positive scales per axis (toLocal: x from the longitude alone, y from the latitude alone), so a way's game-frame box is
 * the conversion of its lng/lat box's corners, exactly: each way is boxed in lng/lat and converted only when a deck's
 * box meets it, once. Same lines, same order, same arrays. `lazy: false` converts them all up front (the A/B's off arm).
 */

type Vec2 = [number, number];
interface CrosserWay { g: readonly (readonly number[])[] }

export function crossersFinder(ways: readonly CrosserWay[], toLocal: (lng: number, lat: number) => Vec2, lazy = true): (box: readonly number[]) => Vec2[][] {
  const n = ways.length, boxes = new Float64Array(n * 4), lines: (Vec2[] | undefined)[] = new Array(n);
  for (let k = 0; k < n; k++) {
    const g = ways[k].g;
    if (!lazy) {
      const l = g.map(q => toLocal(q[0], q[1]));
      lines[k] = l;
      boxes[k * 4] = Math.min(...l.map(q => q[0])); boxes[k * 4 + 1] = Math.min(...l.map(q => q[1]));
      boxes[k * 4 + 2] = Math.max(...l.map(q => q[0])); boxes[k * 4 + 3] = Math.max(...l.map(q => q[1]));
      continue;
    }
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const q of g) { if (q[0] < a) a = q[0]; if (q[0] > c) c = q[0]; if (q[1] < b) b = q[1]; if (q[1] > d) d = q[1]; }
    const lo = toLocal(a, b), hi = toLocal(c, d);
    boxes[k * 4] = lo[0]; boxes[k * 4 + 1] = lo[1]; boxes[k * 4 + 2] = hi[0]; boxes[k * 4 + 3] = hi[1];
  }
  return ([bx0, by0, bx1, by1]) => {
    const out: Vec2[][] = [];
    for (let k = 0; k < n; k++) {
      if (!(boxes[k * 4] <= bx1 && boxes[k * 4 + 2] >= bx0 && boxes[k * 4 + 1] <= by1 && boxes[k * 4 + 3] >= by0)) continue;
      out.push(lines[k] ??= ways[k].g.map(q => toLocal(q[0], q[1])));
    }
    return out;
  };
}
