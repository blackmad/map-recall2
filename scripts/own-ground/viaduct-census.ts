// Viaduct census (lane 0-A ground-census, 2026-12-17). See HELP.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { GroundStore, toLocal, fromLocal, waterTest } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, GROUND_LAYERS, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { pointInRing } from '../../src/canalRecall/ownGround/decks.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { RAIL_VIADUCTS } from '../../src/canalRecall/ownGround/railViaducts.ts';
import { FEEDBACK_GROUND_SPOTS, GROUND_SPOTS } from '../../src/canalRecall/ownGround/groundRegressions.ts';
import { isRidePriority } from '../../src/canalRecall/ridePriority.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

export const HELP = `viaduct-census — every OSM bridge way over land (a dry deck, a viaduct), as the runtime draws it

Node only, the worker's build path (GroundStore.cellInput + buildCell, production defaults). For each bridge way over
land (highway road / path / cycle, railway rail / light_rail / subway / tram; consecutive pieces chained, parallel
chains within ${'15'} m merged into one viaduct):

  class       registered    inside a reviewed record's deck polygon (data/crossings runtime, railViaducts.ts)
              inferred deck the runtime draws a deck: a surface deck (measured, way deck, dry way deck, rail dry deck,
                            dry overpass) or a flat footprint under a road way; a rail bed lifted >= 0.5 m off the relief
              not a deck    drawn on the ground (the relief, saddle and all)
  saddle      relief (AHN DTM) under the deck over the street level beside it: at each street or track passing under,
              the relief at the crossing less the median relief along that street 6-20 m clear of the deck; with
              nothing passing under, the median relief on the centreline less the lower quartile 10-25 m to the sides
  end steps   the drawn surface 1 m inside each dry end against 3 m outside it (less 0.3 m of grade): a cliff at the abutment;
              an end of the way itself counts only where a way at grade (not steps) meets it within 2 m
  clearance   drawn deck top over the drawn street at each street passing under (0: the street climbs onto the deck);
              "street under lifted or missing": the lowest surface drawn there (rail bed included under a road deck over
              track) stands over the street's own level, or nothing but the deck is drawn there
  priority    1 + gebied share (ride-priority buurten, ridePriority.ts, within 150 m) + ride nearness (feedback notes
              within 300 m, all statuses, /10, at most 1: where riders actually were) + 1.5 when a feedback ground place
              (groundRegressions.ts FEEDBACK_GROUND_SPOTS) lies within its radius + 50 m
  defect      the largest of saddle, end step, clearance deficit (2.5 m less the drawn clearance where the street under
              has >= 2.5 m of real headroom by the deck ends' line) and the street under lifted off its own level
  score       priority x defect x (1 + log10(1 + dry length / 10))

  node --import tsx scripts/own-ground/viaduct-census.ts [--out artifacts/ground-audit] [--queue <queue-all.json>] [--cells=k,k | --near=lng,lat (its 3x3)] [--top=100]
  … --shard=i/n   a contiguous slice of the cell-ordered viaducts, written as <out>/viaduct-part<i>.json; then --merge ranks them

Writes <out>/viaduct-census.json (every row, the ranking, counts per class) and prints the top table.`;

const arg = (n: string) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); if (a) return a.slice(n.length + 3); const i = process.argv.indexOf(`--${n}`); return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : undefined; };
if (process.argv.includes('--help')) { console.log(HELP); process.exit(0); }

const ROOT = 'public/data/extracts/amsterdam';
const OUT = arg('out') ?? 'artifacts/ground-audit';
const TOP = Number(arg('top') ?? 100);
const SHARD = arg('shard')?.split('/').map(Number) as [number, number] | undefined;
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

const STEP_M = 2, MERGE_M = 15, HEADROOM_M = 2.5, GRADE_ALLOW_M = 0.3;
const ROADS = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'unclassified', 'residential', 'living_street', 'service', 'busway', 'pedestrian', 'cycleway', 'footway', 'path', 'bridleway', 'track', 'steps']);
const HALF: Record<string, number> = { motorway: 6, motorway_link: 4, trunk: 6, trunk_link: 4, primary: 5, primary_link: 4, secondary: 4.5, secondary_link: 3.5, tertiary: 4, tertiary_link: 3, unclassified: 3, residential: 3, living_street: 3, service: 2.5, busway: 3.5, pedestrian: 3, cycleway: 1.5, footway: 1.2, path: 1.2, bridleway: 1.2, track: 2, steps: 1, rail: 2, light_rail: 2, subway: 2, tram: 1.5, narrow_gauge: 1.5 };
type Carries = 'rail' | 'metro' | 'tram' | 'motorway' | 'road' | 'cycle' | 'foot';
const carriesOf = (hw: string | undefined, rw: string | undefined): Carries => {
  if (rw) return rw === 'subway' ? 'metro' : rw === 'tram' ? 'tram' : rw === 'light_rail' ? 'metro' : 'rail';
  if (hw === 'motorway' || hw === 'motorway_link' || hw === 'trunk' || hw === 'trunk_link') return 'motorway';
  if (hw === 'cycleway') return 'cycle';
  if (hw === 'footway' || hw === 'path' || hw === 'steps' || hw === 'pedestrian' || hw === 'bridleway') return 'foot';
  return 'road';
};
const isRail = (c: Carries) => c === 'rail' || c === 'metro' || c === 'tram';

/** Layers that are not a riding or bed surface (sides, decals, props). */
const NOT_SURFACE = new Set<GroundLayer>(['deckBody', 'paint', 'kerb', 'bollard', 'furniture', 'hedge', 'water', 'quay', 'track']);
const SURFACE = GROUND_LAYERS.filter(l => !NOT_SURFACE.has(l));
const RAIL_LAYERS = new Set<GroundLayer>(['ballast', 'track', 'deckTop']);

interface Piece { ids: string[]; name: string; tag: string; carries: Carries; half: number; points: Vec2[] }
interface Crossing { at: [number, number]; s: number; what: string; reliefAt: number; underLevel: number | null; saddleM: number | null; drawnTop: number | null; drawnLow: number | null; clearanceM: number | null; intendedClearanceM: number | null; streetLiftM: number | null; /** No street or ground surface drawn under the deck here (a hole, or only the deck). */ underMissing?: boolean }
interface Row {
  /** [lng, lat] of the worst defect. */ at: [number, number]; /** Crossings with nothing drawn under the deck. */ underMissing: number;
  id: string; osm: string[]; name: string; tag: string; carries: Carries; members: number; lat: number; lng: number; cell: string;
  lengthM: number; dryM: number; class: 'registered' | 'inferred deck' | 'not a deck'; registeredBy?: string;
  saddleM: number; saddleBy: 'crossing' | 'lateral' | 'none'; endStepsM: [number | null, number | null]; endLiftM: [number | null, number | null];
  clearanceM: number | null; crossings: Crossing[]; defectM: number; defectBy: string;
  gebiedShare: number; rideNotes: number; feedback: string[]; notes: string[]; priority: number; score: number; rank?: number; rankNoFeedback?: number;
}

// --- ride priority -------------------------------------------------------------------------------------------------
type Poly = { bb: [number, number, number, number]; rings: [number, number][][]; priority: boolean };
const inRing = (x: number, y: number, ring: readonly [number, number][]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const ringBox = (r: readonly [number, number][]): [number, number, number, number] => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const buurten: Poly[] = (() => {
  const j = JSON.parse(readFileSync(join(ROOT, 'coverage-v1/buurten.json'), 'utf8')) as { features: { properties: { gebied?: string }; geometry: { type: string; coordinates: any } }[] };
  return j.features.flatMap(f => { const polys: [number, number][][][] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; return polys.map(p => ({ rings: p, bb: ringBox(p[0]), priority: isRidePriority(f.properties) })); });
})();
const inPriority = (x: number, y: number): boolean => { const [lng, lat] = fromLocal(x, y); for (const b of buurten) { if (lng < b.bb[0] || lng > b.bb[2] || lat < b.bb[1] || lat > b.bb[3]) continue; if (inRing(lng, lat, b.rings[0]) && !b.rings.slice(1).some(h => inRing(lng, lat, h))) return b.priority; } return false; };
function gebiedShare(pts: Vec2[]): number {
  const [x0, y0, x1, y1] = ringBox(pts as [number, number][]); let n = 0, hit = 0;
  for (let x = x0 - 150; x <= x1 + 150; x += 50) for (let y = y0 - 150; y <= y1 + 150; y += 50) { if (Math.min(...pts.map(p => Math.hypot(p[0] - x, p[1] - y))) > 150) continue; n++; if (inPriority(x, y)) hit++; }
  return n ? hit / n : 0;
}
/** Where riders were: every feedback note's view centre (any status), when the queue is given. */
const ridePts: Vec2[] = (() => {
  const q = arg('queue'); if (!q || !existsSync(q)) return [];
  const j = JSON.parse(readFileSync(q, 'utf8')); const notes = (Array.isArray(j) ? j : j.notes) as { context?: { mapCenter?: { lng: number; lat: number } } }[];
  return notes.flatMap(n => n.context?.mapCenter ? [toLocal(n.context.mapCenter.lng, n.context.mapCenter.lat)] : []);
})();
const fbSpots = FEEDBACK_GROUND_SPOTS.map(s => ({ s, p: toLocal(s.lng, s.lat) }));

// --- geometry helpers --------------------------------------------------------------------------------------------
const len = (pts: Vec2[]) => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; };
function stations(pts: Vec2[], step = STEP_M): { x: number; y: number; s: number; ux: number; uy: number }[] {
  const out: { x: number; y: number; s: number; ux: number; uy: number }[] = []; let a = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay); if (l < 1e-6) continue;
    for (let d = (Math.ceil(a / step) * step) - a; d < l; d += step) out.push({ x: ax + (bx - ax) * d / l, y: ay + (by - ay) * d / l, s: a + d, ux: (bx - ax) / l, uy: (by - ay) / l });
    a += l;
  }
  const e = pts[pts.length - 1], p = pts[pts.length - 2] ?? e, l = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1;
  out.push({ x: e[0], y: e[1], s: a, ux: (e[0] - p[0]) / l, uy: (e[1] - p[1]) / l });
  return out;
}
const segX = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): [number, number, number] | null => {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t, t] : null;
};
const median = (xs: number[]) => { if (!xs.length) return NaN; const a = [...xs].sort((p, q) => p - q), n = a.length; return n % 2 ? a[n >> 1] : (a[n / 2 - 1] + a[n / 2]) / 2; };
const quant = (xs: number[], f: number) => { if (!xs.length) return NaN; const a = [...xs].sort((p, q) => p - q); return a[Math.min(a.length - 1, Math.floor(f * a.length))]; };
const r2 = (v: number | null | undefined) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);

// --- mesh index (a built cell's triangles, bucketed) --------------------------------------------------------------
const BUCKET = 4;
class MeshIndex {
  private readonly b = new Map<number, { layer: GroundLayer; a: number; c: number; d: number; pos: Float32Array }[]>();
  constructor(cell: BuiltCell) {
    for (const layer of SURFACE.concat(['track'] as GroundLayer[])) {
      const m = cell.layers[layer]; if (!m) continue;
      const pos = m.positions, idx = m.indices;
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, c = idx[t + 1] * 3, d = idx[t + 2] * 3;
        const bx0 = Math.floor(Math.min(pos[a], pos[c], pos[d]) / BUCKET), bx1 = Math.floor(Math.max(pos[a], pos[c], pos[d]) / BUCKET);
        const by0 = Math.floor(Math.min(pos[a + 1], pos[c + 1], pos[d + 1]) / BUCKET), by1 = Math.floor(Math.max(pos[a + 1], pos[c + 1], pos[d + 1]) / BUCKET);
        if ((bx1 - bx0 + 1) * (by1 - by0 + 1) > 400) continue; // a huge fill triangle: its z is the relief's anyway
        for (let bx = bx0; bx <= bx1; bx++) for (let by = by0; by <= by1; by++) { const k = bx * 100003 + by; (this.b.get(k) ?? this.b.set(k, []).get(k)!).push({ layer, a, c, d, pos }); }
      }
    }
  }
  /** z of every surface triangle over (x, y), by layer. */
  at(x: number, y: number): { layer: GroundLayer; z: number }[] {
    const out: { layer: GroundLayer; z: number }[] = [];
    for (const { layer, a, c: b, d: c, pos } of this.b.get(Math.floor(x / BUCKET) * 100003 + Math.floor(y / BUCKET)) ?? []) {
      const det = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]); if (Math.abs(det) < 1e-12) continue;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / det, v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      out.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2] });
    }
    return out;
  }
}

async function main(): Promise<void> {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const S = store.surface;
  const nearAt = arg('near')?.split(',').map(Number);
  const keys = (nearAt ? GroundStore.neighbours(store.cellAt(...toLocal(nearAt[0], nearAt[1]))) : arg('cells')?.split(',') ?? [...store.osmCells].sort()).filter(k => store.covers(k));
  const rel = (x: number, y: number) => S.relief(x, y);

  // 1. Candidates: bridge ways (OSM highway, rail-v1 tracks), and every way that can pass under one.
  const pieces: Piece[] = [], under: { pts: Vec2[]; what: string; half: number; rail: boolean; steps: boolean; bb?: [number, number, number, number] }[] = [], seen = new Set<string>();
  for (const key of keys) {
    const osm = await store.osmCell(key);
    for (const w of osm?.ways ?? []) {
      if (seen.has(`w${w.id}`)) continue; seen.add(`w${w.id}`);
      const hw = w.tags.highway; if (!hw || !ROADS.has(hw)) continue;
      const pts = w.g.map(g => toLocal(g[0], g[1])) as Vec2[]; if (pts.length < 2) continue;
      const bridge = !!w.tags.bridge && w.tags.bridge !== 'no', tunnel = !!w.tags.tunnel && w.tags.tunnel !== 'no';
      if (bridge) pieces.push({ ids: [`w${w.id}`], name: w.tags.name ?? '', tag: `highway=${hw}${w.tags.bridge !== 'yes' ? ` bridge=${w.tags.bridge}` : ''}${w.tags.layer ? ` layer=${w.tags.layer}` : ''}`, carries: carriesOf(hw, undefined), half: HALF[hw] ?? 2, points: pts });
      else if (!tunnel && Number(w.tags.layer ?? 0) <= 0) under.push({ pts, what: `${w.tags.name ? `${w.tags.name} ` : ''}(${hw})`, half: HALF[hw] ?? 2, rail: false, steps: hw === 'steps' });
    }
    const rails = await store.railCell(key).catch(() => []);
    rails.forEach(r => {
      const k = `r${r.points[0].map(v => v.toFixed(1)).join(',')}|${r.points[r.points.length - 1].map(v => v.toFixed(1)).join(',')}`;
      if (seen.has(k)) return; seen.add(k);
      if (r.bridge) pieces.push({ ids: [`rail:${key}`], name: '', tag: `railway=${r.kind}${r.service ? ' service' : ''}`, carries: carriesOf(undefined, r.kind), half: HALF[r.kind] ?? 2, points: r.points.slice() });
      else under.push({ pts: r.points, what: `(${r.kind})`, half: HALF[r.kind] ?? 2, rail: true, steps: false });
    });
  }
  console.log(`${keys.length} cells: ${pieces.length} bridge pieces, ${under.length} ways that may pass under`);

  // 2. Chain pieces end to end (same carries family), then keep the dry ones.
  const fam = (c: Carries) => (isRail(c) ? 'rail' : 'road');
  const key2 = (p: Vec2) => `${Math.round(p[0])},${Math.round(p[1])}`;
  const chains: Piece[] = [];
  {
    const used = new Set<Piece>(), byEnd = new Map<string, Piece[]>();
    for (const p of pieces) for (const e of [p.points[0], p.points[p.points.length - 1]]) (byEnd.get(`${fam(p.carries)}|${key2(e)}`) ?? byEnd.set(`${fam(p.carries)}|${key2(e)}`, []).get(`${fam(p.carries)}|${key2(e)}`)!).push(p);
    for (const p of pieces) {
      if (used.has(p)) continue; used.add(p);
      const c: Piece = { ...p, ids: [...p.ids], points: [...p.points] };
      for (let grow = true; grow;) {
        grow = false;
        for (const atEnd of [true, false]) {
          const e = atEnd ? c.points[c.points.length - 1] : c.points[0];
          const next = (byEnd.get(`${fam(c.carries)}|${key2(e)}`) ?? []).find(q => !used.has(q) && (byEnd.get(`${fam(c.carries)}|${key2(e)}`)!.length <= 2));
          if (!next) continue;
          used.add(next); grow = true;
          const fromE = key2(next.points[0]) === key2(e) ? [...next.points] : [...next.points].reverse(); // starts at e
          c.points = atEnd ? [...c.points, ...fromE.slice(1)] : [...fromE.reverse().slice(0, -1), ...c.points];
          c.ids.push(...next.ids); if (!c.name && next.name) c.name = next.name; c.half = Math.max(c.half, next.half);
        }
      }
      chains.push(c);
    }
  }

  // Water of the whole area (the cells' polygons): a station is wet in the water or with water on both sides near it.
  const waterPolys: Vec2[][][] = [];
  for (const key of keys) for (const p of (await store.waterCell(key))?.polygons ?? []) waterPolys.push(p as Vec2[][]);
  const wet = waterTest(waterPolys);
  const wetAt = (x: number, y: number, ux: number, uy: number, half: number) => {
    if (wet(x, y)) return true;
    const side = (sg: number) => { for (let o = 1; o <= half + 6; o += 1) if (wet(x - uy * o * sg, y + ux * o * sg)) return true; return false; };
    return side(1) && side(-1);
  };
  const dry = chains.map(c => {
    const st = stations(c.points), w = st.map(s => wetAt(s.x, s.y, s.ux, s.uy, c.half));
    const dryN = w.filter(v => !v).length;
    return { c, st, w, dryM: dryN * STEP_M, lengthM: len(c.points) };
  }).filter(d => d.dryM >= 6 && d.w.filter(v => !v).length / d.w.length >= 0.5);
  console.log(`${chains.length} bridge chains, ${dry.length} over land (>= 6 m dry and at least half dry)`);

  // 3. Merge parallel chains into one viaduct (tracks side by side, a dual carriageway).
  const parent = dry.map((_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const near = (a: typeof dry[number], b: typeof dry[number]) => {
    if (fam(a.c.carries) !== fam(b.c.carries)) return false;
    const [sa, sb] = a.st.length <= b.st.length ? [a, b] : [b, a];
    let n = 0; for (const s of sa.st) if (sb.st.some(t => Math.hypot(t.x - s.x, t.y - s.y) <= MERGE_M)) n++;
    return n >= sa.st.length * 0.5;
  };
  const boxes = dry.map(d => ringBox(d.c.points as [number, number][]));
  for (let i = 0; i < dry.length; i++) for (let j = i + 1; j < dry.length; j++) {
    const a = boxes[i], b = boxes[j]; if (a[2] + MERGE_M < b[0] || b[2] + MERGE_M < a[0] || a[3] + MERGE_M < b[1] || b[3] + MERGE_M < a[1]) continue;
    if (find(i) !== find(j) && near(dry[i], dry[j])) parent[find(i)] = find(j);
  }
  const groups = new Map<number, number[]>(); dry.forEach((_, i) => (groups.get(find(i)) ?? groups.set(find(i), []).get(find(i))!).push(i));

  // 4. Registered rings (local).
  const regRings: { id: string; ring: Vec2[] }[] = [
    ...CROSSINGS.flatMap(r => r.plan.decks.map(d => ({ id: r.id, ring: d.ring.map(p => toLocal(p[0], p[1])) as Vec2[] }))),
    ...RAIL_VIADUCTS.map(v => ({ id: v.id, ring: v.ring.map(p => toLocal(p[0], p[1])) as Vec2[] })),
  ];
  const regAt = (x: number, y: number) => regRings.find(r => pointInRing(r.ring, x, y))?.id;

  // 5. Measure, cell by cell (built cells cached, at most four).
  const built = new Map<string, { idx: MeshIndex; flats: Vec2[][] }>();
  const cellOf = async (key: string) => {
    let c = built.get(key);
    if (c) { built.delete(key); built.set(key, c); return c; }
    const input = await store.cellInput(key, 0), cell = buildCell(input);
    c = { idx: new MeshIndex(cell), flats: GroundStore.neighbours(key).flatMap(k => store.flatDecks(k)) };
    built.set(key, c);
    if (built.size > 4) { const old = built.keys().next().value!; built.delete(old); }
    if (built.size === 1 || Math.random() < 0.1) store.forgetCells(new Set([...built.keys()].flatMap(k => GroundStore.neighbours(k))));
    return c;
  };
  const sample = async (x: number, y: number) => { const k = store.cellAt(x, y); if (!store.covers(k)) return null; const c = await cellOf(k); return { hits: c.idx.at(x, y), flats: c.flats }; };
  const topOf = (hits: { layer: GroundLayer; z: number }[], rail: boolean) => { const h = rail ? hits.filter(q => RAIL_LAYERS.has(q.layer)) : hits.filter(q => q.layer !== 'track'); const zs = (h.length ? h : hits.filter(q => q.layer !== 'track')).map(q => q.z); return zs.length ? Math.max(...zs) : null; };
  /** The lowest street or ground surface drawn at a point (no deck top, no rail bed): what passes under a deck. */
  const lowOf = (hits: { layer: GroundLayer; z: number }[], underRail: boolean) => { const zs = hits.filter(q => (underRail ? q.layer !== 'deckTop' : !RAIL_LAYERS.has(q.layer))).map(q => q.z); return zs.length ? Math.min(...zs) : null; };
  // Approach ways: a deck end counts for its step only where a way at grade (not steps) meets it within 2 m.
  const vgrid = new Map<number, Vec2[]>();
  for (const u of under) if (!u.steps) for (const q of u.pts) { const k = Math.floor(q[0] / 4) * 100003 + Math.floor(q[1] / 4); (vgrid.get(k) ?? vgrid.set(k, []).get(k)!).push(q); }
  const approached = (x: number, y: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of vgrid.get((Math.floor(x / 4) + i) * 100003 + Math.floor(y / 4) + j) ?? []) if (Math.hypot(q[0] - x, q[1] - y) <= 2) return true; return false; };
  const endNodes = new Set(pieces.flatMap(p => [p.points[0], p.points[p.points.length - 1]]).map(key2));

  const sorted = [...groups.values()].sort((a, b) => { const pa = dry[a[0]].c.points[0], pb = dry[b[0]].c.points[0]; return store.cellAt(pa[0], pa[1]).localeCompare(store.cellAt(pb[0], pb[1])); });
  // --shard=i/n: a contiguous slice of the cell-ordered viaducts (its cells built once), written as part<i>.json.
  const order = SHARD ? sorted.slice(Math.floor(sorted.length * SHARD[0] / SHARD[1]), Math.floor(sorted.length * (SHARD[0] + 1) / SHARD[1])) : sorted;
  const rows: Row[] = [];
  let done = 0;
  for (const members of order) {
    const per: Omit<Row, 'gebiedShare' | 'rideNotes' | 'feedback' | 'notes' | 'priority' | 'score' | 'members' | 'id' | 'osm' | 'lat' | 'lng' | 'cell'>[] = [];
    for (const mi of members) {
      const { c, st, w, dryM, lengthM } = dry[mi], rail = isRail(c.carries);
      const di = st.map((_, i) => i).filter(i => !w[i]);
      // Class.
      const regs = di.map(i => regAt(st[i].x, st[i].y)), regN = regs.filter(Boolean).length;
      let cls: Row['class'] = 'not a deck', registeredBy: string | undefined;
      const lifts: number[] = [], tops: (number | null)[] = [];
      let deckN = 0;
      for (const i of di) {
        const s = await sample(st[i].x, st[i].y); if (!s) { tops.push(null); continue; }
        const top = topOf(s.hits, rail); tops.push(top);
        if (top !== null) lifts.push(top - rel(st[i].x, st[i].y));
        if (rail ? top !== null && top - rel(st[i].x, st[i].y) >= 0.5 : S.deckWeight(st[i].x, st[i].y) >= 0.5 || s.flats.some(r => pointInRing(r, st[i].x, st[i].y))) deckN++;
      }
      if (regN >= di.length * 0.5) { cls = 'registered'; registeredBy = regs.find(Boolean); } else if (deckN >= di.length * 0.5) cls = 'inferred deck';
      // End steps: the dry run's ends that meet land.
      const steps: [number | null, number | null] = [null, null], endLift: [number | null, number | null] = [null, null];
      for (const [k, i] of [[0, di[0]], [1, di[di.length - 1]]] as const) {
        const s = st[i], dir = k === 0 ? -1 : 1;
        const inside = { x: s.x - s.ux * dir * 1, y: s.y - s.uy * dir * 1 }, outside = { x: s.x + s.ux * dir * 3, y: s.y + s.uy * dir * 3 };
        if (wet(outside.x, outside.y)) continue;
        // A dry end that is the way's own end must meet an approach at grade (a stair or a station hall is no step).
        const node = k === 0 ? c.points[0] : c.points[c.points.length - 1];
        if (Math.hypot(node[0] - s.x, node[1] - s.y) < 3 && endNodes.has(key2(node)) && !approached(node[0], node[1])) continue;
        const a = await sample(inside.x, inside.y), b = await sample(outside.x, outside.y); if (!a || !b) continue;
        const za = topOf(a.hits, rail), zb = topOf(b.hits, rail) ?? rel(outside.x, outside.y);
        if (za === null) continue;
        steps[k] = Math.max(0, Math.abs(za - zb) - GRADE_ALLOW_M); endLift[k] = za - rel(s.x, s.y);
      }
      // The deck ends' line (where the deck meets land): relief just outside each dry end.
      const e0 = st[di[0]], e1 = st[di[di.length - 1]];
      const z0 = rel(e0.x - e0.ux * 3, e0.y - e0.uy * 3), z1 = rel(e1.x + e1.ux * 3, e1.y + e1.uy * 3);
      const lineZ = (s: number) => z0 + (z1 - z0) * ((s - e0.s) / ((e1.s - e0.s) || 1));
      // Ways passing under.
      const crossings: Crossing[] = [];
      const [bx0, by0, bx1, by1] = ringBox(c.points as [number, number][]);
      for (const u of under) {
        const ub = (u.bb ??= ringBox(u.pts as [number, number][])); if (ub[2] < bx0 || ub[0] > bx1 || ub[3] < by0 || ub[1] > by1) continue;
        for (let i = 0; i + 1 < c.points.length; i++) for (let j = 0; j + 1 < u.pts.length; j++) {
          const x = segX(c.points[i], c.points[i + 1], u.pts[j], u.pts[j + 1]); if (!x) continue;
          let sAt = 0; for (let q = 0; q < i; q++) sAt += Math.hypot(c.points[q + 1][0] - c.points[q][0], c.points[q + 1][1] - c.points[q][1]);
          sAt += x[2] * Math.hypot(c.points[i + 1][0] - c.points[i][0], c.points[i + 1][1] - c.points[i][1]);
          if (sAt < e0.s + 1 || sAt > e1.s - 1 || wet(x[0], x[1])) continue;
          // The street's own level clear of the deck: along the street both ways.
          const dx = u.pts[j + 1][0] - u.pts[j][0], dy = u.pts[j + 1][1] - u.pts[j][1], l = Math.hypot(dx, dy) || 1, lv: number[] = [];
          for (const o of [6, 10, 15, 20]) for (const sg of [1, -1]) { const px = x[0] + dx / l * (c.half + o) * sg, py = x[1] + dy / l * (c.half + o) * sg; if (!wet(px, py) && S.deckWeight(px, py) < 0.5) lv.push(rel(px, py)); }
          const s = await sample(x[0], x[1]);
          const top = s ? topOf(s.hits, rail) : null, low = s ? lowOf(s.hits, u.rail) : null, ul = lv.length ? median(lv) : null, ra = rel(x[0], x[1]);
          crossings.push({ at: fromLocal(x[0], x[1]).map(v => +v.toFixed(6)) as [number, number], s: +sAt.toFixed(1), what: u.what, reliefAt: r2(ra)!, underLevel: r2(ul), saddleM: ul === null ? null : r2(ra - ul), drawnTop: r2(top), drawnLow: r2(low), clearanceM: top !== null && low !== null ? r2(top - low) : null, intendedClearanceM: ul === null ? null : r2(lineZ(sAt) - ul), streetLiftM: low !== null && ul !== null ? r2(low - ul) : null, ...(s && low === null ? { underMissing: true } : {}) });
        }
      }
      let saddle = 0, saddleBy: Row['saddleBy'] = 'none';
      const cs = crossings.filter(q => q.saddleM !== null);
      if (cs.length) { saddle = Math.max(...cs.map(q => q.saddleM!)); saddleBy = 'crossing'; }
      else if (di.length >= 3) {
        const inner = di.slice(1, -1), cl = inner.map(i => rel(st[i].x, st[i].y)), lat: number[] = [];
        for (const i of inner) for (const o of [10, 15, 20, 25]) for (const sg of [1, -1]) { const px = st[i].x - st[i].uy * (c.half + o) * sg, py = st[i].y + st[i].ux * (c.half + o) * sg; if (!wet(px, py)) lat.push(rel(px, py)); }
        if (lat.length) { saddle = median(cl) - quant(lat, 0.25); saddleBy = 'lateral'; }
      }
      const deficits = crossings.filter(q => (q.intendedClearanceM ?? 0) >= HEADROOM_M && q.clearanceM !== null).map(q => Math.max(0, HEADROOM_M - q.clearanceM!));
      const lifts2 = crossings.filter(q => (q.intendedClearanceM ?? 0) >= HEADROOM_M).map(q => Math.max(0, q.streetLiftM ?? 0));
      const parts: [string, number][] = [['saddle', Math.max(0, saddle)], ['end step', Math.max(0, ...steps.map(v => v ?? 0))], ['clearance', Math.max(0, ...deficits)], ['street under lifted or missing', Math.max(0, ...lifts2)]];
      const worst = parts.reduce((a, b) => (b[1] > a[1] ? b : a));
      // Where the worst defect is: the crossing, the end, or the dry run's middle.
      const pick = (f: (q: Crossing) => number) => crossings.reduce((a, b) => (f(b) > f(a) ? b : a)).at;
      const endAt = (k: 0 | 1) => fromLocal(st[di[k ? di.length - 1 : 0]].x, st[di[k ? di.length - 1 : 0]].y);
      const midAt = fromLocal(st[di[di.length >> 1]].x, st[di[di.length >> 1]].y);
      const at: [number, number] = worst[0] === 'saddle' && saddleBy === 'crossing' ? pick(q => q.saddleM ?? -Infinity)
        : worst[0] === 'clearance' ? pick(q => ((q.intendedClearanceM ?? 0) >= HEADROOM_M && q.clearanceM !== null ? HEADROOM_M - q.clearanceM : -Infinity))
        : worst[0] === 'street under lifted or missing' ? pick(q => ((q.intendedClearanceM ?? 0) >= HEADROOM_M ? q.streetLiftM ?? -Infinity : -Infinity))
        : worst[0] === 'end step' ? endAt((steps[1] ?? 0) > (steps[0] ?? 0) ? 1 : 0) : midAt;
      per.push({ at: [+at[0].toFixed(5), +at[1].toFixed(5)], underMissing: crossings.filter(q => q.underMissing).length, name: c.name, tag: c.tag, carries: c.carries, lengthM: +lengthM.toFixed(1), dryM, class: cls, ...(registeredBy ? { registeredBy } : {}), saddleM: r2(saddle) ?? 0, saddleBy, endStepsM: [r2(steps[0]), r2(steps[1])], endLiftM: [r2(endLift[0]), r2(endLift[1])], clearanceM: crossings.length ? r2(Math.min(...crossings.map(q => q.clearanceM ?? Infinity))) : null, crossings, defectM: r2(worst[1]) ?? 0, defectBy: worst[1] > 0 ? worst[0] : 'none' });
    }
    // One row per viaduct: its worst member, the class most of its length has, every way id.
    const all = members.map(i => dry[i]), worst = per.reduce((a, b) => (b.defectM > a.defectM ? b : a));
    const clsM: Record<string, number> = {}; per.forEach(p => (clsM[p.class] = (clsM[p.class] ?? 0) + p.dryM));
    const cls = Object.entries(clsM).sort((a, b) => b[1] - a[1])[0][0] as Row['class'];
    const pts = all.flatMap(d => d.c.points), mid = all[0].st[all[0].st.length >> 1];
    const share = gebiedShare(pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 40)) === 0));
    const rideNotes = ridePts.filter(p => pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) <= 300)).length;
    const fb = fbSpots.filter(f => pts.some(q => Math.hypot(q[0] - f.p[0], q[1] - f.p[1]) <= f.s.r + 50));
    const priority = 1 + share + Math.min(1, rideNotes / 10) + (fb.length ? 1.5 : 0);
    const dryM = Math.max(...per.map(p => p.dryM));
    const name = per.map(p => p.name).find(Boolean) ?? '';
    rows.push({
      ...worst, class: cls, ...(cls === 'registered' ? { registeredBy: per.find(p => p.registeredBy)?.registeredBy } : {}), name, members: members.length,
      id: `${isRail(worst.carries) ? 'rail' : 'road'}:${all.flatMap(d => d.c.ids).filter(i => i.startsWith('w')).sort()[0] ?? `${store.cellAt(mid.x, mid.y)}@${Math.round(mid.x)},${Math.round(mid.y)}`}`,
      osm: [...new Set(all.flatMap(d => d.c.ids).filter(i => i.startsWith('w')))], lat: worst.at[1], lng: worst.at[0], cell: store.cellAt(...toLocal(worst.at[0], worst.at[1])),
      dryM, gebiedShare: +share.toFixed(2), rideNotes, feedback: fb.map(f => f.s.id), notes: fb.flatMap(f => f.s.notes), priority: +priority.toFixed(2),
      score: +(priority * worst.defectM * (1 + Math.log10(1 + dryM / 10))).toFixed(2),
    });
    if (++done % 50 === 0) console.log(`${done}/${order.length} viaducts measured`);
  }
  if (SHARD) { const f = join(OUT, `viaduct-part${SHARD[0]}.json`); mkdirSync(OUT, { recursive: true }); writeFileSync(f, JSON.stringify({ cells: keys.length, ridePoints: ridePts.length, rows }) + '\n'); console.log(`wrote ${f}: ${rows.length} viaducts`); return; }
  finish(rows, keys.length, ridePts.length);
}

function finish(rows: Row[], cells: number, ridePoints: number): void {
  // Without the feedback places' boost, for the report (how much of a queue place's rank is the queue's).
  const plain = [...rows].sort((a, b) => b.score / b.priority * (b.priority - (b.feedback.length ? 1.5 : 0)) - a.score / a.priority * (a.priority - (a.feedback.length ? 1.5 : 0)));
  plain.forEach((r, i) => (r.rankNoFeedback = i + 1));
  rows.sort((a, b) => b.score - a.score).forEach((r, i) => (r.rank = i + 1));
  const counts: Record<string, { n: number; m: number; defective: number }> = {};
  for (const r of rows) { const t = (counts[r.class] ??= { n: 0, m: 0, defective: 0 }); t.n++; t.m += r.dryM; if (r.defectM >= 1) t.defective++; }
  const byCarries: Record<string, Record<string, number>> = {};
  for (const r of rows) (byCarries[r.carries] ??= {})[r.class] = ((byCarries[r.carries] ??= {})[r.class] ?? 0) + 1;
  const fbRanks = FEEDBACK_GROUND_SPOTS.filter(s => s.kind === 'viaduct' || s.kind === 'bridge' || rows.some(r => r.feedback.includes(s.id))).map(s => ({ id: s.id, notes: s.notes, best: rows.find(r => r.feedback.includes(s.id))?.rank ?? null, bestNoFeedback: rows.some(r => r.feedback.includes(s.id)) ? Math.min(...rows.filter(r => r.feedback.includes(s.id)).map(r => r.rankNoFeedback ?? Infinity)) : null }));
  const g0 = GROUND_SPOTS.map(s => { const p = toLocal(s.lng, s.lat); return { id: s.id, best: rows.find(r => Math.hypot(toLocal(r.lng, r.lat)[0] - p[0], toLocal(r.lng, r.lat)[1] - p[1]) <= 200)?.rank ?? null }; });
  const file = join(OUT, 'viaduct-census.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), cells, ridePoints, method: HELP, counts, byCarries, feedbackRanks: fbRanks, g0Ranks: g0, top: rows.slice(0, TOP).map(r => r.id), rows }, null, 1) + '\n');
  console.log(`wrote ${file}: ${rows.length} viaducts`, JSON.stringify(counts));
  console.log('feedback places near a census row (viaduct and bridge places always listed; null: no dry deck within reach):', JSON.stringify(fbRanks));
  for (const r of rows.slice(0, 30)) console.log(`${String(r.rank).padStart(3)} ${r.score.toFixed(1).padStart(6)} ${r.class.padEnd(13)} ${r.carries.padEnd(8)} ${(r.name || r.tag).slice(0, 28).padEnd(28)} ${r.lat},${r.lng} dry ${r.dryM} m saddle ${r.saddleM} (${r.saddleBy}) steps ${r.endStepsM.join('/')} clear ${r.clearanceM} defect ${r.defectM} (${r.defectBy}) p ${r.priority}${r.notes.length ? ` notes ${r.notes.join(',')}` : ''}`);
}
if (process.argv.includes('--merge')) {
  const parts = [0, 1, 2, 3, 4, 5, 6, 7].map(i => join(OUT, `viaduct-part${i}.json`)).filter(f => existsSync(f)).map(f => JSON.parse(readFileSync(f, 'utf8')));
  finish(parts.flatMap(p => p.rows), parts[0].cells, parts[0].ridePoints);
} else await main();
