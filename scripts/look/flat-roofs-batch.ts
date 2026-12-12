/**
 * Lane blank-walls pass 3, job 2: what `?flatRoofs` changes on two tiles (look/flatRoofs.ts, roofMesh.ts decorateRoof).
 *
 *   node --import tsx scripts/look/flat-roofs-batch.ts [--tiles 8413/5384,8413/5385] [--hash 1500] [--out file.json]
 *
 * Every pand of the tiles is decorated twice on the game's chain (flag off, then on). Pands whose raw tile `roofShape` is
 * 'flat' are meshed both ways (buildFeatureChunk, photo look, walls mode, the tile's streets, profiles and resident
 * context): roof and wall triangles (|normal.y| > 0.5 is roof), wall top, storeys gained at 3.2 m, and whether the
 * pand sits in a wall run of 3 or more (the tile's `wallRun`). The first
 * `--hash` untagged pands (sorted by id) are meshed both ways and their buffers hashed: they must be identical.
 * No writes but `--out`.
 */
import '../world/useBrowserMath.ts';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { wallTopHeightM, type Chunk } from '../../src/canalRecall/threeBuildingMesh.ts';
import { resetFlatRoofs } from '../../src/canalRecall/look/flatRoofs.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const tiles = (opt('--tiles') ?? '8413/5384,8413/5385').split(',');
const hashN = Number(opt('--hash') ?? 1500);
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const boxOf = (f: Feature): [number, number, number, number] => {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};

const session = new PreviewSession('photo');
const profiles = shellProfiles(REPO_ROOT);

function mesh(f: Feature, ctx: BuildingContextIndex<Feature>) {
  const context = ctx.neighbors([f], g => g.properties.id === f.properties.id);
  const ch = buildFeatureChunk([f] as never, 'photo', 'walls', shellStreets(REPO_ROOT, [f] as never), profiles, context as never) as unknown as Chunk;
  let roof = 0, wall = 0;
  const P = ch.positions, I = ch.indices;
  for (let t = 0; t + 2 < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = Math.hypot(nx, ny, nz);
    if (!(n > 0)) continue;
    if (Math.abs(ny / n) > 0.5) roof++; else wall++;
  }
  const h = crypto.createHash('sha1');
  for (const buf of [ch.positions, ch.uvs, ch.layers, ch.tints, ch.accents, ch.indices]) h.update(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength));
  return { roof, wall, hash: h.digest('hex').slice(0, 12) };
}

const decorateAll = (rows: Array<{ raw: Feature }>, on: boolean) => {
  resetFlatRoofs(on);
  return rows.map(r => session.chain.decorate(r.raw) as Feature);
};

type Changed = { id: string; tile: string; heightM: number; offShape: string; offTopM: number; onTopM: number; gainedStoreys: number; street?: boolean;
  roofTris: [number, number]; wallTris: [number, number]; runSize: number; offHash: string; onHash: string };
const changed: Changed[] = [], kept: Array<{ id: string; why: string }> = [];
const untagged: Array<{ id: string; same: boolean; styledSame: boolean; ownSame: boolean }> = [];
for (const tile of tiles) {
  const rows = await session.rows(tile) as unknown as Array<{ raw: Feature }>;
  const off = decorateAll(rows, false), on = decorateAll(rows, true);
  const ctxOff = new BuildingContextIndex(off, boxOf), ctxOn = new BuildingContextIndex(on, boxOf);
  // Run sizes by run seed (look/runDesign.ts), on the off decoration.
  const runSize = new Map<string, number>();
  for (const f of off) { const s = f.properties.wallRun; if (typeof s === 'string' && s) runSize.set(s, (runSize.get(s) ?? 0) + 1); }
  const order = rows.map((r, i) => i).sort((a, b) => String(rows[a].raw.properties.id).localeCompare(String(rows[b].raw.properties.id)));
  for (const i of order) {
    const raw = rows[i].raw.properties as Record<string, unknown>, a = off[i].properties as Record<string, unknown>, b = on[i].properties as Record<string, unknown>;
    const id = short(raw.id);
    const styledSame = JSON.stringify(a) === JSON.stringify(b);
    if (raw.roofShape !== 'flat') {
      if (!styledSame || untagged.length < hashN) {
        const ma = mesh(off[i], ctxOff), mb = mesh(on[i], ctxOn);
        // A differing mesh with identical properties can only come from the neighbours: mesh it again in the off context.
        const own = ma.hash === mb.hash || mesh(on[i], ctxOff).hash === ma.hash;
        untagged.push({ id, same: ma.hash === mb.hash, styledSame, ownSame: own });
      }
      continue;
    }
    if (styledSame) { kept.push({ id, why: a.roofPlanned ? `planned before decorateRoof (${String(a.roofShape)})` : Number(a.roofEavesHeightM) > 0 ? 'stated eaves' : a.facade ? 'dice flat' : 'no facade' }); continue; }
    const ma = mesh(off[i], ctxOff), mb = mesh(on[i], ctxOn);
    const h = Number(raw.height), offTop = wallTopHeightM(a), onTop = wallTopHeightM(b);
    const seed = typeof a.wallRun === 'string' && a.wallRun ? a.wallRun : null;
    changed.push({ id, tile, heightM: h, offShape: String(a.roofShape), offTopM: +offTop.toFixed(2), onTopM: +onTop.toFixed(2), gainedStoreys: +((onTop - offTop) / 3.2).toFixed(2),
      roofTris: [ma.roof, mb.roof], wallTris: [ma.wall, mb.wall], runSize: seed ? runSize.get(seed) ?? 1 : 1, offHash: ma.hash, onHash: mb.hash });
  }
}
const sum = (f: (c: Changed) => number) => changed.reduce((s, c) => s + f(c), 0);
const gain = { ge1: changed.filter(c => c.onTopM - c.offTopM >= 3.2).length, two: changed.filter(c => c.onTopM - c.offTopM >= 6.4).length,
  underHalf: changed.filter(c => c.onTopM - c.offTopM < 1.6).length, storeys: +sum(c => c.gainedStoreys).toFixed(1) };
const byShape: Record<string, number> = {}; for (const c of changed) byShape[c.offShape] = (byShape[c.offShape] ?? 0) + 1;
const keptWhy: Record<string, number> = {}; for (const k of kept) keptWhy[k.why] = (keptWhy[k.why] ?? 0) + 1;
const report = {
  tiles, changed: changed.length, offShapes: byShape, keptTagged: kept.length, keptWhy,
  storeys: { total: gain.storeys, gainOneOrMore: gain.ge1, gainTwoOrMore: gain.two, gainUnderHalf: gain.underHalf },
  roofTris: [sum(c => c.roofTris[0]), sum(c => c.roofTris[1])], wallTris: [sum(c => c.wallTris[0]), sum(c => c.wallTris[1])],
  inRunOf3: changed.filter(c => c.runSize >= 3).length,
  untagged: { meshed: untagged.length, identical: untagged.filter(u => u.same).length, styledDiffer: untagged.filter(u => !u.styledSame).map(u => u.id), meshDiffer: untagged.filter(u => !u.same).map(u => u.id), differOnlyByNeighbours: untagged.filter(u => !u.same && u.ownSame).length },
  rows: changed,
};
const { rows: _rows, ...head } = report;
console.log(JSON.stringify(head, null, 1));
const out = opt('--out'); if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
