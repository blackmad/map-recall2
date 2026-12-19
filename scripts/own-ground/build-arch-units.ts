// The road-side units of a brick-arch viaduct (src/canalRecall/archUnits.json, read by archUnits.ts): each unit's bay on
// the viaduct's drawn face, from the vaults the ground cells draw (railBridge.ts) and the units' BAG outlines
// (rail-infra-buildings.json `infill`). Rerun after the arches' plan moves; `--check` only compares.
//   node --import tsx scripts/own-ground/build-arch-units.ts [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RAIL_BRIDGE_COLOURS } from '../../src/canalRecall/ownGround/railBridge.ts';
import { ARCH_UNIT_SPAN_M, type ArchUnitRow } from '../../src/canalRecall/archUnits.ts';

type V = [number, number];
const ROOT = 'public/data/extracts/amsterdam', OUT = 'src/canalRecall/archUnits.json';
/** De Bogen's cells and building tiles. The outward side of the street row: toward the Haarlemmer Houttuinen (south-west). */
const CELLS = ['-2_1', '-1_1'], TILES = ['8414/5382', '8414/5383', '8413/5382', '8413/5383'], STREET: V = [-0.671, -0.741];
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/** The vaults' edges in plan (triangles in the vault colour). */
async function vaultEdges(): Promise<[V, V][]> {
  const out: [V, V][] = [], C = RAIL_BRIDGE_COLOURS.archShadow;
  for (const key of CELLS) {
    const store = new GroundStore(read, { parks: true, roads: true, rails: true } as never); await store.init();
    const m = (buildCell(await store.cellInput(key, 0)).layers as Record<string, { positions: ArrayLike<number>; colors?: ArrayLike<number>; indices: ArrayLike<number> }>).deckBody;
    for (let t = 0; t < m.indices.length; t += 3) {
      const v = [0, 1, 2].map(q => m.indices[t + q]);
      if (!v.every(i => C.every((c, j) => Math.abs(m.colors![i * 3 + j] - c) < 0.006))) continue;
      const p = v.map(i => [m.positions[i * 3], m.positions[i * 3 + 1]] as V);
      out.push([p[0], p[1]], [p[1], p[2]], [p[0], p[2]]);
    }
  }
  return out.filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.2);
}

async function main(): Promise<void> {
  const infill = JSON.parse(readFileSync(join(ROOT, 'rail-infra-buildings.json'), 'utf8')).infill as Record<string, number>;
  const rings = new Map<string, V[]>();
  for (const t of TILES) {
    let tile: Buffer; try { tile = readFileSync(join(ROOT, 'building-tiles/14', `${t}.geojson.gz`)); } catch { continue; }
    for (const f of JSON.parse(gunzipSync(tile).toString()).features) {
      const id = String(f.properties?.id); if (!(id in infill)) continue;
      const r = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]) as V[];
      rings.set(id, r.slice(0, -1).map(([lng, lat]) => toLocal(lng, lat) as V));
    }
  }
  const edges = await vaultEdges();
  const bays: { id: string; a: V; b: V; u: V; proud: number }[] = [], skipped: string[] = [];
  for (const [id, ring] of rings) {
    // The viaduct's direction here: the vault edge along the track nearest the outline's street-most point.
    const tip = ring.reduce((m, p) => (p[0] * STREET[0] + p[1] * STREET[1] > m[0] * STREET[0] + m[1] * STREET[1] ? p : m));
    let near: { d: number; u: V; p: V } | null = null;
    for (const [p, q] of edges) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), u: V = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
      if (Math.abs(u[0] * STREET[0] + u[1] * STREET[1]) > 0.45) continue;
      const s = Math.max(0, Math.min(L, (tip[0] - p[0]) * u[0] + (tip[1] - p[1]) * u[1])), d = Math.hypot(p[0] + u[0] * s - tip[0], p[1] + u[1] * s - tip[1]);
      if (d < 4 && (!near || d < near.d - 1e-6)) near = { d, u, p };
    }
    if (!near) { skipped.push(`${id}: no arch face within 4 m`); continue; }
    // Along the wall left to right seen from the street, so that n = (u.y, -u.x) points to the street.
    let u = near.u; if (u[1] * STREET[0] - u[0] * STREET[1] < 0) u = [-u[0], -u[1]];
    const n: V = [u[1], -u[0]], dep = (p: V) => p[0] * n[0] + p[1] * n[1], al = (p: V) => p[0] * u[0] + p[1] * u[1];
    const front = Math.max(...ring.map(dep)), tips = ring.filter(p => dep(p) > front - 1.6).map(al), s0 = Math.min(...tips), s1 = Math.max(...tips), mid = (s0 + s1) / 2;
    if (s1 - s0 < ARCH_UNIT_SPAN_M[0] || s1 - s0 > ARCH_UNIT_SPAN_M[1]) { skipped.push(`${id}: ${(s1 - s0).toFixed(1)} m front, not one bay`); continue; }
    // The face: the outermost vault edge across the unit's middle.
    let face = -Infinity;
    for (const [p, q] of edges) {
      const a = al(p), b = al(q); if (Math.abs(b - a) < 0.15 || mid < Math.min(a, b) - 2.5 || mid > Math.max(a, b) + 2.5) continue;
      const d = dep(p) + (dep(q) - dep(p)) * Math.max(0, Math.min(1, (mid - a) / (b - a)));
      if (Math.abs(d - front) < 2) face = Math.max(face, d);
    }
    if (!Number.isFinite(face)) { skipped.push(`${id}: no arch face beside its front`); continue; }
    const at = (s: number): V => [u[0] * s + n[0] * face, u[1] * s + n[1] * face];
    bays.push({ id, a: at(s0), b: at(s1), u, proud: front - face });
  }
  // Neighbours' piers: two bays less than 1.8 m apart meet in the middle (no slit); a row's end (a passage) keeps 0.35 m.
  const rows: Record<string, ArchUnitRow> = {};
  const r2 = (v: number) => Math.round(v * 100) / 100;
  for (const q of bays) {
    const gap = (from: V, dir: 1 | -1, other: 'a' | 'b') => Math.min(...bays.filter(o => o !== q).map(o => { const d: V = [o[other][0] - from[0], o[other][1] - from[1]], s = (d[0] * q.u[0] + d[1] * q.u[1]) * dir; return s > -0.3 && Math.hypot(...d) < 1.8 ? Math.max(0, Math.hypot(...d)) : Infinity; }));
    const g0 = gap(q.a, -1, 'b'), g1 = gap(q.b, 1, 'a');
    rows[q.id] = { a: q.a.map(r2) as V, b: q.b.map(r2) as V, left: Number.isFinite(g0) ? r2(g0 / 2) : null, right: Number.isFinite(g1) ? r2(g1 / 2) : null, proudM: r2(q.proud) };
  }
  const ids = Object.keys(rows).sort(), text = `{\n${ids.map(k => ` ${JSON.stringify(k)}: ${JSON.stringify(rows[k])}`).join(',\n')}\n}\n`;
  console.log(`${ids.length} units set in their arch; ${skipped.length} of ${rings.size} registered units left as they are:`); for (const s of skipped.sort()) console.log('  ', s);
  if (process.argv.includes('--check')) { const same = readFileSync(OUT, 'utf8') === text; console.log(same ? 'archUnits.json is current' : 'archUnits.json is STALE: rerun without --check'); process.exit(same ? 0 : 1); }
  writeFileSync(OUT, text);
}
await main();
