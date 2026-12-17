// Stage the published ground-height extract with the crossing register's floor caps applied (lane viaduct-decks-20261217).
//
// build-ground-height.ts applies the same caps (railViaducts.ts capRecordFloors) in a full rebuild from AHN, but a
// rebuild today differs from the published extract in about a quarter of the samples of the records' tiles (AHN and the
// water polygons moved on since 2026-10-10), so it is no caps-only change. This applies the caps to the published
// tiles themselves: each tile a cap's ring reaches is decoded at its stored step (2 m core, 4 m outer), every sample whose
// centre lies in a ring is lowered to the record's street level (never lifted), and the tile is re-encoded; every other
// tile is copied byte for byte. Review the diff (diff-ground-height.ts), then publish:
//
//   npx tsx scripts/own-ground/stage-floor-caps.ts [--out artifacts/own-ground/staging/ground-height-v1-caps]
//   npx tsx scripts/own-ground/diff-ground-height.ts public/data/extracts/amsterdam/ground-height-v1 artifacts/own-ground/staging/ground-height-v1-caps
//   cp -R artifacts/own-ground/staging/ground-height-v1-caps/* public/data/extracts/amsterdam/ground-height-v1/   # the integrator's, after David rides
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { decodeTile, encodeTile, type GroundIndex } from '../../src/canalRecall/ownGround/heightField.ts';
import { capRecordFloors, type GridCapResult, type GridFloorCap } from '../../src/canalRecall/ownGround/railViaducts.ts';
import { CROSSINGS, floorCaps } from '../../src/canalRecall/ownGround/crossings.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const SRC = opt('src', 'public/data/extracts/amsterdam/ground-height-v1');
const OUT = opt('out', 'artifacts/own-ground/staging/ground-height-v1-caps');

const index = JSON.parse(readFileSync(join(SRC, 'index.json'), 'utf8')) as GroundIndex;
const caps: GridFloorCap[] = floorCaps(CROSSINGS, ll => { const p = lngLatToRd(ll); return [p.x, p.y]; })
  .map(c => ({ id: c.id, rings: c.rings, z: c.streetNAP, ...(c.levels ? { levels: c.levels.map(l => ({ ring: l.ring, z: l.nap })) } : {}) })).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
mkdirSync(OUT, { recursive: true });
cpSync(SRC, OUT, { recursive: true });
const T = index.tileSizeM, predictor = index.predictor ?? 'dx';
const touched: { tile: string; stepM: number; results: GridCapResult[] }[] = [];
for (const e of index.tiles) {
  const [tx, ty] = e, x0 = tx * T, y0 = ty * T;
  const near = caps.filter(c => c.rings.some(r => Math.max(...r.map(p => p[0])) >= x0 && Math.min(...r.map(p => p[0])) <= x0 + T && Math.max(...r.map(p => p[1])) >= y0 && Math.min(...r.map(p => p[1])) <= y0 + T));
  if (!near.length) continue;
  const step = e[3] ?? index.stepM, m = Math.round(T / step), file = join(SRC, 'tiles', `${tx}_${ty}.bin`);
  const h = decodeTile(new Uint8Array(gunzipSync(readFileSync(file))), m, predictor);
  const results = capRecordFloors({ width: m, height: m, data: h }, [x0, y0], step, near);
  if (!results.length) continue;
  writeFileSync(join(OUT, 'tiles', `${tx}_${ty}.bin`), gzipSync(encodeTile(h, m, predictor), { level: 9 }));
  touched.push({ tile: `${tx}_${ty}`, stepM: step, results });
}
const method = `; reviewed crossing records' deck rings (data/crossings runtime.json, crossings.ts floorCaps) capped at their street level, lowering only (scripts/own-ground/stage-floor-caps.ts, ${new Date().toISOString().slice(0, 10)})`;
const out = { ...index, sources: { ...index.sources, method: `${(index.sources as { method?: string }).method ?? ''}${method}` } };
writeFileSync(join(OUT, 'index.json'), JSON.stringify(out) + '\n');
console.log(JSON.stringify({ src: SRC, out: OUT, caps: caps.length, tiles: touched.length, touched }, null, 1));
