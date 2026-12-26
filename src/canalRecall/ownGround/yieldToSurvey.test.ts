import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { MeshArrays } from './drape.js';
import { toLocal } from './gameFrame.js';
import { buildCell } from './groundCell.js';
import { GroundStore } from './groundStore.js';
import { RoadIndex } from './roadSurfaces.js';
import { buildStreets, prepareWays } from './streets.js';
import type { Vec2 } from './surface.js';

/** Height of a layer at a point, its highest triangle there; NaN where it has none. */
const heightOf = ({ positions: p, indices }: MeshArrays, x: number, y: number): number => {
  let z = NaN;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
    if (Math.min(p[a], p[b], p[c]) > x || Math.max(p[a], p[b], p[c]) < x || Math.min(p[a + 1], p[b + 1], p[c + 1]) > y || Math.max(p[a + 1], p[b + 1], p[c + 1]) < y) continue;
    const d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]); if (Math.abs(d) < 1e-9) continue;
    const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / d, v = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) { const h = p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2]); if (!(z >= h)) z = h; }
  }
  return z;
};

test('a street from OSM gives way to a surveyed paved yard, and runs on beside it', () => {
  const ways = prepareWays([{ id: 1, tags: { highway: 'service' }, g: [[0, -30], [0, 30]] }], p => p as Vec2);
  const index = new RoadIndex([]), area = (yard?: (x: number, y: number) => boolean) => {
    const out = buildStreets(ways, () => 0, { roads: { index, covered: new Set<number>(), ...(yard ? { yard } : {}) } });
    let on = 0, off = 0;
    for (const m of [out.klinker, out.asphalt, out.brick]) if (m) for (let t = 0; t < m.indices.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), p = m.positions, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      const s = Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1])) / 2;
      if (y > 0) on += s; else off += s;
    }
    return { on, off };
  };
  const without = area(), beside = area((_, y) => y > 0), edge = area((x, y) => y > 0 && x > 0.8);
  assert.ok(without.on > 50 && without.off > 50, 'the street is drawn');
  assert.ok(beside.on < 5 && beside.off > without.off - 5, `on the yard ${beside.on} m2`);
  assert.ok(edge.on > without.on * 0.5, 'a yard along its side takes only its own part');
});

test('Oosterdok, the lower quay: no car park or bare land comes up through the bricks', { timeout: 240_000 }, async () => {
  const read = async (f: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${f}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.910186, 52.3723), { layers } = buildCell(await store.cellInput(store.cellAt(x, y), 0));
  let asked = 0; const through: string[] = [];
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
    const px = x + i / 2, py = y + j / 2, brick = layers.klinker ? heightOf(layers.klinker, px, py) : NaN;
    if (Number.isNaN(brick)) continue;
    asked++;
    for (const l of ['parking', 'land'] as const) { const m = layers[l]; if (m && heightOf(m, px, py) > brick + 0.01) through.push(`${l} ${i / 2},${j / 2}`); }
  }
  assert.ok(asked > 200, `${asked} points on the bricks`);
  assert.ok(through.length <= 2, through.slice(0, 8).join('; '));
});
