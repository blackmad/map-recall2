/**
 * IJdock housing, IJdok 51-181/71 (pand 0363100012241985, Zeinstra van Gelderen, 2012): the island's housing block, a U of two
 * 45 m towers whose inner flanks fall at 54-57 degrees to a 16 m middle, so the street front reads as two pointed gables over a
 * valley. Bespoke model on the 3DBAG LoD2.2 shell with the IJdock kit (ijdock-builder.ts: every opening cut into the shell wall
 * it sits on, with reveals and the glass set back).
 *
 *  - street fronts (south-west e12/e15/e16, the south e17, the north-north-east e11): grey-green brick, punched French windows
 *    (glass over a brown lower panel) in a 3.25 m storey grid with a brown sliding shutter beside most of them, and stacked
 *    perforated brown balcony boxes cantilevered 1.1 m off the wall;
 *  - a two-storey shopfront plinth (0-7 m) on the street fronts: glazed bays between brick piers, a transom at 4.1 m, and brown
 *    lattice screens over the upper storey in some bays;
 *  - the water front (east-north-east, e18 and e3): light concrete floor bands with projecting slab lips, ribbon glazing between,
 *    piers every ~8 m.
 *
 * Measurements: rectified Gemeente Amsterdam panoramas (CC BY 4.0) at 20 px/m on the facade-ring frames (artifacts/tall/ijdock-wonen,
 * t from the viewer's left, y up from the 3DBAG ground): plinth top 7.0 m and transom 4.0 m (e15 2025), storey pitch 3.25 m (e15
 * window heads 10.0/13.25/16.5..., e11 rows 2020), window 1.6 x 2.4 m with a 0.9 m brown panel, shutter 0.8 m, box 2.4 x 2.9 m;
 * water front storey pitch 3.2 m with a 0.7 m band (e18 2020 luminance profile: shadow 384-396 px, band 432-446 px, period 64 px).
 * The window layout per column is seeded: the photos show the same vocabulary scattered irregularly, not a readable grid.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import type {Frame} from './nearbar-kit';
import {cut, faces, onPlane, PLANE_TOL, rng, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import source from './ijdock-wonen-footprints.json';

const SRC = source as unknown as Src;

/** Edges of the water front (banded) and the street fronts that carry the shopfront plinth. */
const WATER = new Set([3, 18]);
const PLINTH = new Set([12, 15, 16]);
/** The back fronts: sparse narrow windows, no shutters or balcony boxes. */
const QUIET = new Set([11, 17]);
const PLINTH_TOP = 7.0, TRANSOM = 4.1, STOREY = 3.25, BAND_PITCH = 3.2, BAND = 0.7;

type Deco = {kind: 'shutter' | 'box' | 'lattice' | 'lip'; t0: number; t1: number; y0: number; y1: number};

/** A brick front: punched windows with shutters and balcony boxes on a seeded column layout, over an optional shop plinth. */
export function brickFront(len: number, low: number, top: number, plinth: boolean, seed: number, quiet = false): {wins: Win[]; deco: Deco[][]; boxes: Deco[]} {
  const r = rng(seed), wins: Win[] = [], deco: Deco[][] = [], boxes: Deco[] = [];
  const push = (w: Win, d: Deco[]) => { wins.push(w); deco.push(d); };
  if (plinth && low < 0.5) {
    const n = Math.max(1, Math.round(len / 4.2)), bay = len / n, pier = 0.7;
    for (let k = 0; k < n; k++) {
      const t0 = k * bay + pier / 2, t1 = (k + 1) * bay - pier / 2;
      if (t1 - t0 < 1.2) continue;
      push({t0, t1, y0: 0.2, y1: TRANSOM - 0.1, depth: 0.35, frame: true}, []);
      // a lattice bay's screen stands in for the frame (a frame behind the slats reads as buried to the openings gate)
      const lattice = r() < 0.45;
      push({t0, t1, y0: TRANSOM + 0.15, y1: PLINTH_TOP - 0.25, frame: !lattice}, lattice ? [{kind: 'lattice', t0, t1, y0: TRANSOM + 0.15, y1: PLINTH_TOP - 0.25}] : []);
    }
  }
  const base = plinth ? PLINTH_TOP : 0.5;
  const pitch = 3.4, n = Math.floor((len - 1.0) / pitch);
  if (n < 1) return {wins, deco, boxes};
  const c0 = (len - (n - 1) * pitch) / 2;
  for (let k = 0; k < n; k++) {
    const tc = c0 + pitch * k;
    const boxCol = !quiet && r() < 0.32;
    for (let floor = base; floor + 2.9 <= top - 0.3; floor += STOREY) {
      if (floor < low + 0.3) continue;
      if (boxCol && r() < 0.8) {
        // a perforated brown box, 2.4 m wide, 1.1 m deep, the storey's height; its door is not cut (the closed box hides it,
        // and a door behind it would read as buried to the openings gate)
        boxes.push({kind: 'box', t0: tc - 1.2, t1: tc + 1.2, y0: floor - 0.15, y1: floor + 2.8});
        continue;
      }
      if (r() < (quiet ? 0.5 : 0.1)) continue;
      // the quiet back fronts (south, north-north-east): narrow 1 m windows, no shutters (2018/2025 photos)
      const hw = quiet ? 0.5 : 0.8, w0 = tc - hw, w1 = tc + hw, y0 = floor + 0.45, y1 = floor + 2.85;
      const d: Deco[] = [];
      const s = quiet ? 1 : r();
      if (s < 0.4) d.push({kind: 'shutter', t0: w1 + 0.05, t1: w1 + 0.85, y0: y0 - 0.05, y1: y1 + 0.05});
      else if (s < 0.8) d.push({kind: 'shutter', t0: w0 - 0.85, t1: w0 - 0.05, y0: y0 - 0.05, y1: y1 + 0.05});
      // the French window: a brown lower panel and the glass over it, a 0.1 m brick transom between (one opening each)
      push({t0: w0, t1: w1, y0, y1: y0 + 0.85, back: 'bronze', frame: false}, []);
      push({t0: w0, t1: w1, y0: y0 + 0.95, y1, frame: true}, d);
    }
  }
  return {wins, deco, boxes};
}

/** The water front: ribbon glazing per storey and bay between light floor bands; a slab lip under each band run. */
export function waterFront(len: number, low: number, top: number): {wins: Win[]; deco: Deco[][]; boxes: Deco[]} {
  const wins: Win[] = [], deco: Deco[][] = [];
  const n = Math.max(1, Math.round(len / 7.9)), bay = len / n;
  for (let floor = 0; floor + 1.5 <= top - 0.3; floor += BAND_PITCH) {
    if (floor < low - 0.01) continue;
    const y0 = floor === 0 ? 0.2 : floor + BAND, y1 = floor + BAND_PITCH - 0.05;
    for (let k = 0; k < n; k++) {
      const t0 = k * bay + 0.25, t1 = (k + 1) * bay - 0.25;
      if (t1 - t0 < 1.0) continue;
      wins.push({t0, t1, y0, y1: Math.min(y1, top - 0.3), frame: true, back: 'blue'});  // the light reflective office glass
      deco.push(floor > 0 ? [{kind: 'lip', t0: t0 - 0.25, t1: t1 + 0.25, y0: floor - 0.05, y1: floor + BAND}] : []);
    }
  }
  return {wins, deco, boxes: []};
}

/** Whether the rectangle lies inside one on-plane shell wall of F (corners and edge midpoints, 5 cm in): a window across a seam
 *  between two un-merged wall pieces would be cut in one and hidden behind the other. `holes`: accept merged walls with holes. */
export function inOneWall(surfaces: Surf[], F: Frame, w: {t0: number; t1: number; y0: number; y1: number}, holes = false): boolean {
  const e = 0.05, tm = (w.t0 + w.t1) / 2, ym = (w.y0 + w.y1) / 2;
  const probe = [[w.t0 + e, w.y0 + e], [w.t1 - e, w.y0 + e], [w.t1 - e, w.y1 - e], [w.t0 + e, w.y1 - e], [tm, w.y0 + e], [tm, w.y1 - e], [w.t0 + e, ym], [w.t1 - e, ym]];
  return surfaces.some(x => {
    if (x.type !== 'WallSurface' || (!holes && x.rings.length !== 1) || !onPlane(x, F)) return false;
    // with `holes`, a merged wall's inner rings count too (even-odd over every ring)
    const polys = (holes ? x.rings : x.rings.slice(0, 1)).map(ring => ring.map(p => [(p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1], p[1]]));
    return probe.every(([t, y]) => {
      let inside = false;
      for (const poly of polys) for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [ti, yi] = poly[i], [tj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && t < (tj - ti) * (y - yi) / (yj - yi) + ti) inside = !inside;
      }
      return inside;
    });
  });
}

/** A box `o0`..`o1` in front of F's plane over t0..t1, y0..y1: front, sides, top and bottom (the back is in the wall). */
function box(s: Soup, c: Col, F: Frame, d: Deco, o0: number, o1: number) {
  const {t0, t1, y0, y1} = d;
  s.local(c, F, 0, [
    [[t0, y0, o1], [t1, y0, o1], [t1, y1, o1]], [[t0, y0, o1], [t1, y1, o1], [t0, y1, o1]],          // front
    [[t0, y0, o0], [t0, y0, o1], [t0, y1, o1]], [[t0, y0, o0], [t0, y1, o1], [t0, y1, o0]],          // left
    [[t1, y0, o1], [t1, y0, o0], [t1, y1, o0]], [[t1, y0, o1], [t1, y1, o0], [t1, y1, o1]],          // right
    [[t0, y1, o1], [t1, y1, o1], [t1, y1, o0]], [[t0, y1, o1], [t1, y1, o0], [t0, y1, o0]],          // top
    [[t0, y0, o0], [t1, y0, o0], [t1, y0, o1]], [[t0, y0, o0], [t1, y0, o1], [t0, y0, o1]],          // bottom
  ]);
}

function decorate(s: Soup, F: Frame, d: Deco) {
  if (d.kind === 'box') box(s, 'bronze', F, d, -0.05, 1.1);
  else if (d.kind === 'shutter') box(s, 'bronze', F, d, -0.05, 0.1);   // 10 cm proud: the shell walls bow up to 3 cm
  else if (d.kind === 'lip') box(s, 'white', F, d, -0.05, 0.45);
  else {
    // a brown lattice screen in front of the upper shop glass: vertical slats every 0.3 m on two rails
    const n = Math.floor((d.t1 - d.t0) / 0.3);
    for (let k = 0; k <= n; k++) { const t = d.t0 + (d.t1 - d.t0) * k / n; s.rect('bronze', F, 0, t - 0.04, t + 0.04, d.y0, d.y1, -0.1); }
    s.rect('bronze', F, 0, d.t0, d.t1, d.y0 + 0.9, d.y0 + 0.98, -0.1);
    s.rect('bronze', F, 0, d.t0, d.t1, d.y1 - 0.98, d.y1 - 0.9, -0.1);
  }
}

export function buildIjdockWonen(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = SRC.surfaces;
  const fs: Face[] = faces(SRC);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  // walls on the water front's planes (and its short jogs) are the light concrete bands; every other wall is brick
  const banded = new Set<Surf>();
  const onFront = (x: Surf, F: Frame) => {
    const r = x.rings[0], off = (p: number[]) => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1];
    return x.type === 'WallSurface' && r.every(p => Math.abs(off(p)) < 0.4);
  };
  const markBanded = () => { for (const f of fs) if (f.edge !== null && f.edge <= 10 || f.edge !== null && WATER.has(f.edge)) for (const x of surfaces) if (onFront(x, f.F)) banded.add(x); };
  markBanded();
  let dropped = 0;
  // e15 continues e12's plane (the 3 cm jog between them is under the merge tolerance), so its walls merge into e12's and the
  // two are cut as one 75.7 m front in e12's frame
  const e15 = fs.find(f => f.edge === 15)!;
  for (const f of fs) if (f.edge === 12) f.len = (e15.F.origin[0] - f.F.origin[0]) * f.F.tangent[0] + (e15.F.origin[1] - f.F.origin[1]) * f.F.tangent[1] + e15.len;
  for (const f of fs) {
    if (f.top - f.low < 4 || f.len < 2.5 || f.edge === 15) continue;
    const water = f.edge !== null && WATER.has(f.edge);
    const all = water ? waterFront(f.len, f.low, f.top) : brickFront(f.len, f.low, f.top, f.edge !== null && PLINTH.has(f.edge), 11 + (f.edge ?? 40 + Math.round(f.len)), f.edge !== null && QUIET.has(f.edge));
    // keep a window only if it and its shutter stand on one wall piece
    const keep = all.wins.map((w, k) => inOneWall(surfaces, f.F, w) && all.deco[k].every(d => d.kind !== 'shutter' || inOneWall(surfaces, f.F, d)));
    const wins = all.wins.filter((_, k) => keep[k]), deco = all.deco.filter((_, k) => keep[k]);
    const before = new Set(surfaces);
    // boxes keep 0.3 m of wall each side, so their sides never meet a return wall at an inside corner
    const boxes = all.boxes.filter(d => inOneWall(surfaces, f.F, {...d, t0: d.t0 - 0.3, t1: d.t1 + 0.3}));
    const r = cut(s, surfaces, f.F, wins, w => (banded.has(w) ? 'white' : 'greyBrick'));
    // pieces a banded wall was cut into stay banded
    for (const x of r.rest) if (!before.has(x) && water) banded.add(x);
    surfaces = r.rest; dropped += r.dropped;
    const missed = new Set(r.missed.map(m => m.join(',')));
    for (const d of boxes) decorate(s, f.F, d);
    wins.forEach((w, k) => { if (!missed.has([w.t0, w.t1, w.y0, w.y1].join(','))) for (const d of deco[k]) decorate(s, f.F, d); });
    if (process.env.IJDOCK_DEBUG) console.log('wonen face', f.edge, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped);
  }
  if (process.env.IJDOCK_DEBUG) console.log('ijdock-wonen openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: SRC.nativeRing}, {
    wall: 'greyBrick', roof: 'concrete',
    wallFor: w => (banded.has(w as Surf) ? 'white' : 'greyBrick'),
    roofFor: w => { const ys = w.rings[0].map(p => p[1]); return Math.max(...ys) - Math.min(...ys) < 0.5 ? 'concrete' : 'slate'; },
  });
  s.flush(b);
}
