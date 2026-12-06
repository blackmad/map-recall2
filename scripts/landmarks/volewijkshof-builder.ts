/**
 * Volewijkshof 1-45, Amsterdam-Noord (pand 0363100012243823, 2016): the shopping and housing block on the Van der Pekbuurt edge.
 * Bespoke model on the 3DBAG LoD2.2 shell with the IJdock kit (ijdock-builder.ts: every opening cut into the shell wall it sits
 * on, with reveals and the glass set back).
 *
 *  - dark red-brown brick everywhere, flat roofs (the middle is a roof car park behind a brick parapet);
 *  - a glazed shop plinth (0-4.1 m) under the street fronts (south-west e6/e7, north-west e5) and the all-glass single-storey shop
 *    front e11, a continuous ribbon of glass between thin mullions;
 *  - three storeys of tall punched windows (1.0 x 2.3 m, sill 0.6 m) over the plinth, with recessed loggias (4.2 m wide, 1.4 m
 *    deep) and a few wide windows; ribbon windows along the low wings;
 *  - the chimney-like tower at the north-west corner: a brick slab that flares out on its south-west side and ends in a sloping
 *    top, pierced by oval holes near the top.
 *
 * Measurements: landmark-brief crops (artifacts/landmark-briefs/volewijkshof, Gemeente Amsterdam panoramas CC BY 4.0, rectified):
 * w02-216 (2025-06-30, 42.5 px/m) plinth glass top 3.65-4.1 m, window rows 5.0-7.3, 8.0-10.3, 11.0-13.3 m (floors 4.4 + 3.0 k),
 * windows 1.0 m wide, loggias ~4.6 m; the tower from w05-298 and its thumbnail (2025-06-30): about 21 m (camera-matched against the 14 m block), the
 * north-east edge plumb, the south-west edge leaning out from about 12 m, the top falling to the south-west, three oval holes.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {cut, PLANE_TOL, rng, Soup, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import source from './volewijkshof-footprints.json';

const SRC = source as unknown as Src;
const PLINTH_TOP = 4.1, FLOOR0 = 4.4, STOREY = 3.0;

/** The housing fronts over an optional shop plinth: seeded columns of tall windows, loggias, wide windows; `rails` lists the loggias. */
export function housingFront(len: number, low: number, top: number, shop: boolean, seed: number): {wins: Win[]; rails: Win[]} {
  const r = rng(seed), wins: Win[] = [], rails: Win[] = [];
  if (shop && low < 0.5) {
    const n = Math.max(1, Math.round(len / 5.4)), bay = len / n;
    for (let k = 0; k < n; k++) wins.push({t0: k * bay + 0.3, t1: (k + 1) * bay - 0.3, y0: 0.2, y1: PLINTH_TOP, depth: 0.3, frame: true});
  }
  const base = shop ? FLOOR0 : low < 0.5 ? 0.0 : low;
  const pitch = 2.8, n = Math.floor((len - 0.8) / pitch);
  if (n < 1) return {wins, rails};
  const c0 = (len - (n - 1) * pitch) / 2;
  // column kinds: tall punched window, loggia (spans 1.5 columns, upper storeys), wide window, blank
  const kinds = Array.from({length: n}, () => { const x = r(); return x < 0.6 ? 'tall' : x < 0.75 ? 'loggia' : x < 0.85 ? 'wide' : 'blank'; });
  for (let k = 0; k < n; k++) {
    const tc = c0 + pitch * k;
    for (let floor = base; floor + 2.8 <= top - 0.3; floor += STOREY) {
      if (floor < low + 0.2) continue;
      const kind = kinds[k] === 'loggia' && floor < FLOOR0 - 0.1 ? 'tall' : kinds[k];
      if (kind === 'blank' || r() < 0.08) continue;
      if (kind === 'loggia') {
        if (k + 1 < n && kinds[k + 1] === 'loggia') kinds[k + 1] = 'blank';
        const t0 = tc - 0.9, t1 = tc + 3.3 - 0.9;
        const loggia: Win = {t0, t1, y0: floor + 0.05, y1: floor + 2.65, depth: 1.4, back: 'dark', frame: false};
        wins.push(loggia);
        rails.push(loggia);
      } else if (kind === 'wide') wins.push({t0: tc - 1.1, t1: tc + 1.1, y0: floor + 0.9, y1: floor + 2.5, frame: true});
      else wins.push({t0: tc - 0.5, t1: tc + 0.5, y0: floor + 0.6, y1: floor + 2.9, frame: true});
    }
  }
  return {wins, rails};
}

/** The tower: a brick slab at the north-west corner flaring to the south-west, a sloping top, oval holes right through its top. */
function tower(s: Soup) {
  const c = [-89.6, -32.3], U = [-0.586, 0.81], V = [-0.81, -0.586], half = 1.3, B = 2.3;
  const topAt = (u: number) => 21.0 - (u + B) * (2.0 / 6.5);
  const prof: [number, number][] = [[-B, 0], [B, 0], [B, 12], [4.2, topAt(4.2)], [-B, topAt(-B)]];
  const P = (u: number, y: number, w: number) => [c[0] + U[0] * u + V[0] * w, y, c[1] + U[1] * u + V[1] * w];
  // the oval holes through the top (the photo's three perforations): ellipses cut through both broad faces, lined with brick
  const HOLES: [number, number][] = [[-1.2, 19.2], [0.6, 19.4], [2.4, 18.4]], K = 10, RX = 0.4, RY = 0.55;
  const ring = ([u, y]: [number, number]) => Array.from({length: K}, (_, i) => new T.Vector2(u + RX * Math.cos(2 * Math.PI * i / K), y + RY * Math.sin(2 * Math.PI * i / K)));
  const outer = prof.map(([u, y]) => new T.Vector2(u, y)), holes = HOLES.map(ring);
  const tris = T.ShapeUtils.triangulateShape(outer, holes), pts = [...outer, ...holes.flat()];
  for (const [a, b, d] of tris) {
    s.tri('brick', P(pts[a].x, pts[a].y, half), P(pts[b].x, pts[b].y, half), P(pts[d].x, pts[d].y, half));
    s.tri('brick', P(pts[a].x, pts[a].y, -half), P(pts[d].x, pts[d].y, -half), P(pts[b].x, pts[b].y, -half));
  }
  for (const h of holes) for (let i = 0; i < K; i++) {
    const a = h[i], b = h[(i + 1) % K];
    s.tri('brick', P(a.x, a.y, half), P(a.x, a.y, -half), P(b.x, b.y, -half));
    s.tri('brick', P(a.x, a.y, half), P(b.x, b.y, -half), P(b.x, b.y, half));
  }
  for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    if (a[1] === 0 && b[1] === 0) continue;
    s.tri('brick', P(...a, -half), P(...b, -half), P(...b, half));
    s.tri('brick', P(...a, -half), P(...b, half), P(...a, half));
  }
}

/** Whether a shell surface belongs to the 3DBAG tower (replaced by the bespoke one). */
const inTower = (x: Surf) => x.rings[0].every(p => p[0] > -92 && p[0] < -87.3 && p[2] > -35.8 && p[2] < -29.3 && (x.type !== 'RoofSurface' || p[1] > 15));

/**
 * One frame per distinct wall plane of the shell (its own Newell normal; walls within 0.5 deg and 5 cm share a plane), from the
 * plane's lowest t. The curved south-west front comes as several straight 3DBAG walls at small angles to the BAG edge, so the
 * facade ring's edge frames miss most of them; each wall's own plane takes its openings.
 */
export function wallPlanes(surfaces: Surf[]): Face[] {
  const out: (Face & {off: number})[] = [];
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n: [number, number] = [nx / nl, nz / nl], tangent: [number, number] = [n[1], -n[0]];
    const ts = r.map(p => p[0] * tangent[0] + p[2] * tangent[1]), ys = r.map(p => p[1]);
    const off = r.reduce((a, p) => a + p[0] * n[0] + p[2] * n[1], 0) / r.length;
    const t0 = Math.min(...ts), t1 = Math.max(...ts);
    const same = out.find(f => f.F.n[0] * n[0] + f.F.n[1] * n[1] > Math.cos(0.5 * Math.PI / 180) && Math.abs(f.off - off) < 0.05);
    if (same) {
      const ft0 = same.F.origin[0] * same.F.tangent[0] + same.F.origin[1] * same.F.tangent[1];
      const lo = Math.min(ft0, t0), hi = Math.max(ft0 + same.len, t1);
      same.F = {...same.F, origin: [same.F.tangent[0] * lo + same.F.n[0] * same.off, same.F.tangent[1] * lo + same.F.n[1] * same.off]};
      same.len = hi - lo; same.low = Math.min(same.low, ...ys); same.top = Math.max(same.top, ...ys);
      continue;
    }
    out.push({F: {origin: [tangent[0] * t0 + n[0] * off, tangent[1] * t0 + n[1] * off], tangent, n}, len: t1 - t0, edge: null, low: Math.min(...ys), top: Math.max(...ys), off});
  }
  return out;
}

/** Compass bearing (deg) a wall faces. */
const bearing = (f: Face) => (Math.atan2(f.F.n[0], -f.F.n[1]) * 180 / Math.PI + 360) % 360;

/**
 * The south-west front's east end (e7, t 27.3-64.5 from its west vertex): 3DBAG reconstructs it as a roof wedge sloping from the
 * pavement to 16.5 m with triangular walls under it, standing up to 0.7 m before the real wall line. The 2025 panorama
 * (recording_2025-06-30_07-34-08_00596) shows a flat 14 m roofline and a full four-storey front there, so the wedge's surfaces are
 * replaced by the front wall on the BAG line, a roof strip closing it to the 14 m roof behind, and the end wall cut at 14 m.
 */
const E7 = {o: [-11.8, 22.4], t: [0.8094, 0.5872]};
const e7 = (t: number, y: number, off: number) => [E7.o[0] + E7.t[0] * t - E7.t[1] * off, y, E7.o[1] + E7.t[1] * t + E7.t[0] * off];
const e7Local = (p: number[]) => { const dx = p[0] - E7.o[0], dz = p[2] - E7.o[1]; return {t: dx * E7.t[0] + dz * E7.t[1], off: -dx * E7.t[1] + dz * E7.t[0]}; };
/** A wedge surface: on the e7 line (within 1 m) east of t = 27 and either reaching above 14.2 m or the sloping triangle under it. */
const wedge = (x: Surf) => {
  const r = x.rings[0].map(p => ({...e7Local(p), y: p[1]}));
  if (x.type === 'GroundSurface' || r.some(q => Math.abs(q.off) > 1 || q.t < 27)) return false;
  return r.some(q => q.y > 14.2) || (x.type === 'WallSurface' && r.some(q => q.t > 59 && q.t < 60.5 && q.y > 13.5) && r.some(q => q.t < 28 && q.y < 0.1));
};
/** The shell's own vertex nearest e7(t, y, off) in plan (so the new faces weld to their neighbours), its height set to `y`. */
const snap = (t: number, y: number, off: number) => {
  const q = e7(t, y, off);
  let best = q, d = Infinity;
  for (const x of SRC.surfaces) for (const p of x.rings[0]) { const e = Math.hypot(p[0] - q[0], p[2] - q[2]); if (e < d) { d = e; best = p; } }
  return [best[0], y, best[2]];
};
const A = snap(27.3, 13.9, 0.02), B0 = snap(27.3, 0, 0.02), C0 = snap(64.5, 0, 0.03), C1 = snap(64.5, 14.0, 0.03), D0 = snap(64.5, 0, -0.7), D1 = snap(64.5, 14.0, -0.7), G = snap(59.7, 14.0, -0.61);
const WEDGE_FIX: Surf[] = [
  {type: 'WallSurface', rings: [[A, B0, C0, C1]]},
  {type: 'WallSurface', rings: [[C1, C0, D0, D1]]},
  {type: 'RoofSurface', rings: [[A, C1, D1, G]]},
] as Surf[];

export function buildVolewijkshof(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  // drop the 3DBAG tower above the roof (redrawn below), and straighten the south-west front's east end (redrawn below)
  let surfaces: Surf[] = SRC.surfaces.filter(x => !(inTower(x) && Math.max(...x.rings[0].map(p => p[1])) > 14.5) && !wedge(x));
  const fs: Face[] = wallPlanes([...surfaces, ...WEDGE_FIX]).filter(f => f.len >= 2.5 && f.top - f.low >= 2.5);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  // the redrawn front joins after the merge, so it stays one wall in its own plane (the merge would fold it into its neighbour)
  surfaces.push(...WEDGE_FIX);
  let dropped = 0, k = 0;
  for (const f of fs) {
    const brg = bearing(f), street = brg > 190 && brg < 320;   // the south-west and north-west street sides
    let wins: Win[], rails: Win[] = [];
    if (street && f.top < 6 && f.len > 20 && f.low < 0.5) {
      // the single-storey shop: one ribbon of glass, mullions every 1.5 m
      wins = [{t0: 0.3, t1: f.len - 0.3, y0: 0.2, y1: Math.min(f.top - 0.5, 4.2), depth: 0.3, frame: true}];
    } else if (f.top < 9) {
      wins = [];  // the roof car park's brick parapet walls and ramps
    } else ({wins, rails} = housingFront(f.len, f.low, f.top, street, 23 + k++));
    // 0.6 m of wall each side of an upper-storey window: at the curved front's shallow corners a reveal nearer the end would pierce the next wall plane
    wins = wins.filter(w => inOneWall(surfaces, f.F, w.y0 > 3 ? {...w, t0: w.t0 - 0.6, t1: w.t1 + 0.6} : w, true));
    // and none in a plane's first 2.6 m: where two near-parallel pieces of the curved front overlap in plan, an upper window there
    // sits as near the other piece's plane as its own (the openings gate reads it as past that wall's silhouette)
    wins = wins.filter(w => w.y0 < 3 || w.t0 > 2.6);
    const r = cut(s, surfaces, f.F, wins, () => 'brick');
    surfaces = r.rest; dropped += r.dropped;
    const taken = new Set(wins.filter(w => !r.missed.some(m => m[0] === w.t0 && m[1] === w.t1 && m[2] === w.y0 && m[3] === w.y1)));
    // the loggia's black railing: a top rail at 1.0 m and a bottom rail, 0.12 m inside the opening
    for (const lg of rails) if (taken.has(lg)) {
      s.rect('dark', f.F, 0, lg.t0, lg.t1, lg.y0 + 0.95, lg.y0 + 1.01, -0.12);
      s.rect('dark', f.F, 0, lg.t0, lg.t1, lg.y0 + 0.05, lg.y0 + 0.11, -0.12);
    }
    if (process.env.IJDOCK_DEBUG) console.log('vw plane', brg.toFixed(0), f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped);
  }
  if (process.env.IJDOCK_DEBUG) console.log('volewijkshof openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: (SRC as unknown as {nativeRing: number[][]}).nativeRing}, {
    wall: 'brick', roof: 'concrete',
    wallFor: () => 'brick',
    roofFor: w => { const ys = w.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.5 ? 'concrete' : 'slate'; },
  });
  tower(s);
  s.flush(b);
}
