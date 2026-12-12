/**
 * Lane blank-walls pass 3, job 3: what `?annexes` changes on two tiles (look/annexes.ts, threeBuildingFeatures.ts
 * buildFeatureChunk / annexDressed).
 *
 *   node --import tsx scripts/look/annexes-batch.ts [--tiles 8413/5384,8413/5385] [--out file.json] [--mode walls]
 *
 * Each tile is one chunk of all its styled pands (the other tile as context, the tile's streets and profiles), built
 * with the flag off and on. Per pand range: a hash of its vertex data; the pands whose range differs are the changed
 * annexes (their host, wall colour before and after, triangles). Prints the whole-chunk hash off, so a run with the
 * change stashed proves off is byte-identical.
 */
import '../world/useBrowserMath.ts';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import type { Chunk } from '../../src/canalRecall/threeBuildingMesh.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const tiles = (opt('--tiles') ?? '8413/5384,8413/5385').split(',');
const mode = (opt('--mode') ?? 'walls') as 'walls';
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const setFlag = async (on: boolean) => { try { (await import('../../src/canalRecall/look/annexes.ts')).resetAnnexes(on); } catch { /* stashed: no flag */ } };

const session = new PreviewSession('photo');
const profiles = shellProfiles(REPO_ROOT);
const rowsBy = new Map<string, Feature[]>();
for (const t of tiles) rowsBy.set(t, (await session.rows(t) as unknown as Array<{ styled: Feature }>).map(r => r.styled));

type Range = { id: string; start: number; count: number };
function perRange(ch: Chunk): Map<string, { hash: string; tris: number; tint: string }> {
  // Ranges are vertex ranges; a pand's triangles are the ones whose first vertex falls in its range.
  const out = new Map<string, { hash: string; tris: number; tint: string }>();
  const ranges = (ch as unknown as { ranges: Range[] }).ranges;
  const owner = new Int32Array(ch.positions.length / 3).fill(-1);
  ranges.forEach((r, k) => owner.fill(k, r.start, r.start + r.count));
  const tris = new Array(ranges.length).fill(0);
  for (let t = 0; t + 2 < ch.indices.length; t += 3) { const k = owner[ch.indices[t]]; if (k >= 0) tris[k]++; }
  ranges.forEach((r, k) => {
    const h = crypto.createHash('sha1'), v0 = r.start, n = r.count;
    h.update(Buffer.from(ch.positions.buffer, ch.positions.byteOffset + v0 * 12, n * 12));
    h.update(Buffer.from(ch.uvs.buffer, ch.uvs.byteOffset + v0 * 8, n * 8));
    h.update(Buffer.from(ch.layers.buffer, ch.layers.byteOffset + v0, n));
    h.update(Buffer.from(ch.tints.buffer, ch.tints.byteOffset + v0 * 4, n * 4));
    const t = n ? Array.from(ch.tints.subarray(v0 * 4, v0 * 4 + 3)).map(v => v.toString(16).padStart(2, '0')).join('') : '';
    const prev = out.get(short(r.id));
    out.set(short(r.id), { hash: (prev?.hash ?? '') + h.digest('hex').slice(0, 10), tris: (prev?.tris ?? 0) + tris[k], tint: prev?.tint ?? t });
  });
  return out;
}
const whole = (ch: Chunk) => { const h = crypto.createHash('sha1'); for (const b of [ch.positions, ch.uvs, ch.layers, ch.tints, ch.accents, ch.indices]) h.update(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); return h.digest('hex').slice(0, 16); };

const changed: Array<Record<string, unknown>> = [];
const hashes: Record<string, string> = {};
let trisOff = 0, trisOn = 0, same = 0;
for (const t of tiles) {
  const feats = rowsBy.get(t)!, context = tiles.filter(x => x !== t).flatMap(x => rowsBy.get(x)!);
  const streets = shellStreets(REPO_ROOT, feats as never);
  await setFlag(false);
  const off = buildFeatureChunk(feats as never, 'photo', mode, streets, profiles, context as never) as unknown as Chunk;
  hashes[`${t}:off`] = whole(off);
  if (argv.includes('--off-only')) continue;
  await setFlag(true);
  const on = buildFeatureChunk(feats as never, 'photo', mode, streets, profiles, context as never) as unknown as Chunk;
  await setFlag(false);
  hashes[`${t}:on`] = whole(on);
  const a = perRange(off), b = perRange(on);
  for (const id of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(id), y = b.get(id);
    if (x && y && x.hash === y.hash) { same++; continue; }
    trisOff += x?.tris ?? 0; trisOn += y?.tris ?? 0;
    changed.push({ id, tile: t, trisOff: x?.tris ?? 0, trisOn: y?.tris ?? 0, tintOff: x?.tint, tintOn: y?.tint });
  }
}
const report = { tiles, mode, hashes, changed: changed.length, identical: same, trisOff, trisOn, rows: changed };
const { rows: _r, ...head } = report;
console.log(JSON.stringify(head, null, 1));
const out = opt('--out'); if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
