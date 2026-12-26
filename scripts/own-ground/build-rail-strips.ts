// Strips of railway that roads-v1 holds as paved squares.
//
// The survey (BGT) files the margins of a railway bridge or bank as bare paved ground (`square`) on level 1 or higher. The
// railway drawing (railTracks.ts) has the whole deck already, and nothing carries these strips, so they lay at street
// level, metres under their own tracks: across open water at the Westerdokskade (note 74f82954, 52.38279, 4.89036) and
// hanging beside the ramp at Tussen de Bogen (d78b9d53, 52.38345, 4.88783).
//
//   npx tsx scripts/own-ground/build-rail-strips.ts           take the listed strips (rail-strips.json) out of cells-v3
//   npx tsx scripts/own-ground/build-rail-strips.ts --check   writes nothing, fails when a listed strip is back in a cell
//   npx tsx scripts/own-ground/build-rail-strips.ts --find    list them again, from cells that still hold them (25 min)
//
// Listed: a square on level 1 or more, along the tracks (its edge RAIL_NEAR_M or less from one, at the median), drawn
// under LOW_M and UNDER_M or more below them. Run it after build-road-slivers.ts, before build-flush-verges.ts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { decodeRail } from '../../src/canalRecall/ownGround/railTracks.ts';
import { decodeRoadCell, decodeRoadLine, roadCellProblems, type RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { surfaceLayer } from '../../src/canalRecall/ownGround/roadSurfaces.ts';

type P = readonly [number, number];
const RAIL_NEAR_M = 5, UNDER_M = 3, LOW_M = 2;
/** Pieces of the same strips found by eye at the Westerdokskade: they lie between the tracks' spans, not along one. */
const BY_EYE: readonly { cell: string; box: string }[] = [{ cell: '-1_1', box: '-659.0,1391.4,-593.9,1415.8' }, { cell: '-1_1', box: '-658.6,1392.2,-593.6,1416.6' }];

const HERE = dirname(fileURLToPath(import.meta.url)), EXTRACT = join(HERE, '../../public/data/extracts/amsterdam'), DIR = join(EXTRACT, 'roads-v1/cells-v3'), LIST = join(HERE, 'rail-strips.json');
/** Cell → its strips, each by its box in the game frame, metres to the decimetre. */
interface StripList { m2: number; strips: Record<string, string[]> }
const boxOf = (ring: readonly P[]) => [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))].map(v => v.toFixed(1)).join(',');
const isStrip = (s: { c: string; h: number }) => s.c === 'square' && s.h >= 1;
const readCell = (key: string) => gunzipSync(readFileSync(join(DIR, `${key}.json.gz`))).toString();
const keys = readdirSync(DIR).filter(f => f.endsWith('.json.gz')).map(f => f.replace('.json.gz', '')).sort();

async function find(): Promise<StripList> {
  const read = async (path: string): Promise<Uint8Array> => {
    const f = join(EXTRACT, path);
    if (!existsSync(f)) throw new Error(`${path}: missing`);
    const b = readFileSync(f);
    return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
  };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }), out: StripList = { m2: 0, strips: {} };
  await store.init();
  const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];
  for (const key of keys) {
    const [i, j] = key.split('_').map(Number), rails: [P, P][] = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const f = join(EXTRACT, `rail-v1/cells/${i + a}_${j + b}.json.gz`);
      if (existsSync(f)) for (const w of decodeRail(JSON.parse(gunzipSync(readFileSync(f)).toString()))) if (w.kind !== 'tram') for (let n = 1; n < w.points.length; n++) rails.push([w.points[n - 1], w.points[n]]);
    }
    const toRail = ([x, y]: P) => Math.min(...rails.map(([p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y); }));
    const pieces = !rails.length ? [] : decodeRoadCell(JSON.parse(readCell(key))).surfaces.filter(isStrip).map(s => {
      // Points just inside its edge, every 2 m.
      const ring = s.rings[0], inner: P[] = [];
      ring.forEach((p, n) => {
        const q = ring[(n + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        for (let t = 1; t < l; t += 2) for (const e of [0.3, -0.3]) { const at: P = [p[0] + (q[0] - p[0]) * t / l - (q[1] - p[1]) / l * e, p[1] + (q[1] - p[1]) * t / l + (q[0] - p[0]) / l * e]; if (inRings(s.rings, at[0], at[1])) inner.push(at); }
      });
      const named = BY_EYE.some(e => e.cell === key && e.box === boxOf(ring));
      return { s, inner, named };
    }).filter(p => p.inner.length && (p.named || median(p.inner.map(toRail)) < RAIL_NEAR_M));
    if (!pieces.length) continue;
    const { layers } = buildCell(await store.cellInput(key, 0));
    /** The highest triangle of some layers at a point. */
    const top = (names: readonly GroundLayer[]) => {
      const grid = new Map<string, number[][]>();
      for (const name of names) {
        const m = layers[name];
        for (let t = 0; m && t < m.indices.length; t += 3) {
          const v = [0, 1, 2].map(k => m.indices[t + k] * 3), tri = v.flatMap(k => [m.positions[k], m.positions[k + 1], m.positions[k + 2]]);
          for (let x = Math.floor(Math.min(tri[0], tri[3], tri[6]) / 5); x <= Math.floor(Math.max(tri[0], tri[3], tri[6]) / 5); x++) for (let y = Math.floor(Math.min(tri[1], tri[4], tri[7]) / 5); y <= Math.floor(Math.max(tri[1], tri[4], tri[7]) / 5); y++) (grid.get(`${x}_${y}`) ?? grid.set(`${x}_${y}`, []).get(`${x}_${y}`)!).push(tri);
        }
      }
      return ([x, y]: P) => {
        let z = -Infinity;
        for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of grid.get(`${Math.floor(x / 5)}_${Math.floor(y / 5)}`) ?? []) {
          const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
          if (Math.abs(d) < 1e-7) continue;
          const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d;
          if (u > -0.001 && v > -0.001 && u + v < 1.001) z = Math.max(z, u * az + v * bz + (1 - u - v) * cz);
        }
        return z;
      };
    };
    const railTop = top(['ballast', 'track', 'deckBody']), found: string[] = [];
    for (const { s, inner, named } of pieces) {
      const own = top([surfaceLayer(s.c, s.k)]);
      const drawn = inner.map(p => [own(p), Math.max(...[[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [4, 0], [-4, 0], [0, 4], [0, -4]].map(([dx, dy]) => railTop([p[0] + dx, p[1] + dy])))]).filter(z => z[0] > -Infinity);
      if (!drawn.length || !named && !(median(drawn.map(z => z[0])) < LOW_M && median(drawn.map(z => z[1] - z[0])) >= UNDER_M)) continue;
      found.push(boxOf(s.rings[0]));
      out.m2 += Math.abs(s.rings[0].reduce((a, p, n) => { const q = s.rings[0][(n + 1) % s.rings[0].length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    }
    if (found.length) out.strips[key] = found.sort();
  }
  out.m2 = Math.round(out.m2);
  return out;
}

if (process.argv.includes('--find')) {
  const list = await find();
  writeFileSync(LIST, `${JSON.stringify(list, null, 1)}\n`);
  console.log(`rail strips: ${Object.values(list.strips).flat().length} in ${Object.keys(list.strips).length} cells, ${list.m2} m²`);
} else {
  const check = process.argv.includes('--check'), list = JSON.parse(readFileSync(LIST, 'utf8')) as StripList;
  let taken = 0;
  for (const key of keys) {
    const strips = new Set(list.strips[key] ?? []);
    if (!strips.size) continue;
    const cell = JSON.parse(readCell(key)) as RoadCell, keep = cell.surfaces.filter(s => !(isStrip(s) && strips.has(boxOf(decodeRoadLine(s.r[0]))))), gone = cell.surfaces.length - keep.length;
    if (!gone) continue;
    taken += gone;
    if (check) continue;
    cell.surfaces = keep;
    const problems = roadCellProblems(cell);
    if (problems.length) throw new Error(`${key}: ${problems.join('; ')}`);
    writeFileSync(join(DIR, `${key}.json.gz`), gzipSync(Buffer.from(JSON.stringify(cell)), { level: 9 }));
  }
  console.log(`rail strips: ${taken} ${check ? 'still in the cells' : 'taken out'} of ${Object.values(list.strips).flat().length} listed`);
  if (check && taken) { console.error('Run: npx tsx scripts/own-ground/build-rail-strips.ts, then lay the paving looks again if a check says so'); process.exitCode = 1; }
}
