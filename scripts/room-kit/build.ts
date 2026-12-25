/**
 * Bake the shop-goods kit (src/canalRecall/roomKit/modules.ts) into one file per trade under public/canal-drive/room-kit/.
 *   node --import tsx scripts/room-kit/build.ts [--out dir] [--rays n] [--only trade]
 * Prints triangles per level and what each file weighs, raw and gzipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { bakeLight } from '../../src/canalRecall/roomKit/bake.ts';
import type { KitMesh, Lod } from '../../src/canalRecall/roomKit/mesh.ts';
import { MODULES } from '../../src/canalRecall/roomKit/modules.ts';
import { encodePack, LIGHT_MAX, type RawLevel } from '../../src/canalRecall/roomKit/pack.ts';

const arg = (k: string, d: string): string => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
const out = arg('out', 'public/canal-drive/room-kit'), rays = Number(arg('rays', '72')), only = arg('only', '');
const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Lit, de-duplicated and rid of zero-area triangles (a ball's poles). */
function finish(m: KitMesh, wall: boolean): RawLevel {
  const isLabel = (i: number): boolean => (m.slot[i] & 64) !== 0;
  for (let i = 0; i < m.rgb.length; i++) if (!isLabel(Math.floor(i / 3))) m.rgb[i] = linear(Math.min(1, m.rgb[i]));
  const light = bakeLight(m, { rays, floor: true, wall }), n = m.vertexCount, map = new Map<string, number>(), to = new Int32Array(n);
  const o = { pos: [] as number[], nor: [] as number[], lit: [] as number[], slot: [] as number[], idx: [] as number[] };
  for (let i = 0; i < n; i++) {
    const p = m.pos.slice(i * 3, i * 3 + 3), q = m.nor.slice(i * 3, i * 3 + 3), l = [0, 1, 2].map(k => m.rgb[i * 3 + k] * light[i * 3 + k]);
    // A label's bytes: how light it is, then its place on the sheet, which encodePack must give back whole.
    if (isLabel(i)) { l[0] = (light[i * 3] + light[i * 3 + 1] + light[i * 3 + 2]) / 3; for (const k of [1, 2]) l[k] = LIGHT_MAX * m.rgb[i * 3 + k] ** 2; }
    const key = [...p.map(v => Math.round(v * 4096)), ...q.map(v => Math.round(v * 40)), ...l.map(v => Math.round(Math.sqrt(v) * 100)), m.slot[i]].join();
    let j = map.get(key);
    if (j === undefined) { j = o.slot.length; map.set(key, j); o.pos.push(...p); o.nor.push(...q); o.lit.push(...l); o.slot.push(m.slot[i]); }
    to[i] = j;
  }
  const at = (i: number): string => `${Math.round(o.pos[i * 3] * 4096)},${Math.round(o.pos[i * 3 + 1] * 4096)},${Math.round(o.pos[i * 3 + 2] * 4096)}`;
  for (let i = 0; i < m.idx.length; i += 3) { const t = [to[m.idx[i]], to[m.idx[i + 1]], to[m.idx[i + 2]]]; if (at(t[0]) !== at(t[1]) && at(t[1]) !== at(t[2]) && at(t[0]) !== at(t[2])) o.idx.push(...t); }
  return o;
}

fs.mkdirSync(out, { recursive: true });
for (const trade of [...new Set(MODULES.map(m => m.trade))]) {
  if (only && trade !== only) continue;
  const t0 = Date.now(), mods = MODULES.filter(m => m.trade === trade).map(m => ({ id: m.id, w: m.w, d: m.d, h: m.h, at: m.at, levels: ([0, 1, 2] as Lod[]).map(l => finish(m.build(l), m.at === 'wall')) }));
  const bytes = encodePack(mods);
  fs.writeFileSync(path.join(out, `${trade}.bin`), bytes);
  console.log(`${trade}: ${(bytes.length / 1024).toFixed(0)} KB, ${(zlib.gzipSync(bytes, { level: 9 }).length / 1024).toFixed(0)} KB gzip, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const m of mods) console.log(`  ${m.id.padEnd(20)} ${m.levels.map(l => String(l.idx.length / 3).padStart(6)).join('')} triangles`);
}
