// How much of each baked cell the worker keeps as its own (groundV2Keep.ts), G2a's rule against G2c's (lane
// ground-v2-g2c-20261218): the zone (texels where the worker's surface leaves the bake's), the baked triangles it drops
// and `keep` (the zone plus what they covered), per cell, in m².
import '../world/useBrowserMath.js';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { MeshoptDecoder } from 'meshoptimizer';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { decodeGrd2, FLAG_WORKER_SURFACE } from '../../src/canalRecall/ownGround/groundV2Format.ts';
import { groundV2Keep, v2OwnZone, type V2Raster } from '../../src/canalRecall/ownGround/groundV2Keep.ts';
import { floorCapsNear } from '../../src/canalRecall/ownGround/groundV2Caps.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { bakeInput } from './groundV2BakeCell.ts';

const HELP = `npx tsx scripts/own-ground/ground-v2-zone.ts [--dir=artifacts/ground-v2/staging] [--base=DIR] [--cells=a,b] [--json=out.json]
The worker's own zone per baked cell (LOD 0): its area, the baked triangles it drops and the keep raster's area, under
G2a's rule (against the capped relief) and, for a file baked on the worker's surface (FLAG_WORKER_SURFACE), G2c's.
--base: a second staging dir (the G2a files) whose keep is measured with G2a's rule beside --dir's.`;
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(HELP); process.exit(0); }
const opt = (n: string) => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const dir = opt('dir') ?? 'artifacts/ground-v2/staging', baseDir = opt('base');
const keys = opt('cells')?.split(',') ?? readdirSync(dir).filter(f => f.endsWith('.lod0.bin.gz')).map(f => f.slice(0, -12)).sort();
const ROOT = 'public/data/extracts/amsterdam';
const store = new GroundStore(async p => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true, deterministic: true });
await store.init();
await MeshoptDecoder.ready;
const area = (r: V2Raster | null) => (r ? r.bits.reduce((s, b) => s + b, 0) * r.res * r.res : 0);
const rows: Record<string, unknown>[] = [];
const tot = { g2aZone: 0, g2cZone: 0, g2aKeep: 0, g2cKeep: 0, baseKeep: 0, g2aDropped: 0, g2cDropped: 0, baseDropped: 0 };
for (const k of keys) {
  const input = await bakeInput(store, k), caps = floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2), rect = store.cellRect(k);
  const dec = decodeGrd2(gunzipSync(readFileSync(join(dir, `${k}.lod0.bin.gz`))), MeshoptDecoder), g2c = (dec.header.flags & FLAG_WORKER_SURFACE) !== 0;
  const za = v2OwnZone(input, caps, false), zc = g2c ? v2OwnZone(input, caps, true) : null;
  const ka = za ? groundV2Keep(dec, rect, za) : null, kc = zc ? groundV2Keep(dec, rect, zc) : null;
  let kb = null;
  if (baseDir && existsSync(join(baseDir, `${k}.lod0.bin.gz`))) { const db = decodeGrd2(gunzipSync(readFileSync(join(baseDir, `${k}.lod0.bin.gz`))), MeshoptDecoder); kb = za ? groundV2Keep(db, rect, za) : null; }
  const row = { key: k, g2c, g2aZoneM2: area(za), g2cZoneM2: g2c ? area(zc) : null, g2aKeepM2: area(ka?.keep ?? null), g2cKeepM2: g2c ? area(kc?.keep ?? null) : null, baseKeepM2: baseDir ? area(kb?.keep ?? null) : null, g2aDropped: ka?.dropped ?? 0, g2cDropped: kc?.dropped ?? 0, baseDropped: kb?.dropped ?? 0 };
  tot.g2aZone += row.g2aZoneM2; tot.g2cZone += row.g2cZoneM2 ?? 0; tot.g2aKeep += row.g2aKeepM2; tot.g2cKeep += row.g2cKeepM2 ?? 0; tot.baseKeep += row.baseKeepM2 ?? 0; tot.g2aDropped += row.g2aDropped; tot.g2cDropped += row.g2cDropped; tot.baseDropped += row.baseDropped;
  rows.push(row);
  console.log(JSON.stringify(row));
}
console.log(JSON.stringify({ cells: rows.length, ...tot }));
if (opt('json')) writeFileSync(opt('json')!, JSON.stringify({ rows, tot }, null, 1));
