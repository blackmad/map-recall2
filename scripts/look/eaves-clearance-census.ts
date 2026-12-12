/**
 * Census of the top-storey window heads against the band in front of the wall's top (lane F, depth round 2026-12-11;
 * Eerste Helmersstraat 174 0363100012160800, Jan Pieter Heijestraat 190 0363100012149625).
 *
 * Per pand on the game's path (buildFeatureChunk, photo look, the tile's streets/profiles/context): every street wall's
 * storey grid (layoutProbe), its top-storey head z (the upper openings' head fraction), and the lowest point of the
 * roof's eaves (walls chunk: roof/trim parts in front of the wall) and of the crown extras the wall drew (their
 * builders' depth below the wall top). Also prints, for party-wall neighbours of one height and style, how far their storey lines disagree, and writes
 * per-pand fingerprints (grid per run, extras triangles, wall colour) so a before/after pair can be diffed.
 *
 *   node --import tsx scripts/look/eaves-clearance-census.ts --pands 0363100012160800,0363100012149625
 *   node --import tsx scripts/look/eaves-clearance-census.ts --tiles 20 [--per-tile 250] [--json out.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import { EXTRACT, type Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import * as mesher from '../../src/canalRecall/threeBuildingMesh.ts';
import type { Chunk } from '../../src/canalRecall/threeBuildingMesh.ts';
// A namespace import so the census also runs on an older mesher (the base of a before/after pair) without windowlessProbe.
const { layoutProbe } = mesher;
const windowlessProbe: { sink?: (id: string, lenM: number, street: boolean) => void } = (mesher as { windowlessProbe?: never }).windowlessProbe ?? {};
import { extraUsage } from '../../src/canalRecall/facadeExtras.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const CLS = ['other', 'wall', 'roof', 'lid', 'trim', 'cornice', 'frontage', 'extrasStrip', 'extrasBox', 'extrasOther', 'shell'];
const boxOf = (f: Feature) => { const b = [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
/** The crown extras' depth below the wall top (facadeExtras.ts / facadeOrnaments.ts builders), metres. */
const CROWN_DROP: Record<string, number> = { 'kroonlijst': 0.7, 'console-cornice': 0.52, 'cornice-brackets': 0.67, 'corbel-roofline': 0.62, 'white-fascia': 0.42, 'gutter': 0.12 };
const crownBottom = (top: number, used: readonly string[]) => { const d = Math.max(-1, ...used.map(u => CROWN_DROP[u] ?? -1)); return d < 0 ? null : top - d; };
const short = (id: unknown) => String(id).replace(/^.*\./, '');

type Face = { x0: number; y0: number; ux: number; uy: number; len: number; nx: number; ny: number };
type WallRow = { len: number; top: number; head: number; eaves: number | null; crown: number | null; crownIds: string[] };
type PandRow = { /** Per extras component (crown group prefixed `crown:`): an order-free hash of its triangles. */ extrasById: Record<string, number>;
  /** The walls chunk's wall-class looks: sorted layer:r,g,b of every wall piece. */ wallLook: string; windowless: number[]; id: string; tile: string; style: string; heightM: number; wallHex: string; grids: string[]; storeyLines: number[] | null; walls: WallRow[]; extrasTris: number; wallsTris: number; extrasHash: number };

/** The lowest z of parts of `ch` in front of face e (2 cm to 1 m out, spanning its length) above zMin. */
function lowestInFront(ch: Chunk, e: Face, zMin: number, cls: ReadonlySet<string>): number | null {
  const { ux, uy } = e;
  let low = Infinity;
  for (let t = 0; t < ch.indices.length; t += 3) {
    const vs = [ch.indices[t], ch.indices[t + 1], ch.indices[t + 2]];
    if (!cls.has(CLS[ch.thin?.[vs[0] * 2 + 1] ?? 0])) continue;
    let a0 = Infinity, a1 = -Infinity, z = Infinity;
    for (const v of vs) {
      const dx = ch.positions[v * 3] - e.x0, dy = ch.positions[v * 3 + 1] - e.y0, pz = ch.positions[v * 3 + 2];
      const out = dx * e.nx + dy * e.ny, along = dx * ux + dy * uy;
      a0 = Math.min(a0, along); a1 = Math.max(a1, along);
      if (out >= 0.02 && out <= 1.0 && pz >= zMin) z = Math.min(z, pz);
    }
    if (a1 > 0.05 && a0 < e.len - 0.05 && z < low) low = z;
  }
  return Number.isFinite(low) ? low : null;
}

function hashChunk(ch: Chunk): number {
  let h = 2166136261;
  for (let i = 0; i < ch.positions.length; i++) { h ^= Math.round(ch.positions[i] * 1000); h = Math.imul(h, 16777619); }
  for (let i = 0; i < (ch.colors?.length ?? 0); i++) { h ^= ch.colors![i]; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function censusPand(tile: string, f: Feature, ctx: BuildingContextIndex<Feature>): PandRow | null {
  const b = meshBuildingFor(f, 'photo');
  if (!b) return null;
  const context = ctx.neighbors([f], g => g.properties.id === f.properties.id);
  const streets = shellStreets(REPO_ROOT, [f]), profiles = shellProfiles(REPO_ROOT);
  const runs: Array<{ storeys: number; groundM: number; storeyM: number; bays: number; street: boolean; lengthM: number; base: number }> = [];
  layoutProbe.sink = (_id, r) => runs.push(r as never);
  const windowless: number[] = []; windowlessProbe.sink = (_id, len) => windowless.push(+len.toFixed(2));
  // Copied: the next build may reuse the chunk's buffers.
  const w0 = buildFeatureChunk([f], 'photo', 'walls', streets, profiles, context);
  const w = { ...w0, positions: Float32Array.from(w0.positions), indices: Uint32Array.from(w0.indices), thin: w0.thin ? Uint8Array.from(w0.thin) : undefined, layers: Uint8Array.from(w0.layers), tints: Uint8Array.from(w0.tints) } as unknown as Chunk;
  layoutProbe.sink = undefined; windowlessProbe.sink = undefined;
  const faces: Array<{ e: Face; top: number; storeys: number; storeyM: number; groundM: number; base: number; used: readonly string[] }> = [];
  extraUsage.record = (c, used) => { const cc = c as unknown as { streetSide?: boolean; f: Face; top: number; base: number; layout: { storeys: number; storeyM: number; groundM: number } }; if (cc.streetSide && cc.f.len > 2 && cc.layout.storeys > 0) faces.push({ e: cc.f, top: cc.top, base: cc.base, storeys: cc.layout.storeys, storeyM: cc.layout.storeyM, groundM: cc.layout.groundM, used }); };
  const extrasById: Record<string, number> = {};
  extraUsage.built = (id, group, tris) => {
    const k = group === 'crown' ? `crown:${id}` : id;
    let h = extrasById[k] ?? 0;
    for (const t of tris) { let th = 2166136261; for (const p of t.p) for (const c of p) { th ^= Math.round(c * 1000); th = Math.imul(th, 16777619); } for (let i = 0; i < t.hex.length; i++) { th ^= t.hex.charCodeAt(i); th = Math.imul(th, 16777619); } h = (h + (th >>> 0)) >>> 0; }
    extrasById[k] = h;
  };
  const x = buildFeatureChunk([f], 'photo', 'extras', streets, profiles, context);
  extraUsage.record = null; extraUsage.built = null;
  const looks = new Set<string>();
  for (let v = 0; v < w.vertexCount; v++) if ((w.thin?.[v * 2 + 1] ?? 1) === 1) looks.add(`${w.layers[v]}:${w.tints[v * 4]},${w.tints[v * 4 + 1]},${w.tints[v * 4 + 2]}`);
  const headFrac = b.openings?.upper?.head ?? 0.842;
  const walls: WallRow[] = faces.map(({ e, top, base, storeys, storeyM, groundM, used }) => {
    const gridTop = base + groundM + storeys * storeyM, head = gridTop - storeyM * (1 - headFrac);
    return { len: e.len, top, head, eaves: lowestInFront(w, e, head - 1.5, new Set(['roof', 'trim'])), crown: crownBottom(top, used), crownIds: used.filter(u => u in CROWN_DROP) };
  });
  const street = runs.filter(r => r.street && r.storeys > 0);
  const main = street.sort((a, b2) => b2.lengthM - a.lengthM)[0];
  const storeyLines = main ? [main.base + main.groundM, ...Array.from({ length: main.storeys }, (_, k) => main.base + main.groundM + (k + 1) * main.storeyM)] : null;
  return { extrasById, wallLook: [...looks].sort().join(' '), windowless, id: short(f.properties.id), tile, style: b.style, heightM: b.heightM, wallHex: b.wallHex, grids: runs.map(r => `${r.storeys}x${r.bays}@${r.storeyM.toFixed(3)}/${r.groundM.toFixed(3)}`), storeyLines, walls, extrasTris: x.indices.length / 3, wallsTris: w.indices.length / 3, extrasHash: hashChunk(x) };
}

/** Pairs of pands sharing a party wall (an edge of one lying on an edge of the other, over 1 m). */
function partyPairs(fs2: readonly Feature[]): Array<[string, string]> {
  const segs = new Map<string, Array<[number, number, number, number]>>();
  for (const f of fs2) { const ring = asPolygons(f.geometry)[0]?.[0] ?? []; segs.set(short(f.properties.id), ring.slice(0, -1).map((p, i) => [p[0], p[1], ring[i + 1][0], ring[i + 1][1]])); }
  const ids = [...segs.keys()], boxes = new Map(fs2.map(f => [short(f.properties.id), boxOf(f)]));
  const out: Array<[string, string]> = [];
  const kx = 111320 * Math.cos(52.37 * Math.PI / 180), ky = 110540;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = boxes.get(ids[i])!, B = boxes.get(ids[j])!;
    if (A[0] > B[2] + 1e-5 || B[0] > A[2] + 1e-5 || A[1] > B[3] + 1e-5 || B[1] > A[3] + 1e-5) continue;
    let shared = 0;
    for (const s of segs.get(ids[i])!) for (const t of segs.get(ids[j])!) {
      const ax = (s[2] - s[0]) * kx, ay = (s[3] - s[1]) * ky, L = Math.hypot(ax, ay); if (L < 0.5) continue;
      const ux = ax / L, uy = ay / L, d = (px: number, py: number) => [((px - s[0]) * kx) * ux + ((py - s[1]) * ky) * uy, -((px - s[0]) * kx) * uy + ((py - s[1]) * ky) * ux];
      const [p0, o0] = d(t[0], t[1]), [p1, o1] = d(t[2], t[3]);
      if (Math.abs(o0) > 0.1 || Math.abs(o1) > 0.1) continue;
      shared += Math.max(0, Math.min(L, Math.max(p0, p1)) - Math.max(0, Math.min(p0, p1)));
    }
    if (shared > 1) out.push([ids[i], ids[j]]);
  }
  return out;
}

const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
async function main(): Promise<void> {
  const session = new PreviewSession('photo');
  const results: PandRow[] = [];
  let pairsChecked = 0, pairsOff = 0;
  const pairNotes: string[] = [];
  const runTile = async (tile: string, pick?: (f: Feature) => boolean, perTile = Infinity) => {
    const rows = await session.rows(tile), styled = rows.map(r => r.styled as Feature);
    const ctx = new BuildingContextIndex(styled, boxOf);
    const mine: PandRow[] = [];
    for (const f of styled) {
      if (mine.length >= perTile) break;
      if (pick && !pick(f)) continue;
      try { const r = censusPand(tile, f, ctx); if (r) mine.push(r); } catch (e) { console.log(`${short(f.properties.id)}: ${(e as Error).message}`); }
    }
    results.push(...mine);
    const byId = new Map(mine.map(r => [r.id, r]));
    for (const [a, b] of partyPairs(styled.filter(f => byId.has(short(f.properties.id))))) {
      const A = byId.get(a)!, B = byId.get(b)!;
      if (A.style !== B.style || Math.abs(A.heightM - B.heightM) > 0.1 || !A.storeyLines || !B.storeyLines || A.storeyLines.length !== B.storeyLines.length) continue;
      pairsChecked++;
      const off = Math.max(...A.storeyLines.map((z, k) => Math.abs(z - B.storeyLines![k])));
      if (off > 0.05) { pairsOff++; if (pairNotes.length < 40) pairNotes.push(`${a}|${b} ${(off * 100).toFixed(0)} cm`); }
    }
  };
  const ids = opt('--pands')?.split(',');
  if (ids) {
    for (const id of ids) await runTile(session.tileOf(id), f => short(f.properties.id) === id);
  } else {
    const root = path.join(EXTRACT, 'building-tiles/14');
    const all = fs.readdirSync(root).flatMap(x => fs.readdirSync(path.join(root, x)).map(y => `${x}/${y.split(".")[0]}`)).sort();
    const want = Number(opt('--tiles') ?? 20), perTile = Number(opt('--per-tile') ?? 250);
    const tiles = opt('--tile-list')?.split(',') ?? all.filter((_, i) => i % Math.max(1, Math.floor(all.length / want)) === 0).slice(0, want);
    for (const t of tiles) { await runTile(t, undefined, perTile); console.log(`${t}: ${results.filter(r => r.tile === t).length} pands`); }
  }
  const walls = results.flatMap(r => r.walls.map(w => ({ ...w, id: r.id })));
  const clr = (k: 'eaves' | 'crown') => walls.filter(w => w[k] != null).map(w => ({ id: w.id, c: w[k]! - w.head, ids: w.crownIds }));
  for (const k of ['eaves', 'crown'] as const) {
    const xs = clr(k), cs = xs.map(x => x.c);
    console.log(`${k}: ${xs.length} street walls with a ${k} band in front; head clearance p10 ${(q(cs, 0.1) * 100).toFixed(0)} cm, median ${(q(cs, 0.5) * 100).toFixed(0)} cm; under 0: ${cs.filter(c => c < 0).length} walls in ${new Set(xs.filter(x => x.c < 0).map(x => x.id)).size} pands; under 10 cm: ${cs.filter(c => c < 0.1).length}`);
  }
  { const w = results.filter(r => r.windowless.length); console.log(`facets too narrow for a window that drew plain wall: ${w.reduce((n, r) => n + r.windowless.length, 0)} in ${w.length} pands (median ${q(w.flatMap(r => r.windowless), 0.5).toFixed(2)} m)`); }
  console.log(`party-wall pairs of one height and style: ${pairsChecked}; storey lines more than 5 cm apart: ${pairsOff}`);
  if (ids) for (const r of results) console.log(r.id, r.grids.join(' '), JSON.stringify(r.walls.map(w => ({ len: +w.len.toFixed(1), head: +w.head.toFixed(2), eaves: w.eaves && +w.eaves.toFixed(2), crown: w.crown && +w.crown.toFixed(2), ids: w.crownIds }))));
  const out = opt('--json');
  if (out) fs.writeFileSync(out, JSON.stringify({ results, pairNotes }, null, 0));
}
await main();
