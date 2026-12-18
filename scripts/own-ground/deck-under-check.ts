// Deck places seen from underneath (Lane 0 A1 addendum, David's deck sheet review 2026-12-18). See HELP.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { setSourceTracing, sourceOfCode } from '../../src/canalRecall/ownGround/sourceTrace.ts';
import RUNTIME from '../../data/crossings/runtime.json' with { type: 'json' };

const HELP = `deck-under-check — the deck review places from underneath, default against ?dryWayDecks=registered

  node --import tsx scripts/own-ground/deck-under-check.ts --manifest=<blind/manifest.json> [--places=3,14] [--out=file]

Per place (the sheet's manifest: record id, under pose, the under-way's OSM id) and drawing:
  (h) under-way centreline sampled every 2 m inside the record's deck rings: samples where the drawn ground (any surface
      but the deck top) stands > 1 m over the under-way level (its streetsUnder entry, else streetUnder), and samples
      with no deck top 2 m or more above that level;
  deck triangles over the under-way samples and deck top m² inside the deck rings (registered < default is flagged);
  (f) near-vertical faces 2 m or taller within 60 m ahead of the under pose, m² by layer and source (who draws a wall).
`;
const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
if (process.argv.includes('--help') || !arg('manifest')) { console.log(HELP); process.exit(0); }
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
type LngLat = [number, number];
interface Place { id: string; at: LngLat; poses: { under?: { at: LngLat; heading: number; via?: string } } }
const manifest = JSON.parse(readFileSync(arg('manifest')!, 'utf8')) as Record<string, Place>;
const only = arg('places')?.split(',');
const records = new Map((RUNTIME as unknown as { records: { id: string; plan: { decks: { ring: LngLat[] }[] }; heights: { streetUnder?: number; streetsUnder?: { ring: LngLat[]; nap: number }[] } }[] }).records.map(r => [r.id, r]));

const inRing = (r: readonly [number, number][], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function zsAt(cell: BuiltCell, layers: GroundLayer[], x: number, y: number): number[] {
  const out: number[] = [];
  for (const l of layers) {
    const m = cell.layers[l]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      if (x < Math.min(p[a], p[b], p[c]) || x > Math.max(p[a], p[b], p[c]) || y < Math.min(p[a + 1], p[b + 1], p[c + 1]) || y > Math.max(p[a + 1], p[b + 1], p[c + 1])) continue;
      const d = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]); if (Math.abs(d) < 1e-6) continue;
      const l1 = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / d, l2 = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) out.push(l1 * p[a + 2] + l2 * p[b + 2] + l3 * p[c + 2]);
    }
  }
  return out;
}
const GROUND: GroundLayer[] = ['land', 'park', 'lawn', 'garden', 'shrub', 'wood', 'bare', 'square', 'parking', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'ballast', 'turf', 'clay', 'parkPath', 'parkGravel'];

async function measure(variant: 'default' | 'registered') {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(variant === 'registered' ? { dryWayDecks: 'registered' } : {}) } as never);
  await store.init();
  const cache = new Map<string, { cell: BuiltCell; datum: number; ways: { id: number; g: LngLat[] }[] }>();
  const cellFor = async (key: string) => {
    if (!cache.has(key)) {
      const input = await store.cellInput(key, 0);
      setSourceTracing(true); const cell = buildCell(input); setSourceTracing(false);
      cache.set(key, { cell, datum: input.surface.datumNAP, ways: [input.osm, ...input.osmAround].flatMap(o => (o?.ways ?? []) as { id: number; g: LngLat[] }[]) });
    }
    return cache.get(key)!;
  };
  const out: Record<string, unknown> = {};
  for (const [n, p] of Object.entries(manifest)) {
    if (only && !only.includes(n)) continue;
    const rec = records.get(p.id), pose = p.poses.under;
    if (!rec || !pose) { out[n] = { id: p.id, skipped: !rec ? 'no runtime record' : 'no under pose' }; continue; }
    const [px, py] = toLocal(pose.at[0], pose.at[1]);
    const c = await cellFor(store.cellAt(px, py));
    const rings = rec.plan.decks.map(d => d.ring.map(q => toLocal(q[0], q[1])));
    const su = (rec.heights.streetsUnder ?? []).map(s => ({ ring: s.ring.map(q => toLocal(q[0], q[1])), z: s.nap - c.datum }));
    const under0 = rec.heights.streetUnder !== undefined ? rec.heights.streetUnder - c.datum : null;
    // The under-way's centreline within 80 m of the pose.
    const wayId = Number(/w(\d+)/.exec(pose.via ?? '')?.[1]);
    const way = c.ways.find(w => w.id === wayId);
    let samples = 0, groundAbove = 0, noDeck = 0, deckTris = 0, worst = 0;
    if (way) {
      const g = way.g.map(q => toLocal(q[0], q[1]));
      for (let i = 1; i < g.length; i++) {
        const L = Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]);
        for (let s = 0; s < L; s += 2) {
          const x = g[i - 1][0] + ((g[i][0] - g[i - 1][0]) * s) / L, y = g[i - 1][1] + ((g[i][1] - g[i - 1][1]) * s) / L;
          if (Math.hypot(x - px, y - py) > 80 || !rings.some(r => inRing(r, x, y))) continue;
          const lvl = su.find(e => inRing(e.ring, x, y))?.z ?? under0; if (lvl === null) continue;
          samples++;
          const ground = zsAt(c.cell, GROUND, x, y), decks = zsAt(c.cell, ['deckTop'], x, y).filter(z => z >= lvl + 2);
          // The drawn ground at the under-way: the lowest surface there (an under-way drawn at its level passes).
          const low = ground.length ? Math.min(...ground) : null;
          if (low !== null && low > lvl + 1) { groundAbove++; worst = Math.max(worst, low - lvl); }
          if (!decks.length) noDeck++; else deckTris += decks.length;
        }
      }
    }
    // Deck top m² inside the deck rings (any cell of the store's cache would do: the pose's cell holds the place).
    let deckM2 = 0;
    const top = c.cell.layers.deckTop;
    if (top) for (let t = 0; t < top.indices.length; t += 3) {
      const a = top.indices[t] * 3, b = top.indices[t + 1] * 3, cc = top.indices[t + 2] * 3, P = top.positions;
      const cx = (P[a] + P[b] + P[cc]) / 3, cy = (P[a + 1] + P[b + 1] + P[cc + 1]) / 3;
      if (rings.some(r => inRing(r, cx, cy))) deckM2 += Math.abs((P[b] - P[a]) * (P[cc + 1] - P[a + 1]) - (P[cc] - P[a]) * (P[b + 1] - P[a + 1])) / 2;
    }
    // (f) walls ahead of the pose: near-vertical faces 2 m+ tall within 60 m, ±40° of the heading.
    const walls: Record<string, number> = {};
    const hd = (pose.heading * Math.PI) / 180, fx = Math.sin(hd), fy = Math.cos(hd);
    for (const [l, m] of Object.entries(c.cell.layers) as [GroundLayer, NonNullable<BuiltCell['layers'][GroundLayer]>][]) {
      if (!m) continue; const P = m.positions, ix = m.indices, src = c.cell.sources?.[l];
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t] * 3, b = ix[t + 1] * 3, cc = ix[t + 2] * 3;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[cc] - P[a], vy = P[cc + 1] - P[a + 1], vz = P[cc + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz);
        if (!nl || Math.abs(nz) / nl > 0.2) continue;
        const h = Math.max(P[a + 2], P[b + 2], P[cc + 2]) - Math.min(P[a + 2], P[b + 2], P[cc + 2]); if (h < 2) continue;
        const cx = (P[a] + P[b] + P[cc]) / 3 - px, cy = (P[a + 1] + P[b + 1] + P[cc + 1]) / 3 - py, d = Math.hypot(cx, cy);
        if (d > 60 || (cx * fx + cy * fy) / (d || 1) < Math.cos((40 * Math.PI) / 180)) continue;
        const k = `${l}:${src ? sourceOfCode(src[t / 3]) ?? 'untraced' : 'untraced'}`; walls[k] = (walls[k] ?? 0) + nl / 2;
      }
    }
    out[n] = { id: p.id, way: way ? wayId : `w${wayId} not in the cell`, samples, groundAbove, noDeck, worstAboveM: +worst.toFixed(2), deckTrisOverWay: deckTris, deckM2: +deckM2.toFixed(0), walls: Object.fromEntries(Object.entries(walls).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, +v.toFixed(0)])) };
    console.error(variant, n, JSON.stringify(out[n]));
  }
  return out;
}

const def = await measure('default'), reg = await measure('registered');
const rows = Object.keys(def).map(n => ({ n: Number(n), default: def[n], registered: reg[n] })) as { n: number; default: any; registered: any }[];
const fault = (r: any) => r && r.samples > 0 && (r.groundAbove > 0 || r.noDeck / r.samples > 0.5);
const summary = {
  underFault: { default: rows.filter(r => fault(r.default)).map(r => r.n), registered: rows.filter(r => fault(r.registered)).map(r => r.n) },
  registeredLess: rows.filter(r => r.registered.samples !== undefined && (r.registered.deckTrisOverWay < r.default.deckTrisOverWay || r.registered.deckM2 < r.default.deckM2 - 1)).map(r => r.n),
  noSamples: rows.filter(r => !r.default.samples).map(r => r.n),
};
console.log(JSON.stringify(summary));
writeFileSync(arg('out') ?? 'artifacts/ground-steps/deck-under-check.json', JSON.stringify({ generated: new Date().toISOString().slice(0, 10), summary, rows }, null, 1) + '\n');
