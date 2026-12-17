// Bulk crossing records for the viaduct census (lane 0-B2, 2026-12-17): one auto-drafted record per census viaduct,
// checked against its sources and the check:viaducts criteria, promoted to data/crossings/viaducts-auto.json when
// every check passes (`review: { by: 'auto', checks, at }`), sent to the reader (an Opus or human look at the
// orthophoto and a panorama, data/crossings/review/viaducts.json) when any fails.
//
//   node --import tsx scripts/crossings/auto.ts [--ride-only] [--limit n] [--only <census id,…>] [--write]
//
// See HELP. Sources are scripts/crossings/sources.ts (cached under artifacts/crossings/raw; fetched per cluster of
// nearby viaducts, never per item).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping';
import { GroundStore, fromLocal, toLocal, waterTest } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import { insideRing, validateFile, type Carries, type CrossingFile, type CrossingKind, type CrossingRecord, type LngLat } from '../../src/canalRecall/ownGround/crossings.ts';
import { AUTHORED } from '../../src/canalRecall/ownGround/crossingFiles.ts';
import { RAIL_VIADUCTS } from '../../src/canalRecall/ownGround/railViaducts.ts';
import { ahn, ahnMedian, bgt, RAW, type AhnSampler, type BgtFeature } from './sources.ts';
import { APPROACH_M, featurePolys, groundAt, streetsUnder, type StreetsUnderResult } from './streetsUnder.ts';
import { VIADUCT_LIMITS } from '../../src/canalRecall/ownGround/viaductCheck.ts';

export const HELP = `crossings:auto — draft, check and (with --write) register a crossing record for every census viaduct.

  node --import tsx scripts/crossings/auto.ts [--within km] [--ride-only] [--limit n] [--only id,id] [--write] [--census <json>]

Rows go nearest the Dam (52.3731, 4.8926) first; --within stops at a ring (1, 2, 3, 5 … km), so a run leaves
"everything within N km" complete. The report counts each ring.

Input: the census rows (artifacts/ground-audit/viaduct-census.json, scripts/own-ground/viaduct-census.ts); the
viaducts' geometry is rebuilt here the census's way (bridge pieces chained end to end, the dry ones kept, parallel
chains merged), matched to the rows by id. Rows already registered, and rows whose deck meets a record, are skipped.

Per viaduct: BGT overbruggingsdeel decks under the way's dry stretch (clipped to the way's corridor), AHN4 dsm on the
deck (deck top) and on the approaches (grade sides), AHN4 dtm on each street passing under, clear of the deck (street
under; nothing under: the lower quartile of the ground 10-25 m to the sides). Checks (CHECKS below): the survey deck
covers the way, the way runs on it, the AHN gap is a deck's, the approaches meet it, the deck is over land, and the
check:viaducts criteria computed from the record (saddle after the floor cap, clearance, end step).

Output: artifacts/crossings/auto/report.json (every row: measures, checks, verdict) and, with --write,
data/crossings/viaducts-auto.json (the passes; then compose --runtime). Fetches are counted per source.`;

const args = process.argv.slice(2);
const argOf = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const NO_SU = args.includes('--no-streets-under');
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const TODAY = '2026-12-17';

// --- thresholds (the checks; check:viaducts criteria where it has one) ----------------------------------------------
/** Share of the way's dry stations inside a BGT deck. */
export const MIN_BGT_COVER = 0.7;
/** Share of the dry stations on the deck whose AHN dsm is within ON_DECK_M of the deck top: the way runs on it. */
export const MIN_ON_DECK = 0.8, ON_DECK_M = 1.0;
/**
 * check:viaducts' limits (viaductCheck.ts VIADUCT_LIMITS), applied here to the sources before a record exists: the
 * clearance under the deck where a street passes (deck top − depth − street), and the saddle after the floor cap
 * (every street under within saddleM of the record's one street level). check:viaducts itself then measures the built
 * cells of every registered record (npm run check:viaducts).
 */
export const MIN_CLEARANCE_M = VIADUCT_LIMITS.clearanceM, MAX_SADDLE_M = VIADUCT_LIMITS.saddleM;
/**
 * check:viaducts' end step (VIADUCT_LIMITS.endStepM) is 0.05 m on the drawn ground; measured on AHN dsm (5 cm noise, a ramp's grade over the
 * 4 m between the samples) the same step cannot be told from noise below 0.25 m.
 */
export const MAX_END_STEP_M = 0.25;
/** The approaches (AHN dsm 4 m past each deck end) within this of the deck top: the deck ends where the way meets grade. */
export const MAX_GRADE_SIDE_M = 1.5;
/** At most this share of the deck over water (a canal bridge is not a viaduct). */
export const MAX_WET = 0.25;
/** A deck with less than this under it (soffit − street) and water within CANAL_WATER_M is a canal bridge, not a viaduct. */
export const CANAL_CLEAR_M = 1.5, CANAL_WATER_M = 30;
/** At least this share of the way's dry stretch over BGT waterdeel: a bridge over water, not a viaduct. */
export const MIN_BGT_WATER = 0.3;
/** No BGT deck and the way's dsm within this of the ground beside it: the way is at grade (a `none` record). */
export /** Layered steps: an end within this of a deck ring meets the deck; the top within STEPS_ANCHOR_M of the deck top
 *  or a grade side. A layered way within LAYER_NEAR_M of a ring is cross-checked: on the deck within LAYER_LEVEL_M of
 *  its top, else rising LAYER_RISE_M toward it. */
const STEPS_NEAR_M = 4, STEPS_ANCHOR_M = 0.6, LAYER_NEAR_M = 15, LAYER_LEVEL_M = 1, LAYER_RISE_M = 0.3;
const AT_GRADE_M = 0.6;

const STEP_M = 2, MERGE_M = 15;
type P = Vec2;
const ROADS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'busway', 'pedestrian', 'cycleway', 'footway', 'path', 'bridleway', 'track', 'steps']);
const HALF: Record<string, number> = { motorway: 6, motorway_link: 4, trunk: 6, trunk_link: 4, primary: 5, primary_link: 4, secondary: 4.5, secondary_link: 3.5, tertiary: 4, tertiary_link: 3, unclassified: 3, residential: 3, living_street: 3, service: 2.5, busway: 3.5, pedestrian: 3, cycleway: 1.5, footway: 1.2, path: 1.2, bridleway: 1.2, track: 2, steps: 1, rail: 2, light_rail: 2, subway: 2, tram: 1.5, narrow_gauge: 1.5 };
const carriesOf = (hw: string | undefined, rw: string | undefined): Carries => {
  if (rw) return rw === 'subway' ? 'metro' : rw === 'tram' ? 'tram' : rw === 'light_rail' ? 'metro' : 'rail';
  if (hw === 'motorway' || hw === 'motorway_link' || hw === 'trunk' || hw === 'trunk_link') return 'motorway';
  if (hw === 'cycleway') return 'cycle';
  if (hw === 'footway' || hw === 'path' || hw === 'steps' || hw === 'pedestrian' || hw === 'bridleway') return 'foot';
  return 'road';
};
const isRail = (c: Carries) => c === 'rail' || c === 'metro' || c === 'tram';
const DEPTH = (c: Carries) => (isRail(c) ? 1.1 : c === 'motorway' ? 1.5 : 0.9);

interface Station { x: number; y: number; s: number; ux: number; uy: number }
interface Piece { ids: string[]; name: string; tag: string; carries: Carries; half: number; points: P[] }
interface Member { c: Piece; st: Station[]; wet: boolean[] }
/** A way near the decks. `layer`: its OSM layer when not 0 on a non-bridge, non-tunnel way (the layer cross-check);
 *  `steps`: highway=steps with a layer (the steps anchor); `extra`: only for those checks, never a street under. */
interface Under { pts: P[]; what: string; id: string; half: number; rail: boolean; tunnel?: boolean; layer?: number; steps?: boolean; extra?: boolean; bb: [number, number, number, number] }
export interface Viaduct { id: string; members: Member[] }

function stations(pts: P[], step = STEP_M): Station[] {
  const out: Station[] = []; let a = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1e-6) continue;
    for (let d = (Math.ceil(a / step) * step) - a; d < l; d += step) out.push({ x: ax + (bx - ax) * d / l, y: ay + (by - ay) * d / l, s: a + d, ux: (bx - ax) / l, uy: (by - ay) / l });
    a += l;
  }
  const e = pts[pts.length - 1], p = pts[pts.length - 2] ?? e, l = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1;
  out.push({ x: e[0], y: e[1], s: a, ux: (e[0] - p[0]) / l, uy: (e[1] - p[1]) / l });
  return out;
}
const segX = (a: P, b: P, c: P, d: P): [number, number, number] | null => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, t] : null;
};
const ringBox = (r: readonly P[]): [number, number, number, number] => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const median = (xs: number[]) => { const a = xs.filter(v => Number.isFinite(v)).sort((p, q) => p - q), n = a.length; return !n ? NaN : n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const quant = (xs: number[], f: number) => { const a = xs.filter(v => Number.isFinite(v)).sort((p, q) => p - q); return a.length ? a[Math.min(a.length - 1, Math.floor(f * a.length))] : NaN; };
const r2 = (v: number) => Math.round(v * 100) / 100;
const ll = (p: P): LngLat => { const q = fromLocal(p[0], p[1]); return [+q[0].toFixed(7), +q[1].toFixed(7)]; };
const ringArea = (r: P[]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
function hull(pts: P[]): P[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P[] = [], hi: P[] = [];
  for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of s.reverse()) { while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
const grow = (r: P[], m: number) => hull(r.flatMap(p => Array.from({ length: 8 }, (_, k) => [p[0] + Math.cos(k * Math.PI / 4) * m, p[1] + Math.sin(k * Math.PI / 4) * m] as P)));
/** A corridor polygon of half width `w` along the given station runs (quads unioned). */
function corridor(runs: Station[][], w: number): MultiPolygon {
  const quads: Polygon[] = [];
  // Every 5th station (10 m quads, each 3 m longer at both ends so a bend leaves no gap): the union stays cheap.
  for (const full of runs) { const run = full.filter((_, i) => i % 5 === 0 || i === full.length - 1); for (let i = 0; i + 1 < run.length; i++) {
    const a = run[i], b = run[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, ex = dx / l * 3, ey = dy / l * 3;
    quads.push([[[a.x - ex + nx, a.y - ey + ny], [b.x + ex + nx, b.y + ey + ny], [b.x + ex - nx, b.y + ey - ny], [a.x - ex - nx, a.y - ey - ny], [a.x - ex + nx, a.y - ey + ny]]]);
  } }
  if (!quads.length) return [];
  // polygon-clipping can fail on float noise: retry on a 1 cm grid, then fall back to the quads as they are.
  try { return polygonClipping.union(quads[0], ...quads.slice(1)); } catch { /* below */ }
  const q2 = quads.map(q => q.map(r => r.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100] as [number, number])));
  try { return polygonClipping.union(q2[0], ...q2.slice(1)); } catch { return q2; }
}

/** The census's viaducts with their geometry (viaduct-census.ts steps 1-3, the same order, so the ids match). */
export async function censusGeometry(store: GroundStore, ring?: { at: P; km: number }): Promise<{ viaducts: Viaduct[]; under: Under[]; wet: (x: number, y: number) => boolean }> {
  // Cells whose centre lies within `near.km` (+ 1.5 km, so a viaduct crossing the ring line stays whole).
  const keys = [...store.osmCells].sort().filter(k => store.covers(k)).filter(k => { if (!ring) return true; const [i, j] = k.split('_').map(Number); return Math.hypot((i + 0.5) * 1000 - ring.at[0], (j + 0.5) * 1000 - ring.at[1]) <= (ring.km + 1.5) * 1000; });
  const pieces: Piece[] = [], under: Under[] = [], seen = new Set<string>();
  for (const key of keys) {
    const osm = await store.osmCell(key);
    for (const w of osm?.ways ?? []) {
      if (seen.has(`w${w.id}`)) continue; seen.add(`w${w.id}`);
      const hw = w.tags.highway; if (!hw || !ROADS.has(hw)) continue;
      const pts = w.g.map(g => toLocal(g[0], g[1])) as P[]; if (pts.length < 2) continue;
      const bridge = !!w.tags.bridge && w.tags.bridge !== 'no', tunnel = !!w.tags.tunnel && w.tags.tunnel !== 'no';
      if (bridge) pieces.push({ ids: [`w${w.id}`], name: w.tags.name ?? '', tag: `highway=${hw}${w.tags.bridge !== 'yes' ? ` bridge=${w.tags.bridge}` : ''}${w.tags.layer ? ` layer=${w.tags.layer}` : ''}`, carries: carriesOf(hw, undefined), half: HALF[hw] ?? 2, points: pts });
      else if (tunnel) under.push({ pts, what: `${w.tags.name ? `${w.tags.name} ` : ''}(${hw}, tunnel)`, id: `w${w.id}`, half: HALF[hw] ?? 2, rail: false, tunnel: true, bb: ringBox(pts) });
      else {
        const layer = Number(w.tags.layer ?? 0), what = `${w.tags.name ? `${w.tags.name} ` : ''}(${hw}${layer ? ` layer=${layer}` : ''})`;
        if (layer <= 0 && hw !== 'steps') under.push({ pts, what, id: `w${w.id}`, half: HALF[hw] ?? 2, rail: false, ...(layer ? { layer } : {}), bb: ringBox(pts) });
        else if (layer && Number.isFinite(layer)) under.push({ pts, what, id: `w${w.id}`, half: HALF[hw] ?? 2, rail: false, layer, extra: true, ...(hw === 'steps' ? { steps: true } : {}), bb: ringBox(pts) });
      }
    }
    const rails = await store.railCell(key).catch(() => []);
    rails.forEach(r => {
      const k = `r${r.points[0].map(v => v.toFixed(1)).join(',')}|${r.points[r.points.length - 1].map(v => v.toFixed(1)).join(',')}`;
      if (seen.has(k)) return; seen.add(k);
      if (r.bridge) pieces.push({ ids: [`rail:${key}`], name: '', tag: `railway=${r.kind}${r.service ? ' service' : ''}`, carries: carriesOf(undefined, r.kind), half: HALF[r.kind] ?? 2, points: r.points.slice() as P[] });
      else under.push({ pts: r.points as P[], what: `(${r.kind})`, id: 'rail', half: HALF[r.kind] ?? 2, rail: true, bb: ringBox(r.points as P[]) });
    });
  }
  const fam = (c: Carries) => (isRail(c) ? 'rail' : 'road');
  const key2 = (p: P) => `${Math.round(p[0])},${Math.round(p[1])}`;
  const chains: Piece[] = [];
  {
    const used = new Set<Piece>(), byEnd = new Map<string, Piece[]>();
    for (const p of pieces) for (const e of [p.points[0], p.points[p.points.length - 1]]) (byEnd.get(`${fam(p.carries)}|${key2(e)}`) ?? byEnd.set(`${fam(p.carries)}|${key2(e)}`, []).get(`${fam(p.carries)}|${key2(e)}`)!).push(p);
    for (const p of pieces) {
      if (used.has(p)) continue; used.add(p);
      const c: Piece = { ...p, ids: [...p.ids], points: [...p.points] };
      for (let more = true; more;) {
        more = false;
        for (const atEnd of [true, false]) {
          const e = atEnd ? c.points[c.points.length - 1] : c.points[0];
          const next = (byEnd.get(`${fam(c.carries)}|${key2(e)}`) ?? []).find(q => !used.has(q) && (byEnd.get(`${fam(c.carries)}|${key2(e)}`)!.length <= 2));
          if (!next) continue;
          used.add(next); more = true;
          const fromE = key2(next.points[0]) === key2(e) ? [...next.points] : [...next.points].reverse();
          c.points = atEnd ? [...c.points, ...fromE.slice(1)] : [...fromE.reverse().slice(0, -1), ...c.points];
          c.ids.push(...next.ids); if (!c.name && next.name) c.name = next.name; c.half = Math.max(c.half, next.half);
        }
      }
      chains.push(c);
    }
  }
  // Water per 200 m bucket (a city-wide waterTest walks every polygon's box for every sample).
  const WB = 200, buckets = new Map<string, Vec2[][][]>(), tests = new Map<string, (x: number, y: number) => boolean>();
  for (const key of keys) for (const p of (await store.waterCell(key))?.polygons ?? []) {
    const [x0, y0, x1, y1] = ringBox((p[0] ?? []) as P[]);
    for (let bx = Math.floor(x0 / WB); bx <= Math.floor(x1 / WB); bx++) for (let by = Math.floor(y0 / WB); by <= Math.floor(y1 / WB); by++) { const k = `${bx},${by}`; (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(p as Vec2[][]); }
  }
  const wet = (x: number, y: number) => { const k = `${Math.floor(x / WB)},${Math.floor(y / WB)}`; let t = tests.get(k); if (!t) { t = waterTest(buckets.get(k) ?? []); tests.set(k, t); } return t(x, y); };
  const wetAt = (x: number, y: number, ux: number, uy: number, half: number) => {
    if (wet(x, y)) return true;
    const side = (sg: number) => { for (let o = 1; o <= half + 6; o += 1) if (wet(x - uy * o * sg, y + ux * o * sg)) return true; return false; };
    return side(1) && side(-1);
  };
  const dry: Member[] = chains.map(c => { const st = stations(c.points); return { c, st, wet: st.map(s => wetAt(s.x, s.y, s.ux, s.uy, c.half)) }; })
    .filter(d => d.wet.filter(v => !v).length * STEP_M >= 6 && d.wet.filter(v => !v).length / d.wet.length >= 0.5);
  const parent = dry.map((_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const near = (a: Member, b: Member) => {
    if (fam(a.c.carries) !== fam(b.c.carries)) return false;
    const [sa, sb] = a.st.length <= b.st.length ? [a, b] : [b, a];
    let n = 0; for (const s of sa.st) if (sb.st.some(t => Math.hypot(t.x - s.x, t.y - s.y) <= MERGE_M)) n++;
    return n >= sa.st.length * 0.5;
  };
  const boxes = dry.map(d => ringBox(d.c.points));
  for (let i = 0; i < dry.length; i++) for (let j = i + 1; j < dry.length; j++) {
    const a = boxes[i], b = boxes[j]; if (a[2] + MERGE_M < b[0] || b[2] + MERGE_M < a[0] || a[3] + MERGE_M < b[1] || b[3] + MERGE_M < a[1]) continue;
    if (find(i) !== find(j) && near(dry[i], dry[j])) parent[find(i)] = find(j);
  }
  const groups = new Map<number, number[]>(); dry.forEach((_, i) => (groups.get(find(i)) ?? groups.set(find(i), []).get(find(i))!).push(i));
  const viaducts = [...groups.values()].map(members => {
    const all = members.map(i => dry[i]), mid = all[0].st[all[0].st.length >> 1];
    const id = `${isRail(all[0].c.carries) ? 'rail' : 'road'}:${all.flatMap(d => d.c.ids).filter(i => i.startsWith('w')).sort()[0] ?? `${store.cellAt(mid.x, mid.y)}@${Math.round(mid.x)},${Math.round(mid.y)}`}`;
    return { id, members: all };
  });
  return { viaducts, under, wet };
}

// --- sources per cluster ------------------------------------------------------------------------------------------
interface Cluster { box: [number, number, number, number]; ground: { id: string; collection: string; polys: P[][][]; bb: [number, number, number, number] }[]; decks: { f: BgtFeature; ring: P[] }[]; water: { f: BgtFeature; rings: P[][]; bb: [number, number, number, number] }[]; dtm: AhnSampler; dsm: AhnSampler }
const PAD_M = 45, MAX_CLUSTER_M = 450;
/** Viaducts grouped into clusters whose padded boxes overlap (at most MAX_CLUSTER_M a side): one fetch per cluster. */
export function clusters(boxes: [number, number, number, number][]): { box: [number, number, number, number]; items: number[] }[] {
  const order = boxes.map((b, i) => i).sort((a, b) => boxes[a][0] - boxes[b][0]);
  const out: { box: [number, number, number, number]; items: number[] }[] = [];
  for (const i of order) {
    const b = boxes[i], pb: [number, number, number, number] = [b[0] - PAD_M, b[1] - PAD_M, b[2] + PAD_M, b[3] + PAD_M];
    const c = out.find(c => pb[0] <= c.box[2] && c.box[0] <= pb[2] && pb[1] <= c.box[3] && c.box[1] <= pb[3] && Math.max(c.box[2], pb[2]) - Math.min(c.box[0], pb[0]) <= MAX_CLUSTER_M && Math.max(c.box[3], pb[3]) - Math.min(c.box[1], pb[1]) <= MAX_CLUSTER_M);
    if (c) { c.box = [Math.min(c.box[0], pb[0]), Math.min(c.box[1], pb[1]), Math.max(c.box[2], pb[2]), Math.max(c.box[3], pb[3])]; c.items.push(i); }
    else out.push({ box: pb, items: [i] });
  }
  return out;
}
const countFiles = (k: string) => { const d = join(RAW, k); return existsSync(d) ? readdirSync(d).filter(f => !f.endsWith('.url')).length : 0; };
async function loadCluster(box: [number, number, number, number]): Promise<Cluster> {
  const a = fromLocal(box[0], box[1]), b = fromLocal(box[2], box[3]), bb = [a[0], a[1], b[0], b[1]];
  const fs = await bgt('overbruggingsdeel', bb);
  const decks = fs.filter(f => !['pijler', 'landhoofd'].includes(String(f.props.type_overbruggingsdeel ?? '')) && f.coords[0]?.length >= 3).map(f => ({ f, ring: f.coords[0].map(p => toLocal(p[0], p[1]) as P) }));
  // A MultiPolygon's coords are its parts' outer rings; a Polygon's are its outer ring and holes.
  const water = (await bgt('waterdeel', bb)).filter(f => f.coords[0]?.length >= 3).flatMap(f => { const rings = f.coords.map(r => r.map(p => toLocal(p[0], p[1]) as P)); return (f.type === 'MultiPolygon' ? rings.map(r => [r]) : [rings]).map(rs => ({ f, rings: rs, bb: ringBox(rs[0]) })); });
  const [dtm, dsm] = await Promise.all([ahn('dtm_05m', bb), ahn('dsm_05m', bb)]);
  // BGT ground at hoogteligging 0 (heights.streetsUnder), unless --no-streets-under (the single-level drafts of before).
  const ground = NO_SU ? [] : (await groundAt(bb)).map(f => { const polys = featurePolys(f, (x, y) => toLocal(x, y) as P); return { id: f.id, collection: f.collection, polys, bb: ringBox(polys.flatMap(pp => pp[0])) }; });
  return { box, ground, decks, water, dtm, dsm };
}

// --- one viaduct --------------------------------------------------------------------------------------------------
export interface Checked {
  census: string; name: string; ride: boolean; rank?: number; censusClass: string;
  kind: CrossingKind | null; verdict: 'auto' | 'reader' | 'canal' | 'water' | 'agrees' | 'covered' | 'skip' | 'registered' | 'rejected' | 'held' | 'drawfail'; drawFailures?: string[]; damKm?: number; readerVerdict?: string; readerNotes?: string; spot?: boolean; /** The verdict before the reader's decision. */ before?: Checked['verdict'];
  checks: { name: string; pass: boolean; value: number | string | null; limit: string }[];
  reasons: string[]; measures: Record<string, unknown>; records?: CrossingRecord[];
}
type Row = { id: string; name: string; tag: string; class: string; gebiedShare: number; rank?: number; lat: number; lng: number; registeredBy?: string };

function measure(v: Viaduct, row: Row, cl: Cluster, under: Under[], wet: (x: number, y: number) => boolean, register: { id: string; zone: P[]; decks: P[][] }[]): Checked {
  const out: Checked = { census: v.id, name: row.name || row.tag, ride: row.gebiedShare >= 0.5, rank: row.rank, censusClass: row.class, kind: null, verdict: 'reader', checks: [], reasons: [], measures: {} };
  const check = (name: string, pass: boolean, value: number | string | null, limit: string) => { out.checks.push({ name, pass, value: typeof value === 'number' ? r2(value) : value, limit }); if (!pass) out.reasons.push(`${name} ${typeof value === 'number' ? r2(value) : value} (${limit})`); };
  const carries = v.members[0].c.carries, rail = isRail(carries);
  const at = (p: P) => ll(p);
  const dsmAt = (p: P, r = 0.5) => ahnMedian(cl.dsm, at(p), r), dtmAt = (p: P, r = 0.5) => ahnMedian(cl.dtm, at(p), r);
  // Dry runs of every member.
  const runs: Station[][] = [];
  for (const m of v.members) { let run: Station[] = []; m.st.forEach((s, i) => { if (!m.wet[i]) run.push(s); else { if (run.length >= 2) runs.push(run); run = []; } }); if (run.length >= 2) runs.push(run); }
  const dryStations = runs.flat(), maxHalf = Math.max(...v.members.map(m => m.c.half));
  const near = corridor(runs, maxHalf + 2);
  // BGT decks meeting the corridor.
  const hits = cl.decks.filter(d => { const bx = ringBox(d.ring), cb = ringBox(dryStations.map(s => [s.x, s.y] as P)); return bx[0] <= cb[2] + maxHalf + 3 && cb[0] - maxHalf - 3 <= bx[2] && bx[1] <= cb[3] + maxHalf + 3 && cb[1] - maxHalf - 3 <= bx[3]; })
    .filter(d => { try { return polygonClipping.intersection([[...d.ring, d.ring[0]]], near).length > 0; } catch { return true; } });
  const inDeck = (s: { x: number; y: number }) => hits.some(d => insideRing(d.ring, s.x, s.y));
  const cover = dryStations.filter(inDeck).length / dryStations.length;
  out.measures.bgtCover = r2(cover); out.measures.bgt = hits.map(d => d.f.id);
  // BGT waterdeel under the way (it runs on under a bridge, where the extract's water polygons stop at the deck):
  // a bridge over water the census's dry test passed. No viaduct record.
  const overWater = (x: number, y: number) => cl.water.some(w => x >= w.bb[0] && x <= w.bb[2] && y >= w.bb[1] && y <= w.bb[3] && insideRing(w.rings[0], x, y) && !w.rings.slice(1).some(h => insideRing(h, x, y)));
  const bgtWet = dryStations.filter(s => overWater(s.x, s.y)).length / dryStations.length;
  out.measures.bgtWater = r2(bgtWet);
  // No survey deck and the chain meets water (the extract's water along its length, or BGT waterdeel within 8 m of its
  // dry ends): a bridge over a canal whose quay ends the census counted dry.
  const chainWet = v.members.some(m => m.wet.some(Boolean)) || runs.some(run => [run[0], run[run.length - 1]].some(s => [0, 2, 4, 6, 8].some(o => overWater(s.x + s.ux * o, s.y + s.uy * o) || overWater(s.x - s.ux * o, s.y - s.uy * o))));
  out.measures.chainWet = chainWet;
  if (bgtWet >= MIN_BGT_WATER || (cover < 0.05 && chainWet)) {
    out.checks = [{ name: 'bgt-water', pass: true, value: r2(bgtWet), limit: `>= ${MIN_BGT_WATER} of the dry stretch over BGT waterdeel` }];
    out.verdict = 'water'; out.reasons = [`over water: ${bgtWet >= MIN_BGT_WATER ? '' : 'no BGT deck, the chain meets water; '}${r2(bgtWet)} of the way over BGT waterdeel ${[...new Set(cl.water.filter(w => dryStations.some(s => insideRing(w.rings[0], s.x, s.y))).map(w => w.f.id))].slice(0, 3).join(', ')}`];
    out.records = [noneRecord(v, row, runs, maxHalf, out, NaN, NaN)];
    return out;
  }
  // Lateral ground (the deck's surroundings), for a viaduct with nothing under it and for the at-grade test.
  const lateral: number[] = [];
  const inner = dryStations.length > 2 ? dryStations.slice(1, -1) : dryStations;
  for (const s of inner) for (const o of [10, 15, 20, 25]) for (const sg of [1, -1]) { const p: P = [s.x - s.uy * (maxHalf + o) * sg, s.y + s.ux * (maxHalf + o) * sg]; if (!wet(p[0], p[1]) && !inDeck({ x: p[0], y: p[1] })) lateral.push(dtmAt(p)); }
  const wayDsm = median(dryStations.map(s => dsmAt([s.x, s.y])));
  const ground = quant(lateral, 0.25);
  out.measures.wayDsm = r2(wayDsm); out.measures.lateralGround = r2(ground);
  if (cover < 0.05) {
    // No survey deck: at grade (sources agree, a `none` record) when the way's dsm is the ground's; else the reader.
    const gap = wayDsm - median(lateral);
    out.measures.gapNoDeck = r2(gap);
    check('bgt-deck', false, cover, `>= ${MIN_BGT_COVER} of the dry stretch in a BGT deck`);
    // A tunnel or a track crossing under the stretch: something passes beneath, so not at grade whatever AHN says.
    const dbb = ringBox(dryStations.map(s => [s.x, s.y] as P));
    const beneath = under.filter(u => (u.tunnel || u.rail) && !(u.bb[2] < dbb[0] - 3 || u.bb[0] > dbb[2] + 3 || u.bb[3] < dbb[1] - 3 || u.bb[1] > dbb[3] + 3))
      .find(u => runs.some(run => run.some((a, i) => i + 1 < run.length && u.pts.some((q, j) => j + 1 < u.pts.length && segX([a.x, a.y], [run[i + 1].x, run[i + 1].y], q, u.pts[j + 1])))));
    if (beneath) check('nothing-beneath', false, beneath.what, 'no tunnel or track crossing under a way called at grade');
    else if (Number.isFinite(gap) && Math.abs(gap) <= AT_GRADE_M) {
      out.checks = [{ name: 'no-bgt-deck', pass: true, value: r2(cover), limit: '< 0.05 of the dry stretch in a BGT deck' }, { name: 'at-grade', pass: true, value: r2(gap), limit: `|way dsm − ground| <= ${AT_GRADE_M}` }];
      out.reasons = [];
      out.kind = 'none';
      // Only where the runtime draws a deck (census `inferred deck`): elsewhere the game already has it on the ground
      // and a `none` zone would only risk a real span beside it.
      out.verdict = register.some(r => dryStations.some(s => insideRing(r.zone, s.x, s.y))) ? 'skip' : row.class === 'inferred deck' ? 'auto' : 'agrees';
      if (out.verdict === 'skip') out.reasons.push('meets a registered record');
      if (out.verdict === 'agrees') out.reasons.push('at grade, as the census and the runtime have it: no record needed');
    } else check('at-grade', false, gap, `no BGT deck and the way ${r2(gap)} m off the ground: the reader decides`);
    // The stub the reader's sheet draws (a `none` record unless the reader says otherwise).
    out.records = [noneRecord(v, row, runs, maxHalf, out, ground, wayDsm)];
    return out;
  }
  check('bgt-deck', cover >= MIN_BGT_COVER, cover, `>= ${MIN_BGT_COVER} of the dry stretch in a BGT deck`);
  // The deck: the BGT decks clipped to the way's corridor (a shared motorway deck is cut to this way's lanes).
  let deckMp: MultiPolygon;
  try { deckMp = polygonClipping.union([[...hits[0].ring, hits[0].ring[0]]], ...hits.slice(1).map(d => [[...d.ring, d.ring[0]]] as Polygon)); }
  catch { deckMp = hits.map(d => [[...d.ring, d.ring[0]]]); }
  // polygon-clipping can fail on near-degenerate input: retry the clip a hair wider, then keep the decks unclipped.
  for (const w of [4, 4.13, null]) { try { deckMp = w === null ? deckMp : polygonClipping.intersection(deckMp, corridor(runs, maxHalf + w)); break; } catch { if (w === null) break; } }
  const allRings = deckMp.map(p => p[0].slice(0, -1) as P[]).filter(r => ringArea(r) >= 5);
  if (!allRings.length) { check('deck-ring', false, 0, 'a deck polygon of at least 5 m2 under the way'); out.records = [noneRecord(v, row, runs, maxHalf, out, ground, wayDsm)]; return out; }
  // Wet share of the deck (the whole row).
  { let n = 0, w = 0;
    for (const r of allRings) { const [x0, y0, x1, y1] = ringBox(r); for (let x = x0; x <= x1; x += 2) for (let y = y0; y <= y1; y += 2) if (insideRing(r, x, y)) { n++; if (wet(x, y)) w++; } }
    check('over-land', (w / (n || 1)) <= MAX_WET, w / (n || 1), `<= ${MAX_WET} of the deck over water`);
    // Most of the survey deck over the extract's water: a bridge over water whose quay ends the census counted dry.
    if (w / (n || 1) > 0.5) { out.verdict = 'water'; out.reasons = [`over water: ${r2(w / (n || 1))} of the BGT deck over water`]; out.records = [noneRecord(v, row, runs, maxHalf, out, NaN, NaN)]; return out; } }
  // One record per deck piece (rings within 3 m of each other): each its own street level, so two streets under two
  // separate decks of one viaduct are two floor caps, not one saddle.
  const pieces0 = groupRings(allRings, 3).filter(g => dryStations.filter(s => g.some(r => insideRing(r, s.x, s.y))).length >= 2);
  if (!pieces0.length) { check('deck-ring', false, 0, 'a deck piece with the way on it'); out.records = [noneRecord(v, row, runs, maxHalf, out, ground, wayDsm)]; return out; }
  // A piece that meets a record already in the register is that record's (covered), not a new one.
  const meetsRegister = (rings: P[][]) => register.find(r => rings.some(rg => rg.some(p => insideRing(r.zone, p[0], p[1]))) || r.decks.some(d => rings.some(rg => meet(d, rg))));
  const covered = pieces0.map(meetsRegister).filter(Boolean).map(r => r!.id);
  const pieces = pieces0.filter(g => !meetsRegister(g));
  out.measures.coveredBy = [...new Set(covered)];
  if (!pieces.length) { out.verdict = 'covered'; out.reasons = [`covered by ${[...new Set(covered)].join(', ')}`]; return out; }
  const rowChecks = out.checks;
  let canal = false, canalPieces = 0;
  out.records = []; const pieceChecks: Checked['checks'][] = [];
  for (const [pi, rings] of pieces.entries()) {
  const checks: Checked['checks'] = []; pieceChecks.push(checks);
  const tag = pieces.length > 1 ? `#${pi + 1} ` : '';
  const check = (name: string, pass: boolean, value: number | string | null, limit: string) => { checks.push({ name, pass, value: typeof value === 'number' ? r2(value) : value, limit }); if (!pass) out.reasons.push(`${tag}${name} ${typeof value === 'number' ? r2(value) : value} (${limit})`); };
  const onDeck = dryStations.filter(s => rings.some(r => insideRing(r, s.x, s.y)));
  const tops = onDeck.map(s => dsmAt([s.x, s.y]));
  const deckTop = median(tops);
  const onShare = tops.filter(z => Math.abs(z - deckTop) <= ON_DECK_M).length / (tops.length || 1);
  check('road-on-deck', onShare >= MIN_ON_DECK, onShare, `>= ${MIN_ON_DECK} of the way on the deck within ${ON_DECK_M} m of its top (AHN dsm)`);
  // Ways passing under.
  const crossings: { at: P; what: string; id: string; rail: boolean; level: number }[] = [];
  const cb = ringBox(dryStations.map(s => [s.x, s.y] as P));
  for (const u of under) {
    if (u.tunnel || u.extra || u.bb[2] < cb[0] - 5 || u.bb[0] > cb[2] + 5 || u.bb[3] < cb[1] - 5 || u.bb[1] > cb[3] + 5) continue;
    for (const run of runs) for (let i = 0; i + 1 < run.length; i++) for (let j = 0; j + 1 < u.pts.length; j++) {
      const x = segX([run[i].x, run[i].y], [run[i + 1].x, run[i + 1].y], u.pts[j], u.pts[j + 1]); if (!x || wet(x[0], x[1])) continue;
      if (!rings.some(r => insideRing(r, x[0], x[1]))) continue;
      const dx = u.pts[j + 1][0] - u.pts[j][0], dy = u.pts[j + 1][1] - u.pts[j][1], l = Math.hypot(dx, dy) || 1, lv: number[] = [];
      for (let o = 2; o <= 20; o += 2) for (const sg of [1, -1]) {
        const p: P = [x[0] + dx / l * o * sg, x[1] + dy / l * o * sg];
        if (wet(p[0], p[1]) || rings.some(r => insideRing(r, p[0], p[1]))) continue;
        // The first 6 m clear of the deck's edge (the street's own level at the deck, not its ramp 20 m off).
        if (lv.length >= 6) break;
        lv.push(dtmAt(p));
      }
      const level = median(lv);
      if (Number.isFinite(level) && !crossings.some(c => c.id === u.id && Math.hypot(c.at[0] - x[0], c.at[1] - x[1]) < 4)) crossings.push({ at: [x[0], x[1]], what: u.what, id: u.id, rail: u.rail, level });
    }
  }
  const roadsUnder = crossings.filter(c => !c.rail), railsUnder = crossings.filter(c => c.rail);
  const kind: CrossingKind = rail ? 'rail-over-road' : roadsUnder.length ? 'road-over-road' : railsUnder.length ? 'road-over-rail' : 'road-over-road';
  out.kind = out.kind ?? kind;
  const streetUnder = crossings.length ? median((roadsUnder.length ? roadsUnder : railsUnder).map(c => c.level)) : ground;
  (out.measures.pieces ??= [] as unknown[]) as unknown[];
  (out.measures.pieces as unknown[]).push({ crossings: crossings.map(c => ({ at: at(c.at), what: c.what, level: r2(c.level) })), streetUnder: r2(streetUnder), deckTop: r2(deckTop) });
  const soffit = deckTop - DEPTH(carries);
  check('street-level', Number.isFinite(streetUnder), Number.isFinite(streetUnder) ? streetUnder : 'none', 'a street or ground level under the deck (AHN dtm clear of it)');
  // check:viaducts: saddle after the cap (one floor level for every street under), clearance.
  // heights.streetsUnder (2026-12-17): each BGT ground polygon under the deck at its own level (streetsUnder.ts). A
  // street under is then measured against the level of the polygon it runs in (the record's level where none), and a
  // cycle path or footway at the deck's level at its end is an approach, not a street under.
  const cb2 = ringBox(rings.flat());
  const su: StreetsUnderResult = streetsUnder(rings, cl.ground.filter(g => !(g.bb[2] < cb2[0] - 20 || g.bb[0] > cb2[2] + 20 || g.bb[3] < cb2[1] - 20 || g.bb[1] > cb2[3] + 20)), p => cl.dtm.at(p), deckTop, (x, y) => fromLocal(x, y) as LngLat);
  const suAt = (p: P) => su.polys.find(e => e.parts.some(pt => insideRing(pt[0], p[0], p[1]) && !pt.slice(1).some(h => insideRing(h, p[0], p[1]))))?.entry;
  const measured = (roadsUnder.length ? roadsUnder : railsUnder).filter(c => c.level < deckTop - APPROACH_M);
  const approaches = (roadsUnder.length ? roadsUnder : railsUnder).filter(c => c.level >= deckTop - APPROACH_M);
  const saddleOne = crossings.length ? Math.max(...(roadsUnder.length ? roadsUnder : railsUnder).map(c => Math.abs(c.level - streetUnder))) : 0;
  const saddle = su.entries.length ? (measured.length ? Math.max(...measured.map(c => Math.abs(c.level - (suAt(c.at)?.nap ?? streetUnder)))) : 0) : saddleOne;
  (out.measures.streetsUnder ??= [] as unknown[]) as unknown[];
  (out.measures.streetsUnder as unknown[]).push({ entries: su.entries.map(e => ({ nap: e.nap, source: e.source.split(' (')[0] })), dropped: su.dropped, saddleOne: r2(saddleOne), approaches: approaches.map(c => c.what) });
  check('saddle-after-cap', saddle <= MAX_SADDLE_M, saddle, su.entries.length ? `every street under within ${MAX_SADDLE_M} m of its own streetsUnder level (the record's level outside them; approaches at the deck's level left out)` : `every street under within ${MAX_SADDLE_M} m of the record's street level`);
  const highest = Math.max(...(su.entries.length ? [...su.entries.map(e => e.nap), ...measured.map(c => c.level)] : [streetUnder]));
  check('clearance', soffit - highest >= MIN_CLEARANCE_M, soffit - highest, `deck top − ${DEPTH(carries)} m − the highest street under >= ${MIN_CLEARANCE_M} m${crossings.length || su.entries.length ? '' : ' (nothing mapped under: the ground beside)'}`);
  // End steps and grade sides: at each dry end (not at water) of each member, the deck 1 m inside against the
  // approach 3 m outside, extrapolated on the approach's own grade (3 → 8 m).
  const steps: number[] = [], gradeSides: { at: LngLat; z: number }[] = [];
  for (const run of runs) for (const k of [0, 1] as const) {
    const s = k ? run[run.length - 1] : run[0], dir = k ? 1 : -1;
    const pin: P = [s.x - s.ux * dir * 1, s.y - s.uy * dir * 1], p3: P = [s.x + s.ux * dir * 3, s.y + s.uy * dir * 3], p8: P = [s.x + s.ux * dir * 8, s.y + s.uy * dir * 8];
    if (wet(p3[0], p3[1]) || !rings.some(r => insideRing(r, pin[0], pin[1]))) continue;
    const zi = dsmAt(pin), z3 = dsmAt(p3), z8 = dsmAt(p8);
    if (!Number.isFinite(zi) || !Number.isFinite(z3)) continue;
    const ext = Number.isFinite(z8) ? z3 + (z3 - z8) * 0.8 : z3;
    steps.push(Math.abs(zi - ext));
    const p4: P = [s.x + s.ux * dir * 4, s.y + s.uy * dir * 4], z4 = dsmAt(p4, 1);
    if (Number.isFinite(z4) && !gradeSides.some(g => Math.hypot(toLocal(...g.at)[0] - p4[0], toLocal(...g.at)[1] - p4[1]) < 10)) gradeSides.push({ at: at(p4), z: r2(z4) });
  }
  const endStep = steps.length ? Math.max(...steps) : 0;
  out.measures.endSteps = steps.map(r2);
  check('end-step', endStep <= MAX_END_STEP_M, endStep, `the deck meets its approaches within ${MAX_END_STEP_M} m (AHN dsm, grade extrapolated)`);
  const gradeOff = gradeSides.length ? Math.max(...gradeSides.map(g => Math.abs(g.z - deckTop))) : 0;
  check('grade-sides', gradeOff <= MAX_GRADE_SIDE_M, gradeOff, `the approaches 4 m past the deck ends within ${MAX_GRADE_SIDE_M} m of the deck top (the bridge tag ends where the deck does)`);
  // OSM layer cross-checks (2026-12-17). Steps with a layer whose end meets the deck (within STEPS_NEAR_M of a ring):
  // their top (AHN at the end, dsm where the deck hides the dtm) anchors the deck-end height, so the deck top and the
  // grade sides must agree with it. A layered non-bridge, non-tunnel way near the deck: layer > 0 next to the deck
  // rises toward it (or is at its level); layer < 0 crossing the ring passes under it with clearance.
  const zAt = (p: P) => { const z = dtmAt(p); return Number.isFinite(z) ? z : dsmAt(p); };
  const dense = (pts: P[]) => pts.flatMap((a, i) => { if (i + 1 >= pts.length) return [a]; const b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n] as P); });
  const grown = (m: number) => rings.map(r => grow(r, m));
  const inAny = (rs: P[][], p: P) => rs.some(r => insideRing(r, p[0], p[1]));
  const near4 = grown(STEPS_NEAR_M), near15 = grown(LAYER_NEAR_M);
  const overSet = new Set(v.members.flatMap(m => m.c.ids));
  const stepsSeen: string[] = [], layerSeen: string[] = [], layerBad: string[] = [];
  let stepsOff = 0;
  for (const u of under) {
    if (u.layer === undefined || overSet.has(u.id) || u.bb[2] < cb[0] - 20 || u.bb[0] > cb[2] + 20 || u.bb[3] < cb[1] - 20 || u.bb[1] > cb[3] + 20) continue;
    if (u.steps) {
      const ends = [u.pts[0], u.pts[u.pts.length - 1]];
      if (!ends.some(e => inAny(near4, e))) continue;
      const zs = ends.map(zAt).filter(Number.isFinite); if (zs.length < 2) continue;
      const top = Math.max(...zs), bottom = Math.min(...zs);
      const off = Math.min(Math.abs(top - deckTop), ...gradeSides.map(g => Math.abs(g.z - top)));
      stepsOff = Math.max(stepsOff, off);
      stepsSeen.push(`${u.id} top ${r2(top)} bottom ${r2(bottom)}`);
      continue;
    }
    const pts = dense(u.pts), inside = pts.filter(p => inAny(rings, p)), nearOut = pts.filter(p => !inAny(rings, p) && inAny(near15, p));
    if (!inside.length && !nearOut.length) continue;
    layerSeen.push(`${u.id} layer=${u.layer}`);
    if (u.layer > 0) {
      // At the deck's level on it, or rising toward it: the point nearest the ring against the farthest within 15 m.
      const zIn = median(inside.map(p => dsmAt(p)));
      if (Number.isFinite(zIn) && Math.abs(zIn - deckTop) <= LAYER_LEVEL_M) continue;
      const dist = (p: P) => Math.min(...rings.flatMap(r => r.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]))));
      const sorted = nearOut.map(p => ({ p, d: dist(p) })).sort((a, b) => a.d - b.d);
      if (sorted.length < 2) continue;
      const zn = dsmAt(sorted[0].p), zf = dsmAt(sorted[sorted.length - 1].p);
      if (!Number.isFinite(zn) || !Number.isFinite(zf)) continue;
      if (Math.abs(zn - deckTop) > LAYER_LEVEL_M && zn - zf < LAYER_RISE_M) layerBad.push(`${u.id} layer=${u.layer} at ${r2(zn)} beside a ${r2(deckTop)} deck, not rising (${r2(zf)} 15 m off)`);
    } else if (inside.length) {
      const lv = median(nearOut.map(p => dtmAt(p)).filter(Number.isFinite));
      if (Number.isFinite(lv) && soffit - lv < MIN_CLEARANCE_M) layerBad.push(`${u.id} layer=${u.layer} at ${r2(lv)} under a ${r2(soffit)} soffit`);
    }
  }
  if (stepsSeen.length) { out.measures.steps = stepsSeen; check('steps-anchor', stepsOff <= STEPS_ANCHOR_M, stepsOff, `layered steps meeting the deck end: their top (AHN) within ${STEPS_ANCHOR_M} m of the deck top or a grade side`); }
  if (layerSeen.length) { out.measures.layered = layerSeen; check('layer-agrees', !layerBad.length, layerBad.length ? layerBad.join('; ') : 0, `a layer>0 way beside the deck at its level or rising toward it (${LAYER_RISE_M} m over 15 m); a layer<0 way under it with ${MIN_CLEARANCE_M} m`); }
  // Rail decks need their axis.
  let axisDeg: number | undefined;
  if (rail) {
    let sx = 0, sy = 0;
    for (const m of v.members) for (let i = 0; i + 1 < m.c.points.length; i++) { const a = m.c.points[i], b = m.c.points[i + 1], mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!rings.some(r => insideRing(r, mid[0], mid[1]))) continue; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = Math.atan2(dx, dy) * 2; sx += Math.cos(t) * l; sy += Math.sin(t) * l; }
    if (sx || sy) axisDeg = +((((Math.atan2(sy, sx) / 2) * 180) / Math.PI + 360) % 180).toFixed(1);
    check('rail-axis', axisDeg !== undefined, axisDeg ?? 'none', 'the track heading over the deck');
  }
  const pass = rowChecks.every(c => c.pass) && checks.every(c => c.pass);
  // A canal bridge: under CANAL_CLEAR_M of clearance and water within CANAL_WATER_M of the deck. No viaduct record.
  // Read on the single level (the streets beside), pass or not: streetsUnder has no water polygons, so a canal bridge
  // could pass on its quays alone.
  if (soffit - streetUnder < CANAL_CLEAR_M && rings.some(r => grow(r, CANAL_WATER_M).some(p => wet(p[0], p[1])) || r.some(p => [0, 1, 2, 3, 4, 5, 6, 7].some(k => wet(p[0] + Math.cos(k * Math.PI / 4) * CANAL_WATER_M, p[1] + Math.sin(k * Math.PI / 4) * CANAL_WATER_M))))) {
    canal = true; canalPieces++; check('not-a-canal-bridge', false, soffit - streetUnder, `over ${CANAL_CLEAR_M} m under the deck where water lies within ${CANAL_WATER_M} m`); out.reasons.unshift(`${tag}canal bridge: ${r2(soffit - streetUnder)} m under the deck and water within ${CANAL_WATER_M} m`);
  }
  // The record (written for the passes; the reader's drafts start from it).
  const zone = hull(rings.flatMap(r => grow(r, 6)));
  const centre: P = crossings.length ? crossings[0].at : [onDeck[onDeck.length >> 1]?.x ?? rings[0][0][0], onDeck[onDeck.length >> 1]?.y ?? rings[0][0][1]];
  const overIds = [...new Set(v.members.flatMap(m => m.c.ids).filter(i => i.startsWith('w')).map(i => +i.slice(1)))];
  const underIds = [...new Set(crossings.filter(c => c.id.startsWith('w')).map(c => +c.id.slice(1)))];
  out.records.push({
    id: recordId(row, centre), label: `${crossings.length ? [...new Set(crossings.map(c => c.what))].slice(0, 2).join(' / ') : 'the ground'} under ${row.name || row.tag}`,
    area: 'viaducts-auto', kind, at: at(centre), zone: zone.map(at),
    plan: { decks: rings.map(r => ({ ring: r.map(at), carries, ...(axisDeg !== undefined ? { axisDeg } : {}), bgt: hits.filter(d => meet(d.ring, r)).map(d => d.f.id) })) },
    heights: { ...(su.entries.length ? { streetUnder: Math.min(...su.entries.map(e => e.nap)) } : Number.isFinite(streetUnder) ? { streetUnder: r2(streetUnder) } : {}), deckTop: r2(deckTop), soffit: r2(soffit), soffitEstimated: true, ...(gradeSides.length ? { gradeSides } : {}), ...(su.entries.length ? { streetsUnder: su.entries } : {}) },
    binds: { over: overIds, under: underIds, bgt: hits.map(d => d.f.id) },
    evidence: {
      sources: [
        `census ${v.id} (${row.class}; artifacts/ground-audit/viaduct-census.json)`,
        `BGT overbruggingsdeel ${hits.map(d => `${d.f.id} (${d.f.props.type_overbruggingsdeel ?? '-'}, h ${d.f.props.relatieve_hoogteligging})`).join(', ')}; clipped to the way's corridor (${r2(maxHalf + 4)} m)`,
        `OSM over: ${v.members.flatMap(m => m.c.ids).join(', ')}; under: ${crossings.map(c => `${c.id === 'rail' ? '' : c.id + ' '}${c.what}`).join('; ') || 'none (the ground beside, lateral)'}`,
        `AHN dtm_05m ${cl.dtm.url}`, `AHN dsm_05m ${cl.dsm.url}`,
      ],
      ortho: [], panoramas: [],
      notes: `Auto-drafted and auto-checked (scripts/crossings/auto.ts)${pieces.length > 1 ? `, deck piece ${pi + 1} of ${pieces.length}` : ''}: ${[...rowChecks, ...checks].map(c => `${c.name} ${c.value}`).join(', ')}.`,
    },
    review: { by: 'auto', checks: [...rowChecks, ...checks].filter(c => c.pass).map(c => c.name), at: TODAY },
    reviewed: null,
  });
  }
  out.checks = [...rowChecks, ...pieceChecks.flatMap((cs, i) => cs.map(c => ({ ...c, name: pieces.length > 1 ? `${c.name}#${i + 1}` : c.name })))];
  out.verdict = out.checks.every(c => c.pass) ? 'auto' : canal && canalPieces === pieces.length ? 'canal' : 'reader';
  // Record ids unique within the row (two pieces at one rounded point).
  out.records.forEach((r, i) => { if (out.records!.findIndex(q => q.id === r.id) < i) r.id = `${r.id}-${i + 1}`; });
  return out;
}
/** Two rings overlap (polygon-clipping; a vertex test when it fails). */
function meet(a: P[], b: P[]): boolean {
  try { return polygonClipping.intersection([[...a, a[0]]], [[...b, b[0]]]).length > 0; }
  catch { return a.some(p => insideRing(b, p[0], p[1])) || b.some(p => insideRing(a, p[0], p[1])); }
}
/** Rings grouped into pieces: rings whose boxes come within `gap` metres of each other share a piece. */
function groupRings(rings: P[][], gap: number): P[][][] {
  const parent = rings.map((_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const bb = rings.map(ringBox);
  for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) {
    const a = bb[i], b = bb[j]; if (a[2] + gap < b[0] || b[2] + gap < a[0] || a[3] + gap < b[1] || b[3] + gap < a[1]) continue;
    const near = rings[i].some(p => rings[j].some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) <= gap)) || rings[i].some(p => insideRing(rings[j], p[0], p[1])) || rings[j].some(p => insideRing(rings[i], p[0], p[1]));
    if (near) parent[find(i)] = find(j);
  }
  const g = new Map<number, P[][]>(); rings.forEach((r, i) => (g.get(find(i)) ?? g.set(find(i), []).get(find(i))!).push(r));
  return [...g.values()];
}
function recordId(row: Row, p: P): string {
  const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
  return `auto-${slug(row.name || row.tag.replace(/^highway=|^railway=/, ''))}-${Math.round(p[0])}-${Math.round(p[1])}`.replace(/--+/g, '-');
}
function noneRecord(v: Viaduct, row: Row, runs: Station[][], half: number, c: Checked, ground: number, wayDsm: number): CrossingRecord {
  const pts = runs.flat().map(s => [s.x, s.y] as P), mid = pts[pts.length >> 1];
  const zone = hull(grow(hull(pts.length >= 3 ? pts : [...pts, [mid[0] + 0.5, mid[1] + 0.5]]), half + 4));
  return {
    id: recordId(row, mid), label: `${row.name || row.tag} at grade (no deck)`, area: 'viaducts-auto', kind: 'none', at: ll(mid), zone: zone.map(ll),
    plan: { decks: [] }, heights: Number.isFinite(ground) ? { streetUnder: r2(ground) } : {},
    binds: { over: [...new Set(v.members.flatMap(m => m.c.ids).filter(i => i.startsWith('w')).map(i => +i.slice(1)))], under: [], bgt: [] },
    // Inert in the game: the record says the bridge tag has no deck; it keeps the cuts and portals inference draws.
    game: { cuts: 'keep', portals: 'keep' },
    evidence: { sources: [`census ${v.id} (${row.class}; artifacts/ground-audit/viaduct-census.json)`, 'BGT overbruggingsdeel: none under the way', `AHN dsm on the way ${r2(wayDsm)}, dtm beside ${r2(ground)}`], ortho: [], panoramas: [], notes: `Auto: the way is tagged bridge but no BGT deck lies under it and AHN puts it at the ground's level (${c.checks.map(k => `${k.name} ${k.value}`).join(', ')}).` },
    review: { by: 'auto', checks: c.checks.map(k => k.name), at: TODAY },
    reviewed: null,
  };
}

const DECISIONS = 'data/crossings/review/viaducts-auto.json', SHEETS = 'artifacts/crossings/review-auto';
interface Decisions { reviewer: string; on: string; decisions: { census: string; verdict: 'confirmed' | 'corrected' | 'rejected' | 'held'; set?: Partial<CrossingRecord>; keep?: number[]; notes: string }[] }
/** The n rows of lowest sha1(census id) (a sample that stays put as rows are added), in the given order. */
function lowestHash<T extends { census: string }>(xs: T[], n: number): T[] {
  const h = (id: string) => createHash('sha1').update(`spot:${id}`).digest().readUInt32BE(0);
  const keep = new Set([...xs].sort((a, b) => h(a.census) - h(b.census)).slice(0, n));
  return xs.filter(x => keep.has(x));
}
/** The Dam (the centre the work rings out from). */
export const DAM: LngLat = [4.8926, 52.3731];
export const RINGS_KM = [1, 2, 3, 5, 8, 12, 20];
const damKm = (r: { lat: number; lng: number }) => Math.hypot((r.lng - DAM[0]) * 111320 * Math.cos((52.37 * Math.PI) / 180), (r.lat - DAM[1]) * 110540) / 1000;

async function main(): Promise<void> {
  if (args.includes('--help')) { console.log(HELP); return; }
  const census = JSON.parse(readFileSync(argOf('--census') ?? 'artifacts/ground-audit/viaduct-census.json', 'utf8')) as { rows: Row[] };
  const only = argOf('--only')?.split(','), limit = Number(argOf('--limit') ?? Infinity);
  let rows = census.rows.filter(r => r.class !== 'registered' && (!only || only.includes(r.id)));
  if (args.includes('--ride-only')) rows = rows.filter(r => r.gebiedShare >= 0.5);
  // Nearest the Dam first (David 2026-12-17: Centrum first, then outward in rings), --within <km> to stop at a ring.
  const within = Number(argOf('--within') ?? Infinity);
  rows = rows.filter(r => damKm(r) <= within).sort((a, b) => damKm(a) - damKm(b));
  rows = rows.slice(0, limit);
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  console.log('rebuilding the census geometry…');
  const t0 = Date.now();
  const { viaducts, under, wet } = await censusGeometry(store, Number.isFinite(within) ? { at: toLocal(DAM[0], DAM[1]) as P, km: within } : undefined);
  console.log(`  geometry in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const byId = new Map(viaducts.map(v => [v.id, v]));
  const missing = rows.filter(r => !byId.has(r.id));
  console.log(`${viaducts.length} viaducts rebuilt; ${rows.length} rows to draft, ${missing.length} without geometry`);
  // The register the auto records must stay apart from (every authored area but the auto file itself).
  // …and the hand-made rail viaducts (railViaducts.ts: the Centraal decks with their own floor caps).
  const register = AUTHORED.filter(r => r.area !== 'viaducts-auto').map(r => ({ id: r.id, zone: r.zone.map(p => toLocal(p[0], p[1]) as P), decks: r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1]) as P)) }))
    .concat(RAIL_VIADUCTS.map(v => { const ring = v.ring.map(p => toLocal(p[0], p[1]) as P); return { id: `railViaducts.ts ${v.id}`, zone: ring, decks: [ring] }; }));
  const todo = rows.filter(r => byId.has(r.id));
  const boxes = todo.map(r => ringBox(byId.get(r.id)!.members.flatMap(m => m.c.points)));
  const cls = clusters(boxes);
  const before = { bgt: countFiles('bgt'), ahn: countFiles('ahn') };
  console.log(`${cls.length} clusters (fetch boxes) for ${todo.length} viaducts`);
  const results: Checked[] = [];
  let k = 0;
  for (const c of cls) {
    let cl: Cluster;
    try { cl = await loadCluster(c.box); } catch (e) { for (const i of c.items) results.push({ census: todo[i].id, name: todo[i].name || todo[i].tag, ride: todo[i].gebiedShare >= 0.5, rank: todo[i].rank, censusClass: todo[i].class, kind: null, verdict: 'reader', checks: [], reasons: [`sources: ${String(e).slice(0, 120)}`], measures: {} }); continue; }
    for (const i of c.items) {
      try { results.push(measure(byId.get(todo[i].id)!, todo[i], cl, under, wet, register)); }
      catch (e) { results.push({ census: todo[i].id, name: todo[i].name || todo[i].tag, ride: todo[i].gebiedShare >= 0.5, rank: todo[i].rank, censusClass: todo[i].class, kind: null, verdict: 'reader', checks: [], reasons: [`error: ${String(e).slice(0, 160)}`], measures: {} }); }
    }
    if (++k % 25 === 0) console.log(`  ${k}/${cls.length} clusters, ${results.filter(r => r.verdict === 'auto').length} auto so far`);
  }
  for (const r of missing) results.push({ census: r.id, name: r.name || r.tag, ride: r.gebiedShare >= 0.5, rank: r.rank, censusClass: r.class, kind: null, verdict: 'reader', checks: [], reasons: ['no geometry: the census row was not rebuilt here'], measures: {} });
  const summary = (f: (r: Checked) => boolean) => { const s = results.filter(f); const by: Record<string, number> = {}; for (const r of s) { const key = `${r.verdict}${r.kind ? ':' + r.kind : ''}`; by[key] = (by[key] ?? 0) + 1; } return { n: s.length, by }; };
  const rowOf = new Map(rows.map(r => [r.id, r]));
  for (const r of results) { const row = rowOf.get(r.census); if (row) r.damKm = +damKm(row).toFixed(2); }
  results.sort((a, b) => (a.damKm ?? 99) - (b.damKm ?? 99));
  const fetched = { bgt: countFiles('bgt') - before.bgt, ahn: countFiles('ahn') - before.ahn };
  // Unique ids; a second auto record at the same place goes to the reader.
  const seen = new Set<string>(AUTHORED.filter(r => r.area !== 'viaducts-auto').map(r => r.id));
  for (const r of results) if (r.verdict === 'auto' && r.records) { const dup = r.records.find(q => seen.has(q.id)); if (dup) { r.verdict = 'reader'; r.reasons.push(`duplicate id ${dup.id}`); } else r.records.forEach(q => seen.add(q.id)); }
  // The reader's decisions (data/crossings/review/viaducts-auto.json): a failed or canal row read on its sheets, or an
  // auto pass in the spot-check sample. confirmed/corrected → registered reviewed (the sheets' ortho and panoramas as
  // evidence, `set` applied, `keep` the deck pieces kept); rejected → no record (a canal bridge, a tag error), the notes
  // saying why.
  const decisions = existsSync(DECISIONS) ? (JSON.parse(readFileSync(DECISIONS, 'utf8')) as Decisions) : { reviewer: '', on: TODAY, decisions: [] };
  const decided = new Map(decisions.decisions.map(d => [d.census, d]));
  for (const r of results) {
    const d = decided.get(r.census); if (!d || r.verdict === 'covered') continue;
    r.readerVerdict = d.verdict; r.spot = r.verdict !== 'reader'; r.before = r.verdict;
    r.readerNotes = d.notes;
    // A spot-check that agrees with an auto "not a viaduct" (water, canal): no record either way.
    if ((r.verdict === 'water' || r.verdict === 'canal') && d.verdict === 'confirmed') continue;
    if (d.verdict === 'held') { r.verdict = 'held'; continue; }
    if (d.verdict === 'rejected' || !r.records?.length) { r.verdict = 'rejected'; continue; }
    const recs = r.records.filter((_, i) => !d.keep || d.keep.includes(i + 1));
    const missing = recs.filter(q => !existsSync(join(SHEETS, `${q.id}.json`)));
    if (missing.length) { r.reasons.push(`reader decision without a sheet: ${missing.map(q => q.id).join(', ')}`); continue; }
    r.records = recs.map(q => {
      const seenOn = JSON.parse(readFileSync(join(SHEETS, `${q.id}.json`), 'utf8')) as { ortho: string; panoramas: string[] };
      const rec: CrossingRecord = { ...q, ...(d.set ?? {}), heights: { ...q.heights, ...(d.set?.heights ?? {}) }, evidence: { ...q.evidence, ortho: [seenOn.ortho], panoramas: seenOn.panoramas, notes: `Reader: ${d.notes} ${q.evidence.notes}`.trim() }, reviewed: { by: decisions.reviewer, on: decisions.on, verdict: d.verdict as 'confirmed' | 'corrected' } };
      delete rec.review;
      if (rec.heights.streetsUnder && rec.heights.soffit !== undefined) { const keep = rec.heights.streetsUnder.filter(e => e.nap < rec.heights.soffit!); if (keep.length) rec.heights.streetsUnder = keep; else delete rec.heights.streetsUnder; }
      if (rec.kind === 'none') rec.plan = { ...rec.plan, decks: [] };
      return rec;
    });
    r.verdict = 'registered';
  }
  // check:viaducts (npm run check:viaducts … --json=artifacts/crossings/auto/check-viaducts.json) on the drawn ground:
  // a record it fails stays out of the runtime (an auto one is not registered; a read one is written unreviewed, the
  // reasons in its notes) until the runtime draws it or the record is listed in check-viaducts.known.json.
  // Several runs, comma-separated, later ones winning for the records they measured: a run sees only the records then
  // in the runtime, so a record demoted by an earlier run keeps that run's verdict.
  const checkFiles = (argOf('--viaduct-check') ?? 'artifacts/crossings/auto/check-viaducts.json').split(',');
  const drawn = new Map<string, string[]>(checkFiles.filter(f => existsSync(f)).flatMap(f => (JSON.parse(readFileSync(f, 'utf8')) as { registered: { id: string; failures: string[] }[] }).registered.map(e => [e.id, e.failures] as [string, string[]])));
  for (const r of results) {
    if ((r.verdict !== 'auto' && r.verdict !== 'registered') || !r.records) continue;
    const fails = r.records.filter(q => drawn.get(q.id)?.length);
    if (!fails.length) continue;
    r.drawFailures = fails.map(q => `${q.id}: ${drawn.get(q.id)!.join('; ')}`);
    if (r.verdict === 'auto') {
      // Kept as drafts (out of the runtime, the automatic checks it passed in the notes), so a runtime that draws them
      // can re-admit them by re-running the checks.
      for (const q of fails) { q.evidence = { ...q.evidence, notes: `Out of the runtime: check:viaducts fails on the drawn ground (${drawn.get(q.id)!.join('; ')}); the automatic checks passed (${q.review?.checks.join(', ')}). ${q.evidence.notes}` }; delete q.review; }
      if (r.records.every(q => !q.review)) { r.verdict = 'drawfail'; r.reasons.push(...r.drawFailures); }
    } else {
      for (const q of fails) { q.reviewed = null; q.evidence = { ...q.evidence, notes: `Out of the runtime: check:viaducts fails on the drawn ground (${drawn.get(q.id)!.join('; ')}). ${q.evidence.notes}` }; }
      if (r.records.every(q => !q.reviewed)) r.verdict = 'drawfail';
    }
  }
  const rings2 = RINGS_KM.map(km => ({ km, ...summary(r => (r.damKm ?? 99) <= km) }));
  const failBy: Record<string, number> = {};
  for (const r of results) if (r.verdict === 'reader') for (const why of r.reasons) { const key = why.replace(/^#\d+ /, '').split(' ')[0]; failBy[key] = (failBy[key] ?? 0) + 1; }
  // How often the OSM layer cross-checks applied and failed, per ring.
  const layerChecks = RINGS_KM.map(km => {
    const c: Record<string, number> = { km };
    for (const r of results) if ((r.damKm ?? 99) <= km) for (const ch of r.checks ?? []) for (const n of ['steps-anchor', 'layer-agrees']) if (ch.name.split('#')[0] === n) { c[`${n} applied`] = (c[`${n} applied`] ?? 0) + 1; if (!ch.pass) c[`${n} failed`] = (c[`${n} failed`] ?? 0) + 1; }
    return c;
  });
  const report = { generated: TODAY, layerChecks, thresholds: { MIN_BGT_COVER, MIN_ON_DECK, ON_DECK_M, MIN_CLEARANCE_M, MAX_SADDLE_M, MAX_END_STEP_M, MAX_GRADE_SIDE_M, MAX_WET, AT_GRADE_M, CANAL_CLEAR_M, CANAL_WATER_M, MIN_BGT_WATER }, fetched, clusters: cls.length, rings: rings2, ride: summary(r => r.ride), city: summary(() => true), failBy, results: results.map(({ records, ...r }) => ({ ...r, recordIds: records?.map(q => q.id) })) };
  mkdirSync('artifacts/crossings/auto', { recursive: true });
  writeFileSync('artifacts/crossings/auto/report.json', JSON.stringify(report, null, 1));
  writeFileSync('artifacts/crossings/auto/records.json', JSON.stringify(results.filter(r => r.records?.length).map(r => ({ verdict: r.verdict, ride: r.ride, census: r.census, reasons: r.reasons, records: r.records })), null, 1));
  // The reader's queue, nearest the Dam first (review-sheet.ts --file … --out artifacts/crossings/review-auto): the failed
  // and canal rows not yet decided, then the seeded spot-check sample of the auto passes (5 %, at least 20).
  const passes0 = results.filter(r => (r.before ?? r.verdict) === 'auto' && r.records?.length);
  const spot = lowestHash(passes0, Math.max(20, Math.ceil(passes0.length * 0.05)));
  const rejAll = results.filter(r => ['canal', 'water'].includes(r.before ?? r.verdict));
  const spotRej = lowestHash(rejAll, Math.max(10, Math.ceil(rejAll.length * 0.05)));
  spot.push(...spotRej);
  const spotIds = new Set(spot.map(r => r.census));
  for (const r of results) if (spotIds.has(r.census)) r.spot = true;
  const queue = results.filter(r => r.verdict === 'reader' && r.records?.length && !decided.has(r.census)).concat(spot.filter(r => !decided.has(r.census) && r.verdict !== 'reader'));
  writeFileSync('artifacts/crossings/auto/queue.json', JSON.stringify({ version: 1, area: 'viaducts-auto', description: 'reader queue', records: queue.flatMap(r => r.records!.map(q => ({ ...q, label: `${r.verdict !== 'reader' ? `SPOT-${r.verdict} ` : ''}${r.census} ${q.label}`.slice(0, 120), evidence: { ...q.evidence, notes: r.reasons.join('; ') } }))) }, null, 1));
  // Spot-check agreement: every spot row the reader decided (the sample, and any earlier sample row still decided).
  const spotRows = results.filter(r => r.spot || spotIds.has(r.census));
  const spotDecided = spotRows.filter(r => r.readerVerdict);
  const spotSummary = { sample: spotRows.length, decided: spotDecided.length, agree: spotDecided.filter(r => r.readerVerdict === 'confirmed').length,
    autoPasses: { n: spotDecided.filter(r => r.before === 'auto').length, agree: spotDecided.filter(r => r.before === 'auto' && r.readerVerdict === 'confirmed').length },
    notViaduct: { n: spotDecided.filter(r => r.before !== 'auto').length, agree: spotDecided.filter(r => r.before !== 'auto' && r.readerVerdict === 'confirmed').length },
    disagreements: spotDecided.filter(r => r.readerVerdict !== 'confirmed').map(r => ({ census: r.census, name: r.name, auto: r.before, reader: r.readerVerdict, notes: r.readerNotes })) };
  writeFileSync('artifacts/crossings/auto/spot.json', JSON.stringify({ ids: spot.map(r => r.census), ...spotSummary }, null, 1));
  console.log(`spot: ${JSON.stringify({ ...spotSummary, disagreements: spotSummary.disagreements.map(d => d.census) })}`);
  console.log(JSON.stringify({ fetched, clusters: cls.length, rings: rings2, failBy, layerChecks }));
  if (args.includes('--write')) {
    const passes = results.filter(r => (r.verdict === 'auto' || r.verdict === 'registered' || r.verdict === 'drawfail') && r.records).flatMap(r => r.records!);
    const file: CrossingFile = { version: 1, area: 'viaducts-auto', description: 'The viaduct census drafted in bulk (scripts/crossings/auto.ts, lane 0-B2 2026-12-17), nearest the Dam first. `review.by` auto: every source and check:viaducts check passed (the checks listed), not read by eye; `reviewed`: read on the orthophoto and a panorama (a failed row, or the seeded spot-check sample).', records: passes };
    const errors = validateFile(file);
    for (const e of errors.slice(0, 20)) console.log(`  INVALID ${e}`);
    if (errors.length) { process.exitCode = 1; return; }
    writeFileSync('data/crossings/viaducts-auto.json', JSON.stringify(file, null, 1) + '\n');
    console.log(`wrote data/crossings/viaducts-auto.json: ${passes.length} records (${passes.filter(q => q.reviewed).length} read, ${passes.filter(q => q.review).length} auto)`);
  }
}

if (process.argv[1]?.endsWith('auto.ts')) await main();
