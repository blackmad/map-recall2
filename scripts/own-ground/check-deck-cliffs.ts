// Cliffs in raised roads: where a deck stops too early or too narrow, the rest of the road falls to the ground beside it.
//
//   npm run check:deck-cliffs                 against check-deck-cliffs.known.json; both counts may only fall
//   npm run check:deck-cliffs -- --update     record what got better (it never adds a way or raises the count)
//   npm run check:deck-cliffs -- --cells=<key>,…   some cells, printed only
//
// `pieces`: roads, cycle paths and footways the survey puts at level 1 or higher (roads-v1) with a step of more than STEP_M between
// two points a metre apart. `ways`: bridge ways whose own middle line has such a step: what a rider meets. A bridge that lies flat on
// the street has no step: the count rose from 144 to 272 pieces when the measured decks stood them up (2026-12-23), because the
// surveyed road beside a deck now shows an edge.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

export const STEP_M = 1.5;
const KNOWN = 'scripts/own-ground/check-deck-cliffs.known.json', only = process.argv.find(a => a.startsWith('--cells='))?.slice(8).split(','), update = process.argv.includes('--update');
interface Known { note: string; pieces: number; ways: Record<string, number> }
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const at = (x: number, y: number) => { const q = fromLocal(x, y); return `${q[1].toFixed(6)},${q[0].toFixed(6)}`; };

const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) }); await store.init();
const pieces: { at: string; edge: number; max: number }[] = [], ways = new Map<string, { at: string; max: number; name: string }>(), done = new Set<number>();
for (const key of [...store.roadCells].sort()) {
  if (only && !only.includes(key)) continue;
  const input = await store.cellInput(key, 0), height = input.surface.height, [x0, y0, x1, y1] = store.cellRect(key);
  const file = `public/data/extracts/amsterdam/roads-v1/cells-v3/${key}.json.gz`;
  for (const s of existsSync(file) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(file)).toString())).surfaces : []) {
    if (!(s.h >= 1) || (s.c !== 'cycle' && s.c !== 'carriage' && s.c !== 'foot')) continue;
    const rings = s.rings, xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]), px = Math.min(...xs), py = Math.min(...ys);
    const w = Math.ceil(Math.max(...xs) - px) + 1, h = Math.ceil(Math.max(...ys) - py) + 1, z = new Float32Array(w * h).fill(NaN);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (inRings(rings, px + i + 0.5, py + j + 0.5)) z[j * w + i] = height(px + i + 0.5, py + j + 0.5);
    let edge = 0, max = 0, where = '';
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (const k of [i + 1 < w ? j * w + i + 1 : -1, j + 1 < h ? (j + 1) * w + i : -1]) {
      const d = k < 0 ? NaN : Math.abs(z[j * w + i] - z[k]);
      if (d > STEP_M) { edge++; if (d > max) { max = d; where = at(px + i + 0.5, py + j + 0.5); } }
    }
    if (edge >= 2) pieces.push({ at: where, edge, max });
  }
  for (const w of input.osm?.ways ?? []) {
    const t = w.tags;
    if (!t.highway || !t.bridge || t.bridge === 'no' || done.has(w.id) || /steps|platform|proposed|construction/.test(t.highway)) continue;
    done.add(w.id);
    const pts = w.g.map(p => toLocal(p[0], p[1]));
    let prev = NaN;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d));
      for (let j = 0; j <= n; j++) {
        // Never exactly on a node: two deck pieces meet there, and the height at their one shared point is the ground's.
        const f = d > 0.2 ? Math.min(1 - 0.05 / d, Math.max(0.05 / d, j / n)) : 0.5, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
        if (x < x0 || x > x1 || y < y0 || y > y1) { prev = NaN; continue; }
        const z = height(x, y), step = Math.abs(z - prev), was = ways.get(`${w.id}`);
        if (step > STEP_M && step > (was?.max ?? 0)) ways.set(`${w.id}`, { at: at(x, y), max: step, name: `${t.highway} ${t.name ?? ''}`.trim() });
        prev = z;
      }
    }
  }
  store.forgetCells(new Set()); store.evictRelief((x0 + x1) / 2, (y0 + y1) / 2, 2500);
}
const known: Known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as Known : { note: '', pieces: Infinity, ways: {} }, first = !existsSync(KNOWN);
console.log(`${pieces.length} raised pieces of road with a step over ${STEP_M} m (at most ${known.pieces}), ${ways.size} bridge ways with one on their middle line (${Object.keys(known.ways).length} known)`);
for (const p of [...pieces].sort((a, b) => b.edge - a.edge).slice(0, 10)) console.log(`  ${p.edge} m of edge, ${p.max.toFixed(1)} m high, at ${p.at}`);
const fails: string[] = [];
if (!only) {
  if (pieces.length > known.pieces) fails.push(`${pieces.length} raised pieces of road with a cliff, at most ${known.pieces}`);
  for (const [id, w] of ways) if (!first && !(id in known.ways)) fails.push(`new cliff on the middle line of way ${id} (${w.name}): ${w.max.toFixed(1)} m at ${w.at}`);
  const better = [...Object.keys(known.ways).filter(id => !ways.has(id)).map(id => `way ${id} has none now`), ...(pieces.length < known.pieces && !first ? [`${known.pieces} -> ${pieces.length} pieces`] : [])];
  if (first || update) {
    const kept = Object.fromEntries([...ways].filter(([id]) => first || id in known.ways).map(([id, w]) => [id, +w.max.toFixed(1)]));
    writeFileSync(KNOWN, `${JSON.stringify({ note: known.note || 'Cliffs in raised roads (check-deck-cliffs.ts): pieces of road, and bridge ways with the height of the step on their middle line, metres. Both may only fall.', pieces: Math.min(known.pieces, pieces.length), ways: kept }, null, 1)}\n`);
  } else for (const b of better) fails.push(`${b}: record it (--update)`);
}
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exitCode = 1; else console.log('no new cliffs');
