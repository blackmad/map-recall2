/**
 * Lane blank-walls (2026-12-12) steps 1-2: which walls the game draws with no window, and why.
 *
 *   node --import tsx scripts/look/blank-walls-census.ts --pands <id,...> [--verbose]     per-wall report for named pands
 *   node --import tsx scripts/look/blank-walls-census.ts --tile <x/y> [--tsv <out>] [--limit n]   one z14 tile
 *   node --import tsx scripts/look/blank-walls-census.ts --all [--shard k/n] --tsv <out>          the city's blank street walls only
 *
 * Each pand is meshed on the game's own path (buildFeatureChunk, photo look, walls mode, with the tile's street fronts,
 * the street-appearance profiles and the resident context, as scripts/look/wall-mesh-census.ts does). Pands a model hides
 * (scripts/look/modelCovered.ts) are skipped: the game never shows their generic mesh. Every vertical wall triangle is
 * assigned to the footprint edge it stands on (within 0.6 m, normal within 45 deg), and its area is split by the texture
 * layer it samples: a window cell (bayLook.ts BAY_ENTRIES kind upper/ground/groundDoor/shop) or anything else (a `plain`
 * cell, the flat roof/flat layer, kit layers). Per edge:
 *  - drawnM2     wall area the mesh draws on it;
 *  - winM2 / winUpperM2   area in window cells (all, and above 4 m over the base), a shop front's own panes included;
 *  - party       0.4 m in front of the wall is inside another footprint at least as tall as this wall less 1 m, at >= 3 of
 *                5 points (a party wall: never seen, left out);
 *  - street      a ray from the wall (3 points x normal and +-30 deg) reaches a street or path centreline of
 *                streets-routing.json within 30 m before it meets another footprint.
 * A wall is `blank` when it draws >= 2 m2 and no window cell (and its kit draws no window rows either); `blankUpper` when it is >= 7 m tall, draws window cells and
 * none above 4 m. Cause (first that applies): industrial, shed (garden shed, kiosk, garden room), kitWall, bare (no
 * facade in the styled row), plainWalls (other), narrowFacet (windowlessProbe: the facet cannot hold a window), short
 * (< 2.5 m), other. No writes but `--tsv` and `--write`.
 *
 *   npm run check:blank-walls-houses [-- --write]   the gate: the plain street walls of `GATE_TILES`, per cause, against
 *   scripts/look/blank-walls-houses.json; a count may only fall (`--write` lowers it). The whole city takes 15 min.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import { EXTRACT, type Feature } from '../world/pipeline.ts';
import { groundOpeningRect } from '../../src/canalRecall/houseLine/boxCells.ts';
import { buildFeatureChunk, asPolygons, ORIGIN, meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { windowlessProbe, layoutProbe, curvedFacetProbe, narrowFacetProbe, type Chunk } from '../../src/canalRecall/threeBuildingMesh.ts';
import { BAY_ENTRIES, BAY_LAYER_COUNT } from '../../src/canalRecall/bayLook.ts';
import { modelCoveredIds } from './modelCovered.ts';
import { KITS } from '../../src/canalRecall/landmarkKits.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const loc = (lng: number, lat: number): [number, number] => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
const boxOf = (f: Feature): [number, number, number, number] => {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};
const inRing = (x: number, y: number, r: ReadonlyArray<readonly [number, number]>) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
/** Pands whose landmark or public-building kit draws windows of its own (rows on a hall or a tower): a separate mesh this census does not see. */
const kitWindowed = new Set(KITS.flatMap(k => [...(k.halls ?? []), ...(k.stacks ?? []), ...(k.roofs ?? [])].filter(h => (h as { windows?: unknown }).windows).map(h => short((h as { id?: string; onId?: string }).id ?? (h as { onId?: string }).onId))));
const windowLayer = (l: number) => l < BAY_LAYER_COUNT && BAY_ENTRIES[l].kind !== 'plain';
const cellName = (l: number) => l < BAY_LAYER_COUNT ? `${BAY_ENTRIES[l].archetype}:${BAY_ENTRIES[l].style}:${BAY_ENTRIES[l].kind}${BAY_ENTRIES[l].smooth ? ':smooth' : ''}` : `L${l}`;

// Street and path centrelines (streets-routing.json: path is [lat, lng]), in local metres, on a 50 m grid.
type Seg = [number, number, number, number];
const routing: Array<{ highway: string; path: [number, number][] }> = JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8'));
const segGrid = new Map<string, Seg[]>();
const G = 50, gk = (x: number, y: number) => `${Math.floor(x / G)},${Math.floor(y / G)}`;
for (const s of routing) for (let i = 0; i + 1 < s.path.length; i++) {
  const [x0, y0] = loc(s.path[i][1], s.path[i][0]), [x1, y1] = loc(s.path[i + 1][1], s.path[i + 1][0]);
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 25));
  const keys = new Set<string>(); for (let k = 0; k <= n; k++) keys.add(gk(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n));
  for (const k of keys) { let l = segGrid.get(k); if (!l) segGrid.set(k, l = []); l.push([x0, y0, x1, y1]); }
}
/** Distance along the ray (ox,oy)+t(dx,dy) to the first crossing of the segment set within maxT, or Infinity. */
function rayHit(ox: number, oy: number, dx: number, dy: number, segs: Iterable<Seg>, maxT: number): number {
  let best = Infinity;
  for (const [ax, ay, bx, by] of segs) {
    const ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
    const t = ((ax - ox) * ey - (ay - oy) * ex) / den, s = ((ax - ox) * dy - (ay - oy) * dx) / den;
    if (t > 0.05 && t < maxT && s >= 0 && s <= 1 && t < best) best = t;
  }
  return best;
}
function segsNear(x: number, y: number, r: number): Seg[] {
  const out = new Set<Seg>();
  for (let gx = Math.floor((x - r) / G); gx <= Math.floor((x + r) / G); gx++) for (let gy = Math.floor((y - r) / G); gy <= Math.floor((y + r) / G); gy++) for (const s of segGrid.get(`${gx},${gy}`) ?? []) out.add(s);
  return [...out];
}

const session = new PreviewSession('photo');
const profiles = shellProfiles(REPO_ROOT);
const covered = modelCoveredIds();
type ProbeInfo = { startM: number; bayM: number; row: { axes: number[]; width: number; widths?: number[] }; layer: number };
let probe: Array<{ id: string; len: number; info?: ProbeInfo }> = [];
windowlessProbe.sink = (id, len, _street, info) => probe.push({ id: short(id), len, info });
// `NARROW_FACET_WINDOWS=1`: facets that draw one fitted window instead of plain wall, and by which branch (TSV facetFit).
let fits: Array<{ id: string; len: number; branch: string; scale: number }> = [];
narrowFacetProbe.sink = (id, len, _street, fit) => fits.push({ id: short(id), len, branch: fit.branch, scale: fit.scale });
// `CURVED_FRONTS=1`: the facets a curve gave back to the grid, and the windows that land on them (printed at the end).
const curved = { facets: 0, street: 0, windows: 0, streetWindows: 0, pands: new Set<string>() };
curvedFacetProbe.sink = (id, len, street, windows) => { curved.facets++; curved.windows += windows; curved.pands.add(short(id)); if (street) { curved.street++; curved.streetWindows += windows; } };
process.on('exit', () => { if (curved.facets) console.error(`curvedFronts: ${curved.facets} facets (${curved.street} on street runs) in ${curved.pands.size} pands; windows on them ${curved.windows} (${curved.streetWindows} street)`); });

type Foot = { id: string; h: number; box: [number, number, number, number]; rings: Array<Array<[number, number]>> };
type EdgeRow = {
  id: string; tile: string; route: string; year: number | null; use: string; heightM: number; areaM2: number; edge: number; lenM: number; facesDeg: number;
  mid: [number, number]; drawnM2: number; winM2: number; winUpperM2: number; wallTopM: number; party: boolean; street: boolean; streetM: number;
  blank: boolean; blankUpper: boolean; cause: string; cells: string;
  /** windowlessFacet facets: the run's bay (m), the row's widest window (m), the upper cell. */
  facetBayM: number | ''; facetWinM: number | ''; facetCell: string;
  /** `?narrowFacetWindows`: the branch that drew this facet's window (natural | squeeze) and its squeeze. */
  facetFit: string;
};

function routeOf(p: Record<string, unknown>, b: NonNullable<ReturnType<typeof meshBuildingFor>>): string {
  const e = b.layers && b.layers.upper < BAY_LAYER_COUNT ? BAY_ENTRIES[b.layers.upper] : undefined;
  return typeof p.rowFront === 'string' ? 'row' : p.designUnit ? 'design' : p.kitWall || p.frontCarrier || p.largeTier ? 'kit' : b.industrial ? 'industrial'
    : b.bare ? 'bare' : p.specRecipe || p.houseSpec ? 'spec' : e?.archetype === 'modern' ? 'modern' : 'generic';
}
function buildingCause(p: Record<string, unknown>, b: NonNullable<ReturnType<typeof meshBuildingFor>>): string | null {
  if (b.industrial) return `industrial:${String(p.industrial)}`;
  if (p.gardenShed || p.utilityKiosk || p.gardenRoom) return p.gardenRoom ? 'shed:gardenRoom' : p.utilityKiosk ? 'shed:kiosk' : 'shed:gardenShed';
  if (p.kitWall === 'flat' || p.kitWall === 'plain') return `kitWall:${String(p.kitWall)}`;
  if (b.bare) return 'bare:noFacade';
  if (b.plainWalls) return 'plainWalls';
  return null;
}

async function measure(tile: string, f: Feature, styled: readonly Feature[], ctx: BuildingContextIndex<Feature>, allFeet: Foot[]): Promise<EdgeRow[]> {
  // Only the footprints a 30 m sight line from this pand can meet (a tile holds thousands; looking at all of them per wall took most of the run).
  const fb = boxOf(f), [bx0, by0] = loc(fb[0], fb[1]), [bx1, by1] = loc(fb[2], fb[3]);
  const feet = allFeet.filter(o => o.box[0] < bx1 + 45 && o.box[2] > bx0 - 45 && o.box[1] < by1 + 45 && o.box[3] > by0 - 45);
  const p = f.properties as Record<string, unknown>, id = short(p.id);
  const b = meshBuildingFor(f as never, 'photo');
  if (!b) return [];
  const context = ctx.neighbors([f], g => g.properties.id === f.properties.id);
  const streets = shellStreets(REPO_ROOT, [f] as never);
  probe = []; fits = [];
  const ch = buildFeatureChunk([f] as never, 'photo', 'walls', streets, profiles, context as never) as unknown as Chunk;
  const myProbe = probe.filter(q => q.id === id);
  const range = ch.ranges.find(r => short(r.id) === id) ?? { start: 0, count: ch.vertexCount };
  // A shop front's glass stands in ranges of its own (nearRooms.ts PANE_SUFFIX): a front over the whole wall leaves no window cell on it.
  const glass = ch.ranges.filter(r => short(r.id).startsWith(`${id}:`) && r.id.includes('pane'));
  const base = Number(p.minHeight) || 0, height = Number(p.height) || b.heightM;
  const year = p.constructionYear == null || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
  const bc = buildingCause(p, b), route = routeOf(p, b);
  // Footprint edges (outer and inner rings), outward normals.
  const edges: Array<{ x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number }> = [];
  let areaM2 = 0;
  for (const poly of asPolygons(f.geometry)) poly.forEach((ring, ri) => {
    const r = ring.map(([lng, lat]) => loc(lng, lat));
    let a2 = 0; for (let i = 0; i + 1 < r.length; i++) a2 += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
    areaM2 += (ri === 0 ? 1 : -1) * Math.abs(a2) / 2;
    const ccw = a2 > 0;
    for (let i = 0; i + 1 < r.length; i++) {
      const [x0, y0] = r[i], [x1, y1] = r[i + 1], len = Math.hypot(x1 - x0, y1 - y0); if (len < 0.05) continue;
      // Outward normal: right of travel for a ccw ring.
      const s = ccw ? 1 : -1; edges.push({ x0, y0, x1, y1, len, nx: s * (y1 - y0) / len, ny: -s * (x1 - x0) / len });
    }
  });
  const acc = edges.map(() => ({ drawn: 0, win: 0, winUp: 0, top: 0, cells: new Map<string, number>() }));
  const P = ch.positions, L = ch.layers, I = ch.indices;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], bb = I[t + 1], c = I[t + 2];
    const pane = glass.some(r => a >= r.start && a < r.start + r.count);
    if (!pane && (a < range.start || a >= range.start + range.count)) continue;
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[bb * 3], by = P[bb * 3 + 1], bz = P[bb * 3 + 2], cx = P[c * 3], cy = P[c * 3 + 1], cz = P[c * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n2 = Math.hypot(nx, ny, nz); if (n2 < 1e-9) continue;
    if (Math.abs(nz / n2) > 0.3) continue;
    const area = n2 / 2, mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    let best = -1, bestD = 0.6;
    for (let k = 0; k < edges.length; k++) {
      const e = edges[k]; if ((nx * e.nx + ny * e.ny) / Math.hypot(nx, ny) < 0.7) continue;
      const ex = e.x1 - e.x0, ey = e.y1 - e.y0, s = Math.max(0, Math.min(1, ((mx - e.x0) * ex + (my - e.y0) * ey) / (e.len * e.len)));
      const d = Math.hypot(mx - (e.x0 + s * ex), my - (e.y0 + s * ey)); if (d < bestD) { bestD = d; best = k; }
    }
    if (best < 0) continue;
    const A = acc[best], l = L[a];
    if (pane) { A.win += area; continue; }
    A.drawn += area; A.top = Math.max(A.top, az, bz, cz);
    if (windowLayer(l)) { A.win += area; if (mz > base + 4) A.winUp += area; }
    const cn = cellName(l); A.cells.set(cn, (A.cells.get(cn) ?? 0) + area);
  }
  const others = feet.filter(o => o.id !== id && o.h >= height - 1);
  const near = (x: number, y: number) => others.filter(o => o.rings.some(r => inRing(x, y, r)));
  const out: EdgeRow[] = [];
  edges.forEach((e, k) => {
    const A = acc[k];
    let inside = 0; for (const s of [0.1, 0.3, 0.5, 0.7, 0.9]) if (near(e.x0 + (e.x1 - e.x0) * s + e.nx * 0.4, e.y0 + (e.y1 - e.y0) * s + e.ny * 0.4).length) inside++;
    const party = inside >= 3;
    // Street: rays from three points on the wall, blocked by any other footprint's edge.
    let streetM = Infinity;
    const mxm = (e.x0 + e.x1) / 2, mym = (e.y0 + e.y1) / 2;
    const segs = segsNear(mxm, mym, 35);
    const block: Seg[] = [];
    for (const o of feet) if (o.id !== id) for (const r of o.rings) for (let i = 0; i + 1 < r.length; i++) {
      const [x0, y0] = r[i], [x1, y1] = r[i + 1]; if (Math.min(Math.hypot(x0 - mxm, y0 - mym), Math.hypot(x1 - mxm, y1 - mym)) < 40 + Math.hypot(x1 - x0, y1 - y0)) block.push([x0, y0, x1, y1]);
    }
    if (segs.length) for (const s of [0.2, 0.5, 0.8]) for (const deg of [0, 30, -30]) {
      const ox = e.x0 + (e.x1 - e.x0) * s + e.nx * 0.05, oy = e.y0 + (e.y1 - e.y0) * s + e.ny * 0.05, r = deg * Math.PI / 180;
      const dx = e.nx * Math.cos(r) - e.ny * Math.sin(r), dy = e.nx * Math.sin(r) + e.ny * Math.cos(r);
      const hit = rayHit(ox, oy, dx, dy, segs, 30); if (!(hit < 30)) continue;
      if (rayHit(ox, oy, dx, dy, block, hit) < hit) continue;
      streetM = Math.min(streetM, hit);
    }
    const drawn = A.drawn, kitRows = kitWindowed.has(id) || (!!b.industrial?.windows && e.len >= 4), blank = drawn >= 2 && A.win < 0.05 && !kitRows, wallH = A.top - base;
    const blankUpper = !blank && !kitRows && drawn >= 2 && wallH >= 7 && A.winUp < 0.05;
    let cause = '';
    if (blank || blankUpper) cause = bc ?? (myProbe.some(q => Math.abs(q.len - e.len) < 0.02) ? 'narrowFacet' : e.len < 2.5 ? 'short' : blankUpper ? 'upperOnly' : 'other');
    const pi = myProbe.find(q => Math.abs(q.len - e.len) < 0.02)?.info;
    const fit = fits.find(q => q.id === id && Math.abs(q.len - e.len) < 0.02);
    const piWin = pi ? Math.max(...pi.row.axes.map((_, i) => pi.row.widths?.[i] ?? pi.row.width)) * pi.bayM : 0;
    out.push({ id, tile, route, year, use: String(p.use ?? p.gebruiksdoel ?? p.buildingType ?? ''), heightM: +height.toFixed(1), areaM2: Math.round(areaM2), edge: k, lenM: +e.len.toFixed(2),
      facesDeg: Math.round((Math.atan2(e.nx, e.ny) * 180 / Math.PI + 360) % 360), mid: [+(ORIGIN.lng + mxm / KX).toFixed(6), +(ORIGIN.lat + mym / KY).toFixed(6)],
      drawnM2: +drawn.toFixed(1), winM2: +A.win.toFixed(1), winUpperM2: +A.winUp.toFixed(1), wallTopM: +A.top.toFixed(1), party, street: streetM < 30, streetM: +(streetM < 30 ? streetM : -1).toFixed(1), blank, blankUpper, cause,
      cells: [...A.cells].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([n, a]) => `${n}=${a.toFixed(0)}`).join(' '),
      facetBayM: pi ? +pi.bayM.toFixed(3) : '', facetWinM: pi ? +piWin.toFixed(3) : '', facetCell: pi ? cellName(pi.layer) : '', facetFit: fit ? `${fit.branch}:${fit.scale.toFixed(2)}` : '' });
  });
  return out;
}

function feetOf(styled: readonly Feature[]): Foot[] {
  return styled.map(f => {
    const rings = asPolygons(f.geometry).flatMap(poly => poly.map(ring => ring.map(([lng, lat]) => loc(lng, lat))));
    const xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]);
    return { id: short(f.properties.id), h: Number((f.properties as Record<string, unknown>).height) || 0, rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
}

/** Two tiles stand for the city in the gate: old streets, housing blocks and workshops, about 7,800 pands in a minute. */
const GATE_TILES = ['8415/5385', '8412/5383'];
/** A wall is a finding when it is big enough to see and wide enough for a window. */
const GATE_MIN_M2 = 25;
const gateCause = (r: EdgeRow) => r.street && !r.party && (r.blank || r.blankUpper) && r.drawnM2 >= GATE_MIN_M2 && r.cause !== 'narrowFacet' && r.cause !== 'short' ? r.cause : null;

const pandArg = opt('--pands');
if (pandArg) {
  for (const id of pandArg.split(',')) {
    const tile = session.tileOf(id), rows = await session.rows(tile), styled = rows.map(r => r.styled);
    const ctx = new BuildingContextIndex(styled, boxOf), feet = feetOf(styled);
    const f = styled.find(g => short(g.properties.id) === id);
    if (!f) { console.log(JSON.stringify({ id, tile, error: 'not in styled rows' })); continue; }
    const p = f.properties as Record<string, unknown>, b = meshBuildingFor(f as never, 'photo');
    const keys = Object.keys(p).filter(k => !['id'].includes(k));
    console.log(`\n=== ${id} tile ${tile} covered=${covered.has(id)} route=${b ? routeOf(p, b) : 'none'} cause=${b ? buildingCause(p, b) : ''}`);
    console.log(`props: ${JSON.stringify(Object.fromEntries(keys.filter(k => argv.includes('--verbose') || ['constructionYear', 'height', 'minHeight', 'facade', 'facadeStyle', 'colour', 'buildingType', 'use', 'kitWall', 'industrial', 'gardenShed', 'utilityKiosk', 'houseSpec', 'specRecipe', 'rowFront', 'designUnit', 'largeTier', 'frontCarrier', 'retailTemplate', 'shop'].includes(k)).map(k => [k, typeof p[k] === 'object' ? JSON.stringify(p[k]).slice(0, 200) : p[k]])))}`);
    if (b) console.log(`mesh: bare=${!!b.bare} plainWalls=${!!b.plainWalls} style=${b.style} plainLayer=${b.plainLayer} layers=${JSON.stringify(b.layers ? Object.fromEntries(Object.entries(b.layers).map(([k, v]) => [k, cellName(v as number)])) : null)} industrial=${!!b.industrial} recipe=${!!b.recipe} spec=${!!b.specRecipe} wallHex=${b.wallHex}`);
    // Ground windows (3589e9d3): the extras' grille rows (openings.ground sill/head x groundM over the base) beside the
    // painted ground cell's window (boxCells groundOpeningRect over the storey the cell spans).
    const runs: Array<{ groundM: number; storeyM: number; storeys: number }> = [];
    layoutProbe.sink = (pid, run) => { if (short(pid) === id) runs.push(run as never); };
    const rowsOut = await measure(tile, f, styled, ctx, feet);
    layoutProbe.sink = undefined;
    if (b?.layers && b.openings) {
      const rect = groundOpeningRect(b.layers.ground, 'window', b.openings), g = b.openings.ground, gm = runs[0]?.groundM;
      if (gm !== undefined) console.log(`ground: groundM ${gm.toFixed(2)} | extras window (openings.ground) sill ${(g.sill * gm).toFixed(2)} head ${(g.head * gm).toFixed(2)} width ${g.width.toFixed(3)} bay | painted cell window ${rect ? `bottom ${(rect.v0 * gm).toFixed(2)} top ${(rect.v1 * gm).toFixed(2)} width ${(rect.u1 - rect.u0).toFixed(3)} bay` : 'none'} (m over the base)`);
    }
    for (const r of rowsOut) console.log(`  edge ${r.edge} mid ${r.mid.join(",")} len ${r.lenM} faces ${r.facesDeg} drawn ${r.drawnM2} win ${r.winM2} winUp ${r.winUpperM2} top ${r.wallTopM} party ${r.party} street ${r.street}${r.street ? ` ${r.streetM} m` : ''} ${r.blank ? 'BLANK' : r.blankUpper ? 'BLANK-UPPER' : ''} ${r.cause} | ${r.cells}`);
  }
} else {
  const limit = Number(opt('--limit') ?? Infinity), city = argv.includes('--all') || argv.includes('--gate'), [shard, of] = (opt('--shard') ?? '0/1').split('/').map(Number);
  const root = path.join(EXTRACT, 'building-tiles/14');
  // Biggest tiles first and dealt round, so the shards end at about the same time.
  const gate = argv.includes('--gate'), tiles = gate ? GATE_TILES : !city ? [opt('--tile')!] : fs.readdirSync(root).filter(x => /^\d+$/.test(x)).flatMap(x => fs.readdirSync(path.join(root, x)).map(y => ({ tile: `${x}/${y.split('.')[0]}`, size: fs.statSync(path.join(root, x, y)).size })))
    .sort((a, b) => b.size - a.size || (a.tile < b.tile ? -1 : 1)).filter((_, i) => i % of === shard).map(t => t.tile);
  const all: EdgeRow[] = []; let meshed = 0;
  for (const tile of tiles) {
    // A session keeps every tile it has read: a citywide run takes a new one per tile.
    const rows = await (city ? new PreviewSession('photo') : session).rows(tile), styled = rows.map(r => r.styled);
    const ctx = new BuildingContextIndex(styled, boxOf), feet = feetOf(styled);
    let n = 0, skipped = 0, failed = 0; const t0 = Date.now();
    for (const f of styled) {
      const id = short(f.properties.id);
      if (!/^\d{16}$/.test(id) || covered.has(id)) { skipped++; continue; }
      if (n >= limit) break;
      try {
        const r = await measure(tile, f, styled, ctx, feet); n++;
        for (const e of r) if (!city || (e.street && !e.party && (e.blank || e.blankUpper))) all.push(e); // citywide: only the walls in question
      } catch (e) { failed++; if (failed < 5) console.error(`${id}: ${(e as Error).message}`); }
    }
    meshed += n;
    console.error(`${tile}: ${n} pands meshed, ${skipped} skipped (model-covered or not a BAG pand), ${failed} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  console.error(`${tiles.length} tiles, ${meshed} pands`);
  const tsv = opt('--tsv');
  if (tsv) {
    const cols = Object.keys(all[0] ?? {}) as Array<keyof EdgeRow>;
    fs.writeFileSync(tsv, [cols.join('\t'), ...all.map(r => cols.map(c => Array.isArray(r[c]) ? (r[c] as number[]).join(',') : String(r[c])).join('\t'))].join('\n') + '\n');
  }
  if (gate) {
    const file = path.join(REPO_ROOT, 'scripts/look/blank-walls-houses.json'), had = JSON.parse(fs.readFileSync(file, 'utf8')) as { walls: Record<string, number> };
    const now: Record<string, number> = {}, worst = new Map<string, EdgeRow>();
    for (const r of all) { const c = gateCause(r); if (!c) continue; now[c] = (now[c] ?? 0) + 1; if (r.drawnM2 > (worst.get(c)?.drawnM2 ?? 0)) worst.set(c, r); }
    let red = false;
    for (const c of [...new Set([...Object.keys(had.walls), ...Object.keys(now)])].sort()) {
      const a = had.walls[c] ?? 0, b = now[c] ?? 0, w = worst.get(c);
      console.log(`${c.padEnd(20)} ${b} plain street walls (allowed ${a})${b > a ? `  MORE THAN BEFORE, largest: ${w!.id} at ${w!.mid[1]},${w!.mid[0]}, ${w!.drawnM2} m2` : ''}`);
      red ||= b > a;
    }
    if (argv.includes('--write')) {
      if (red && !argv.includes('--first')) { console.error('not written: the count may only fall'); process.exit(1); }
      fs.writeFileSync(file, JSON.stringify({ ...had, walls: Object.fromEntries(Object.entries(now).sort()) }, null, 1) + '\n');
    } else if (red) process.exit(1);
  }
}
