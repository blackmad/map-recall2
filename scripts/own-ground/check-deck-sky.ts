// Sky through the rail bridges' decks (lane viaduct-decks-20261219; David: "still seeing through to the sky"): from rider height a ray
// straight up at every GRID_M inside a deck's surveyed outline (railDeckRings.json) and within REACH_M of its tracks' slabs; one that meets
// no structure sees the sky. A place passes with none.
//   node --import tsx scripts/own-ground/check-deck-sky.ts [--json=<file>] [--places=<json of [name, lng, lat]>]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

type V = [number, number];
const more = process.argv.find(a => a.startsWith('--places='))?.slice(9);
const PLACES: [string, number, number][] = more ? JSON.parse(readFileSync(more, 'utf8')) : [['westerdokskade', 4.8905, 52.38245], ['de-bogen-bickers', 4.8884, 52.3832], ['planciusstraat', 4.88418, 52.38556], ['muiderpoort', 4.9310, 52.3609], ['metro-amstel', 4.9179, 52.3462], ['houttuinen-road-deck', 4.89024, 52.38212], ['w37746966', 4.94533, 52.32693]];
const GRID_M = 0.5, REACH_M = 7, HALF_M = 45, only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const decks = (JSON.parse(readFileSync(process.argv.find(a => a.startsWith('--rings='))?.slice(8) ?? 'src/canalRecall/ownGround/railDeckRings.json', 'utf8')) as { id: string; ring: V[] }[]).map(d => ({ id: d.id, ring: d.ring.map(p => toLocal(p[0], p[1]) as V) }));
// The Houttuinen's road deck beside them (dryOverpasses.ts BRU0095): its spans, 10 m each side of its line.
const road = [100, 195].map(s => [-813.59 + 0.817401 * s, 1450.93 - 0.57607 * s] as V), n: V = [0.57607, 0.817401];
const roadRing = [[road[0], 9], [road[1], 9], [road[1], -9], [road[0], -9]].map(([p, o]) => [(p as V)[0] + n[0] * (o as number), (p as V)[1] + n[1] * (o as number)] as V);
const inside = (r: readonly V[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const cells = new Map<string, BuiltCell>(), rows: object[] = [];
let bad = 0;
for (const [name, lng, lat] of PLACES) {
  if (only && !only.includes(name)) continue;
  const at = toLocal(lng, lat) as V, rings = name === 'houttuinen-road-deck' ? [roadRing] : decks.map(d => d.ring).filter(r => r.some(p => Math.abs(p[0] - at[0]) < 2 * HALF_M && Math.abs(p[1] - at[1]) < 2 * HALF_M) || inside(r, at[0], at[1]));
  const keys = new Set([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => store.cellAt(at[0] + a * HALF_M, at[1] + b * HALF_M)));
  const bins = new Map<string, number[][]>(), slabs = new Map<string, number>(), key = (x: number, y: number) => `${Math.floor(x)},${Math.floor(y)}`;
  for (const k of keys) {
    const c = cells.get(k) ?? buildCell(await store.cellInput(k, 0)); cells.set(k, c);
    for (const [layer, m] of Object.entries(c.layers)) {
      if (!m?.indices || layer === 'furniture' || layer === 'hedge') continue;
      const p = m.positions, I = m.indices;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, x0 = Math.min(p[a], p[b], p[d]), x1 = Math.max(p[a], p[b], p[d]), y0 = Math.min(p[a + 1], p[b + 1], p[d + 1]), y1 = Math.max(p[a + 1], p[b + 1], p[d + 1]);
        if (x1 < at[0] - HALF_M || x0 > at[0] + HALF_M || y1 < at[1] - HALF_M || y0 > at[1] + HALF_M) continue;
        // Seen from under: only a face that looks down stops the eye (the materials are one-sided).
        const nz = (p[b] - p[a]) * (p[d + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[d] - p[a]), ground = layer !== 'deckBody' && layer !== 'ballast' && layer !== 'track' && layer !== 'deckTop';
        const tri = [p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[d], p[d + 1], p[d + 2], nz, ground ? 1 : 0];
        for (let i = Math.floor(x0); i <= Math.floor(x1); i++) for (let j = Math.floor(y0); j <= Math.floor(y1); j++) { const q = `${i},${j}`; (bins.get(q) ?? bins.set(q, []).get(q)!).push(tri); if (layer === 'ballast') slabs.set(q, 1); }
      }
    }
  }
  let rays = 0, sky = 0; const where: string[] = [];
  for (let x = at[0] - HALF_M; x < at[0] + HALF_M; x += GRID_M) for (let y = at[1] - HALF_M; y < at[1] + HALF_M; y += GRID_M) {
    if (!rings.some(r => inside(r, x, y))) continue;
    if (name !== 'houttuinen-road-deck') { let close = false; for (let i = -REACH_M; i <= REACH_M && !close; i++) for (let j = -REACH_M; j <= REACH_M; j++) if (i * i + j * j <= REACH_M * REACH_M && slabs.has(key(x + i, y + j))) { close = true; break; } if (!close) continue; }
    const hits: { z: number; down: boolean; ground: boolean }[] = [];
    for (const s of bins.get(key(x, y)) ?? []) {
      const d = (s[4] - s[7]) * (s[0] - s[6]) + (s[6] - s[3]) * (s[1] - s[7]); if (Math.abs(d) < 1e-9) continue;
      const u = ((s[4] - s[7]) * (x - s[6]) + (s[6] - s[3]) * (y - s[7])) / d, v = ((s[7] - s[1]) * (x - s[6]) + (s[0] - s[6]) * (y - s[7])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) hits.push({ z: s[2] * u + s[5] * v + s[8] * (1 - u - v), down: s[9] < 0, ground: s[10] === 1 });
    }
    // On water there is no land: stand at its level.
    const g = hits.filter(h => h.ground && h.z < 3); const eye = (g.length ? Math.max(...g.map(h => h.z)) : -1.77) + 1.6;
    // The deck meets its bank here: nobody stands under it.
    if (hits.some(h => h.z > eye - 1.6 + 0.05 && h.z < eye + 0.4 && !h.ground)) continue;
    rays++;
    if (!hits.some(h => h.z > eye && h.down)) { sky++; if (where.length < 5) where.push(`${x.toFixed(0)},${y.toFixed(0)}`); }
  }
  if (sky || !rays) bad++;
  rows.push({ name, rays, sky, where }); console.log(`${rays && !sky ? 'ok  ' : 'FAIL'} ${name}: ${sky} of ${rays} rays up see the sky${where.length ? ` (${where.join(' ')})` : ''}`);
}
const json = process.argv.find(a => a.startsWith('--json='))?.slice(7); if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
process.exit(bad ? 1 : 0);
