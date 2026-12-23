// Where the hand-built models stand (David, 2026-12-19, e383d4e5 Hoofdweg: "building sinking into ground"). A model is one rigid
// box set on the lowest ground within 3 m of its centre, often a courtyard; along a street that climbs 1.3 m its doors drown.
// Per model inside the A10 ring this samples the ground 0.75 m outside its walls every 2 m. Where over BURIED_SHARE of them
// stand over 0.3 m above its floor, it fits a lift, and for a row of houses a slope along the street, and keeps it only where
// that clears the walls without leaving others hanging. A model whose spec names the pavement it was measured from (`zeroAt`)
// stands exactly there. Every other model stays where it is.
// Where that fails, or leaves the front wrong, the floor follows the street alone and the walls run down to the yard (streetBase.ts).
//   npm run stage:model-bases            writes src/canalRecall/ownGround/modelBases.json, prints the distribution before and after
//   npm run check:model-bases            exits 1 when the file is stale, a named model stands in the ground, or more fronts
//                                        stand wrong than in stage-model-bases.known.json (`-- --update` there after a gain)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fromLocal, GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { modelFootprint, outsidePoints, type Placed } from './modelOutline.ts';
import { a10Ring, inRingLL } from './levels/ringCells.ts';
import { fitToStreet, STREET, streetCost, type WallSample } from '../../src/canalRecall/ownGround/streetBase.ts';
import { FOOT } from '../../src/canalRecall/landmarks/modelFoot.ts';
import { ratchet } from '../lib/ratchet.ts';

type V = [number, number];
interface Spec { id: string; chunkPands?: boolean; suppressOsmIds?: string[]; surveyed?: Partial<Placed>; modelUrl: string; assetKind?: string; footprint: { centre: V; lengthMetres: number; widthMetres?: number }; buildingFootprint?: { type: string; coordinates: never } | null }
const FILE = 'src/canalRecall/ownGround/modelBases.json';
const OUT_M = 0.75, STEP_M = 2, DEEP_M = 0.3, BURIED_SHARE = 0.3, GAIN = 0.15, HANG_SHARE = 0.1, LIFT_MAX_M = 3;
/** Only a row of houses follows its street: at least this many buildings over this length, at most this steep. */
const ROW_PANDS = 3, ROW_M = 40, SLOPE_MAX = 0.025;
/** Rows set by the ground along their front, not by the walls all round: the street climbs, but under BURIED_SHARE of the walls drown. */
const SET: Record<string, { lift: number; gx: number; gy: number }> = {
  // De Clercqstraat climbs 0.7 m from Bilderdijkstraat to the Da Costakade bridge: level, the row hung 0.3 m over the pavement at one end
  'clercq-24-40': { lift: 0.16, gx: 0.0139, gy: 0.005 },
  // wide flat monuments on a foot of their own (onFoot in scripts/landmarks/memorial-frame.ts): the foot goes into the ground, the floor lies just over it
  'rembrandtmonument': { lift: -0.12, gx: 0, gy: 0 }, 'slavernijmonument': { lift: -0.15, gx: 0, gy: 0 }, 'spanjemonument': { lift: -0.18, gx: 0, gy: 0 }, 'walraven-van-hall': { lift: -0.2, gx: 0, gy: 0 },
  'rijksmuseum': { lift: -1.3, gx: 0, gy: 0 }, 'de-schreeuw-oosterpark': { lift: 0.12, gx: 0, gy: 0 },
};
/** A hand-built model on a slope says where its y = 0 is (`zeroAt` in its spec: a point on the pavement it was measured from). */
const zeroAt = (id: string): V | undefined => { const p = `scripts/landmarks/${id}-spec.json`; return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as { zeroAt?: V }).zeroAt : undefined; };
/** Left where they are, though the numbers ask for a move: looked at beside the street photo (2026-12-22). */
const KEEP: Record<string, string> = {
  'hotel-de-l-europe': 'a blind reviewer preferred it unmoved: 1.3 m up, its glass verandas over the Amstel stand on a blank white base',
  'singel-381-385': 'beside the street photo its red door and arches stand right; 0.9 m down, the door was half in the pavement (2026-12-23)',
};
const NAMED = [
  { id: 'vdmey-hoofdweg-noord', note: 'e383d4e5 Hoofdweg 449-493: doors and windows half under the pavement' },
  { id: 'roodenburgh-surinamestraat', note: 'anchor 58 m from centroid; 100 % of walls under ground without wall-rise check' },
  { id: 'nieuwe-herengracht-181-235', note: 'east-west 7-pand row (45 m wide); 79 % under ground when lengthMetres alone gated slope' },
  { id: 'epen-hobbemakade', note: 'anchor 65 m from centroid; 70 % of walls under ground before lift' },
  { id: 'lammers-amsteldijk-noord', note: 'anchor 54 m from centroid; 60 % of walls under ground before sloped lift' },
  { id: 'wilhelmina-ruiterstandbeeld', note: 'on the Rokin, beside the steps to the water: 0.6 m of its pedestal in the pavement (2026-12-22)' },
  { id: 'de-duif', note: '65 % of walls under ground; discrete quantile search missed the 0.18 m lift' },
];

const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const ring = a10Ring(), specs = (JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Spec[]).filter(s => !s.chunkPands);
/** Bridges stand on their banks over the water, not on the ground beside them. */
const NOT_GROUNDED = new Set(['blauwbrug', 'magere-brug', 'dorus-theus-brug']);
const TILES = 'public/data/extracts/amsterdam/building-tiles/14', N = 2 ** 14, tiles = new Map<string, Map<string, V[][]>>();
/** One building tile's outlines by id. */
function tileOf(x: number, y: number): Map<string, V[][]> {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) {
    const file = `${TILES}/${key}.geojson.gz`, by = new Map<string, V[][]>();
    if (existsSync(file)) for (const f of JSON.parse(gunzipSync(readFileSync(file)).toString()).features) by.set(String(f.properties.id ?? f.id), (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p: V[][]) => p[0]));
    tiles.set(key, by);
  }
  return tiles.get(key)!;
}
/** Whether a building stands here: the outlines of the building tiles in 20 m squares, a tile read when first asked for. */
const built = new Map<string, V[][]>(), read14 = new Set<string>();
function builtAt(px: number, py: number): boolean {
  const [lng, lat] = fromLocal(px, py), x = Math.floor((lng + 180) / 360 * N), y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N);
  if (!read14.has(`${x}/${y}`)) {
    read14.add(`${x}/${y}`);
    for (const rs of tileOf(x, y).values()) for (const r of rs) {
      const l = r.map(q => toLocal(q[0], q[1]) as V), xs = l.map(q => q[0]), ys = l.map(q => q[1]);
      for (let i = Math.floor(Math.min(...xs) / 20); i <= Math.max(...xs) / 20; i++) for (let j = Math.floor(Math.min(...ys) / 20); j <= Math.max(...ys) / 20; j++) { const k = `${i},${j}`; built.set(k, [...built.get(k) ?? [], l]); }
    }
  }
  return (built.get(`${Math.floor(px / 20)},${Math.floor(py / 20)}`) ?? []).some(r => inRing(px, py, r));
}
/** The street's own surfaces (roads-v1: 500 m cells, 5 cm steps, each point from the last). A paved strip along a front is often not in it (6 m of the
 *  Oudezijds Achterburgwal at the Moulin Rouge), hence the reach; it ends at the next building, and beyond
 *  4 m the street must lie level with the wall's foot: a yard or a landing stage with a street beyond stays one. */
const STREET_REACH_M = [0, 2, 4, 6, 8, 10], roadCells = new Map<string, V[][]>();
function roadRings(key: string): V[][] {
  let got = roadCells.get(key);
  if (!got) {
    const file = `public/data/extracts/amsterdam/roads-v1/cells/${key}.json.gz`;
    got = existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString()).surfaces as { r: number[][] }[]).map(q => { const o: V[] = [], r = q.r[0]; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x / 20, y / 20]); } return o; }) : [];
    roadCells.set(key, got);
  }
  return got;
}
const inRing = (px: number, py: number, r: V[]): boolean => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > py) !== (r[j][1] > py) && px < (r[j][0] - r[i][0]) * (py - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; };
const onStreet = (px: number, py: number): boolean => roadRings(`${Math.floor(px / 500)}_${Math.floor(py / 500)}`).some(r => inRing(px, py, r));
interface Group { anchor: V; pands: number; len: number; b0: number; pts: [number, number, number][]; /** By sample: the public road or pavement lies within STREET_REACH_M (roads-v1), not a yard. */ street: boolean[]; stated?: number }
/** Whether the street lies before a wall: `at` is just outside it, `n` points straight away from it. */
const facesStreet = (at: V, n: V): boolean => STREET_REACH_M.some((m, k) => {
  const x = at[0] + n[0] * m, y = at[1] + n[1] * m;
  return onStreet(x, y) && (m <= 4 || Math.abs(store.surface.ground(x, y) - store.surface.ground(...at)) < DEEP_M) && STREET_REACH_M.slice(0, k).every(d => !builtAt(at[0] + n[0] * d, at[1] + n[1] * d));
});
const groups = new Map<string, Group>(); let bare = 0, traced = 0;
/** Statues and other small monuments: a model without a building outline, at most this long, has a foot instead of walls. */
const MONUMENT_MAX_M = 6, monuments = new Map<string, number>();
for (const s of specs) {
  const anchor = s.surveyed?.anchor ?? s.footprint.centre, g = s.buildingFootprint;
  if (!inRingLL(anchor, ring)) continue;
  const polys: V[][] = g?.type === 'MultiPolygon' ? (g.coordinates as V[][][]).map(p => p[0]) : g?.type === 'Polygon' ? [(g.coordinates as V[][])[0]] : [];
  if (NOT_GROUNDED.has(s.id)) { bare++; continue; }
  if (!polys.length && s.assetKind === 'memorial') {
    const half = Math.max(s.footprint.lengthMetres, s.footprint.widthMetres ?? 0) / 2;
    if (half * 2 > MONUMENT_MAX_M) { bare++; continue; }
    // The lowest ground within 3 m can be the water steps beside it: it stands on the lowest ground under its own foot.
    const [x, y] = toLocal(...anchor), r = Math.min(half / 2, 1); await store.ensureRelief([x - 20, y - 20, x + 20, y + 20]);
    const low = (h: number) => { let z = Infinity; for (const dx of [-h, 0, h]) for (const dy of [-h, 0, h]) z = Math.min(z, store.surface.ground(x + dx, y + dy)); return z; };
    monuments.set(s.id, low(r) - low(3));
    continue;
  }
  // No footprint in the catalogue: the outline comes off the model itself.
  const fp = polys.length ? null : await modelFootprint(`public/canal-drive/${s.modelUrl.replace('./', '')}`, { ...s.surveyed, anchor });
  if (!polys.length && !fp) { bare++; continue; }
  const [x, y] = toLocal(...anchor), rings = polys.map(r => r.map(q => toLocal(q[0], q[1]) as V)), outside = fp ? outsidePoints(fp, toLocal, STEP_M) : [];
  const all = [[x, y] as V, ...rings.flat(), ...outside];
  await store.ensureRelief([Math.min(...all.map(p => p[0])) - 20, Math.min(...all.map(p => p[1])) - 20, Math.max(...all.map(p => p[0])) + 20, Math.max(...all.map(p => p[1])) + 20]);
  let b0 = Infinity; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) b0 = Math.min(b0, store.surface.ground(x + dx, y + dy));
  const inside = (px: number, py: number) => rings.some(r => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) o = !o; } return o; });
  const pts = outside.map(([px, py]) => [px - x, py - y, store.surface.ground(px, py)] as [number, number, number]);
  const street = outside.map(([px, py, nx, ny]) => facesStreet([px, py], [nx, ny]));
  for (const r of rings) {
    const side = r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? 1 : -1;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) continue;
      for (let k = 0, n = Math.max(1, Math.round(l / STEP_M)); k < n; k++) {
        const t = (k + 0.5) / n, px = p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / l * side * OUT_M, py = p[1] + (q[1] - p[1]) * t - (q[0] - p[0]) / l * side * OUT_M;
        if (inside(px, py)) continue;
        pts.push([px - x, py - y, store.surface.ground(px, py)]);
        street.push(facesStreet([px, py], [(q[1] - p[1]) / l * side, -(q[0] - p[0]) / l * side]));
      }
    }
  }
  if (pts.length < 8) { bare++; continue; }
  if (fp) traced++;
  // By id: the two halves of the Hoofdweg block share one anchor. Use the longer footprint axis so east-west rows qualify.
  // One traced on its own outline is a landmark, not a row: it is lifted level, its cornice never follows the street.
  const zero = zeroAt(s.id), stated = zero && +(store.surface.ground(...toLocal(...zero)) - b0).toFixed(2);
  groups.set(s.id, { stated, anchor, pands: fp ? 1 : s.suppressOsmIds?.length ?? 1, len: Math.max(s.footprint.lengthMetres, s.footprint.widthMetres ?? 0), b0, pts, street });
}
/** Share of the walls the ground stands over DEEP_M above the floor (buried), and as far under it (hanging). */
const shares = (over: number[]): [number, number] => [over.filter(v => v > DEEP_M).length / over.length, over.filter(v => v < -DEEP_M).length / over.length];
interface Fit { lift: number; gx: number; gy: number; after: [number, number]; minRise: number; maxRise: number }
/** Exact lowest 0.01 m lift that minimizes buried walls for a given slope without exceeding `hang`. */
function fitSlope(g: Group, hang: number, gx: number, gy: number): Fit {
  const n = g.pts.length, gxR = +gx.toFixed(4), gyR = +gy.toFixed(4);
  const r = g.pts.map(p => p[2] - gxR * p[0] - gyR * p[1]).sort((a, b) => a - b);
  const maxH = Math.floor(hang * n), zMax = maxH >= n ? r[n - 1] : r[maxH] + DEEP_M - 1e-4;
  const liftMax = Math.floor((zMax - g.b0) * 100) / 100;
  const minB = shares(r.map(v => v - (g.b0 + liftMax)))[0];
  const tol = minB <= BURIED_SHARE ? Math.min(BURIED_SHARE, minB + 0.01) : minB + 0.01;
  const maxB = Math.floor(tol * n), zMin = maxB >= n ? r[0] : r[n - 1 - maxB] - DEEP_M + 1e-4;
  const liftMin = Math.ceil((Math.max(r[0], zMin) - g.b0) * 100) / 100;
  const lift = +Math.min(liftMax, liftMin).toFixed(2);
  const rises = g.pts.map(p => lift + gxR * p[0] + gyR * p[1]);
  return { lift, gx: gxR, gy: gyR, after: shares(r.map(v => v - (g.b0 + lift))), minRise: Math.min(...rises), maxRise: Math.max(...rises) };
}
/** The lift that clears the most walls without leaving more than `hang` of them hanging; rows also try a street slope. */
function fit(g: Group, hang: number): Fit {
  let best = fitSlope(g, hang, 0, 0);
  if (g.pands >= ROW_PANDS && g.len >= ROW_M) {
    const n = g.pts.length, c = [0, 1, 2].map(k => g.pts.reduce((a, p) => a + p[k], 0) / n);
    let xx = 20 * n, yy = 20 * n, xy = 0, xz = 0, yz = 0;
    for (const p of g.pts) { const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2]; xx += dx * dx; yy += dy * dy; xy += dx * dy; xz += dx * dz; yz += dy * dz; }
    const det = xx * yy - xy * xy; let gx = (xz * yy - yz * xy) / det, gy = (yz * xx - xz * xy) / det;
    const s = Math.hypot(gx, gy); if (s > SLOPE_MAX) { gx *= SLOPE_MAX / s; gy *= SLOPE_MAX / s; }
    const sloped = fitSlope(g, hang, gx, gy);
    if (sloped.after[0] < best.after[0] - 0.02) best = sloped;
  }
  return best;
}
const out: Record<string, { lift: number; gx: number; gy: number; foot?: number }> = {}, before: number[] = [], after: number[] = [], sunk: Record<string, number> = {}; let moved = 0, toStreet = 0;
for (const [key, g] of [...groups].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
  const now = g.pts.map(p => p[2] - g.b0), [b, h] = shares(now); before.push(...now);
  const over = (): number[] => { const e = out[key]; return e ? g.pts.map((p, i) => now[i] - e.lift - e.gx * p[0] - e.gy * p[1]) : now; };
  const front = (): number => streetCost(over().filter((_, i) => g.street[i]));
  if (g.stated !== undefined) out[key] = { lift: g.stated, gx: 0, gy: 0 };
  else if (SET[key]) out[key] = SET[key];
  else if (!KEEP[key] && b > BURIED_SHARE) {
    const hang = Math.max(HANG_SHARE, h), f = fit(g, hang);
    // Check rise across the walls, not only at the anchor: a multi-pand row's anchor can sit 50+ m from its centroid.
    if (f.maxRise > 0 && f.maxRise <= LIFT_MAX_M && f.minRise >= -LIFT_MAX_M && f.after[0] <= BURIED_SHARE && f.after[0] <= b - GAIN && f.after[1] <= hang) { moved++; out[key] = { lift: f.lift, gx: f.gx, gy: f.gy }; }
  }
  // The ground all round gave no floor, or one that leaves the front wrong: the street's own height.
  if (g.stated === undefined && !SET[key] && !KEEP[key] && front() > STREET.faultCost) {
    const all = g.pts.map((p, i): WallSample => [p[0], p[1], now[i]]), f = fitToStreet(all.filter((_, i) => g.street[i]), all, g.pands >= ROW_PANDS && g.len >= ROW_M);
    if (f && f.cost < front() - STREET.gain) { toStreet++; out[key] = { lift: f.lift, gx: f.gx, gy: f.gy, ...(f.foot > FOOT.deepM - 0.1 ? { foot: +(f.foot + 0.15).toFixed(1) } : {}) }; }
  }
  if (front() > STREET.faultCost) sunk[key] = +front().toFixed(2);
  after.push(...over());
}
let raised = 0;
for (const [id, lift] of monuments) if (lift > DEEP_M && lift <= LIFT_MAX_M) { raised++; out[id] = { lift: +lift.toFixed(2), gx: 0, gy: 0 }; console.log(`monument ${id}: raised ${lift.toFixed(2)} m`); }
const dist = (v: number[]) => [2, 1, 0.5, 0.3, 0.1, -0.1, -0.3, -0.5, -1].map(t => `${t > 0 ? '>' : '<'}${t} m ${(100 * v.filter(w => t > 0 ? w > t : w < t).length / v.length).toFixed(1)} %`).join(', ');
console.log(`${groups.size} models in the ring measured, ${traced} of them on their own outline (${bare} left out: bridges, and monuments under 2.5 m), ${before.length} wall samples`);
console.log(`ground over the floor, before: ${dist(before)}\n                        after: ${dist(after)}`);
console.log(`${moved} models set by the ground all round, ${toStreet} by their street; ${Object.keys(sunk).length} still stand wrong at their street (0 right, 1 every wall over ${DEEP_M} m under it)`);
for (const [id, c] of Object.entries(sunk).sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${c}`);
console.log(`${monuments.size} small monuments: ${raised} stood over ${DEEP_M} m in the ground under their own foot`);
Object.assign(out, SET); // the monuments in it have no walls and were never measured above
/** The models that still stand wrong at their street: the list may only get shorter (`--update` after a gain). */
const KNOWN = 'scripts/own-ground/stage-model-bases.known.json', known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { why: string; models: Record<string, number> } : null;
const sorted = Object.fromEntries(Object.entries(out).sort((a, b) => a[0] < b[0] ? -1 : 1));
const text = `${JSON.stringify(sorted, null, 0).replace(/\},/g, '},\n')}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(FILE, 'utf8') !== text) { console.log(`${FILE} is stale: npm run stage:model-bases`); process.exitCode = 1; }
  for (const n of NAMED) if (!out[n.id]) { console.log(`NAMED model stands in the ground: ${n.id} ${n.note}`); process.exitCode = 1; }
  for (const f of ratchet(known?.models ?? null, sunk, 0.05).fails) { console.log(`${f.key}: ${f.kind}, ${f.why}`); process.exitCode = 1; }
} else writeFileSync(FILE, text);
if (process.argv.includes('--update')) writeFileSync(KNOWN, `${JSON.stringify({ why: 'Hand-built models whose street front stands over or under the pavement, with their cost (streetBase.ts streetCost). May only shrink.', models: ratchet(known?.models ?? null, sunk, 0.05).next }, null, 1)}\n`);
