/**
 * The lower floor of the hand-built dike rows (look/lowFloor.ts has the ordinary houses): a row modelled from the dike shows its street floor and a
 * storey of blank brick under it at the back. For every wall that stands a storey or more over its ground this looks at what the model has there and,
 * where that is plain wall, writes windows under the ones above and one garden door a house into `<id>-wall-windows.json`.
 *
 *   node --import tsx scripts/own-ground/audit-building-fronts.ts --low-sides     # first: the low walls (artifacts/low-floors/walls.json)
 *   node --import tsx scripts/landmarks/low-floor-rows.ts nieuwendammerdijk schellingwouderdijk [--write]
 *   then build-manual-landmarks.ts --only=<the ids it prints>
 *
 * These are the rule's windows, not read off a photo, and each wall says so; a wall read from a panorama (an entry with its `photo`) wins over it.
 */
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { allSpecs } from '../lib/placedFootprints';
import { placedSoup } from './blank-walls';
import { wallWindowsFile, type WallWindowsFile } from './wall-windows';
import { lowFloorRows, type Seen } from '../../src/canalRecall/landmarks/lowFloorRows';
import { fromLocal, GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore';
import { modelBaseOf, modelRise } from '../../src/canalRecall/ownGround/modelBases';
import type { WindowWall } from '../../src/canalRecall/landmarks/wallOpenings';
import { CLASS_CODE } from '../../src/canalRecall/landmarks/blankElevation';

const names = process.argv.slice(2).filter(a => !a.startsWith('--')), write = process.argv.includes('--write'), ROOT = process.cwd();
if (!names.length) throw new Error('give one or more starts of model ids');
type Low = { id: string; at: [number, number]; bearing: number; width: number; ground: number };
const walls = JSON.parse(fs.readFileSync('artifacts/low-floors/walls.json', 'utf8')) as Low[];
const store = new GroundStore(async p => { const b = fs.readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true });
await store.init();
/** How far behind the outline a model's wall may stand (m). */
const WING_M = 7;
/** A window is set on the first surface met from this far out (wallOpenings.ts OUT_M): a wall behind another one gets none (m). */
const SEAT_M = 9.1;
const CELL = 0.2, built: string[] = [];
let houses = 0, count = 0;
for (const spec of allSpecs().filter(s => names.some(n => s.id.startsWith(n)))) {
  const own = new Set((spec.suppressOsmIds ?? []).map(i => String(i).replace('NL.IMBAG.Pand.', ''))), low = walls.filter(w => own.has(w.id));
  if (!low.length) continue;
  const placed = await placedSoup(spec, `public/canal-drive/${spec.modelUrl.replace('./', '')}`);
  if (!placed) continue;
  const { positions: P, indices: I, triClass } = placed.soup, [ax, ay] = toLocal(placed.anchor[0], placed.anchor[1]);
  await store.ensureRelief([ax - 120, ay - 120, ax + 120, ay + 120]);
  let base = Infinity;
  for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) base = Math.min(base, store.surface.ground(ax + dx, ay + dy));
  const added: WindowWall[] = [], doors = new Set<string>();
  const taken: [number, number][] = [];
  for (const w of [...low].sort((a, b) => b.width - a.width)) {
    const [x, y] = toLocal(...w.at), b = w.bearing * Math.PI / 180, out = [Math.sin(b), Math.cos(b)], right = [-Math.cos(b), Math.sin(b)]; // the viewer faces the wall: his right
    /** What stands on a strip of wall round (e, n) metres from the anchor: the surface nearest the viewer, `near` out of the plane. */
    const look = (e: number, n: number, width: number, ground: number, back: number) => {
      const nx = Math.floor(width / CELL), ny = 40, near = new Float32Array(nx * ny).fill(-Infinity), kind = new Uint8Array(nx * ny), shut = new Uint8Array(nx * ny);
      for (let t = 0; t + 2 < I.length; t += 3) {
        const q = [0, 1, 2].map(k => { const i = I[t + k] * 3, de = P[i] - e, dn = -P[i + 2] - n; return [(de * right[0] + dn * right[1] + width / 2) / CELL, (P[i + 1] - ground) / CELL, de * out[0] + dn * out[1]]; });
        if (q.every(p => p[2] < back) || q.every(p => p[2] > SEAT_M) || q.every(p => p[0] < 0) || q.every(p => p[0] > nx) || q.every(p => p[1] < 0) || q.every(p => p[1] > ny)) continue;
        const d = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(d) < 1e-9) continue;
        for (let i = Math.max(0, Math.floor(Math.min(...q.map(p => p[0])))); i < Math.min(nx, Math.ceil(Math.max(...q.map(p => p[0])))); i++) for (let j = Math.max(0, Math.floor(Math.min(...q.map(p => p[1])))); j < Math.min(ny, Math.ceil(Math.max(...q.map(p => p[1])))); j++) {
          const px = i + 0.503 - q[0][0], py = j + 0.507 - q[0][1], u = (px * (q[2][1] - q[0][1]) - py * (q[2][0] - q[0][0])) / d, v = (py * (q[1][0] - q[0][0]) - px * (q[1][1] - q[0][1])) / d;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const depth = q[0][2] + u * (q[1][2] - q[0][2]) + v * (q[2][2] - q[0][2]), k = j * nx + i;
          if (depth > 1.4 && depth < SEAT_M) shut[k] = 1;
          if (depth <= 1.4 && depth >= back && depth > near[k]) { near[k] = depth; kind[k] = triClass[t / 3]; }
        }
      }
      return { nx, ny, near, kind, shut };
    };
    const floorAt = (e: number, n: number) => base + modelRise(modelBaseOf(spec.id), e, n) + ((spec as { groundAltitudeMetres?: number }).groundAltitudeMetres ?? 0);
    // Many builders left the low annexe off: the wall the rider sees is then up to WING_M behind the outline.
    let e = x - ax, n = y - ay, width = w.width, ground = w.ground - floorAt(e, n);
    const first = look(e, n, width, ground, -WING_M), j0 = Math.round(1.9 / CELL), line = Array.from({ length: first.nx }, (_, i) => first.near[j0 * first.nx + i]), plane = line.filter(Number.isFinite).sort((p, q) => q - p)[Math.floor(line.length / 4)];
    if (plane === undefined) continue;
    let from = -1, span: [number, number] = [0, 0];
    for (let i = 0; i <= line.length; i++) { const on = i < line.length && Math.abs(line[i] - plane) < 0.35; if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from > span[1] - span[0]) span = [from, i]; from = -1; } }
    const mid = ((span[0] + span[1]) / 2 - line.length / 2) * CELL;
    e += out[0] * plane + right[0] * mid; n += out[1] * plane + right[1] * mid; width = (span[1] - span[0]) * CELL;
    if (width < 2) continue;
    if (plane < -0.5) ground = store.surface.ground(ax + e + out[0] * 0.6, ay + n + out[1] * 0.6) - floorAt(e, n);
    const s = look(e, n, width, ground, -1), { nx, near, kind, shut } = s;
    const seen: Seen = { nx, ny: s.ny, cellM: CELL, at: (i, j) => near[j * nx + i] === -Infinity ? 'none' : shut[j * nx + i] || Math.abs(near[j * nx + i]) > 0.6 ? 'other' : kind[j * nx + i] === CLASS_CODE.opening ? 'opening' : 'wall' };
    const rows = lowFloorRows(seen, width, ground, !doors.has(w.id)).map(r => { const at = r.at!.filter(m => !taken.some(([p, q]) => Math.hypot(p - e - right[0] * m, q - n - right[1] * m) < 1.2)); return { ...r, at, n: at.length }; }).filter(r => r.n);
    if (process.argv.includes('--show')) { console.log(`${spec.id} ${w.id} bearing ${w.bearing} width ${w.width}, wall ${width.toFixed(1)} m ${(-plane).toFixed(1)} m in, ground ${ground.toFixed(2)}: ${rows.length ? JSON.stringify(rows) : 'nothing'}`); for (let j = 19; j >= 0; j--) console.log(Array.from({ length: nx }, (_, i) => ({ none: ' ', other: '~', opening: '#', wall: '.' })[seen.at(i, j)]).join('')); }
    if (!rows.length) continue;
    for (const r of rows) for (const m of r.at) taken.push([e + right[0] * m, n + right[1] * m]);
    if (rows.some(r => r.kind === 'door')) doors.add(w.id);
    const at = fromLocal(ax + e, ay + n);
    added.push({ at: [+at[0].toFixed(7), +at[1].toFixed(7)], bearing: w.bearing, width: +width.toFixed(2), photo: 'none: rule low-floor-rows.ts', note: `the lower floor at the back of pand ${w.id}, placed by rule under the windows above`, rows });
  }
  if (!added.length) { console.log(`${spec.id}: ${low.length} low walls, nothing to add`); continue; }
  const f = wallWindowsFile(ROOT, spec.id), now: WallWindowsFile = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) as WallWindowsFile : { walls: [] };
  if (now.walls.some(w => w.photo.startsWith('none: rule low-floor'))) { console.log(`${spec.id}: has its rule's rows already (take them out and rebuild to place them again)`); continue; }
  if (write) fs.writeFileSync(f, `{${now.setInOnly || !now.walls.length ? '"setInOnly": true, ' : ''}"walls": [\n  ${[...now.walls, ...added].map(w => JSON.stringify(w)).join(',\n  ')}\n]}\n`);
  built.push(spec.id); houses += new Set(added.map(a => a.note)).size; count += added.reduce((s, a) => s + a.rows.reduce((t, r) => t + r.n, 0), 0);
  console.log(`${spec.id}: ${added.length} of ${low.length} low walls, ${added.reduce((s, a) => s + a.rows.reduce((t, r) => t + r.n, 0), 0)} openings`);
}
console.log(`${built.length} models, ${houses} houses, ${count} openings${write ? '' : ' (nothing written: --write)'}\n--only=${built.join(',')}`);
