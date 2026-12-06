/**
 * Republica, Papaverweg 40, Buiksloterham (Amsterdam-Noord; pand 0363100012253630, BAG 2023; Marc Koehler Architects with Loer
 * Architecten): an "urban village" of six volumes on one half-sunken car park, on the old 80 x 80 m factory plot. BAG holds it
 * as one pand, so the 3DBAG LoD2.2 shell carries every volume; each wall is assigned to a volume by the roof behind it.
 *
 *  cafe    the south-west block on the stepped plaza: recycled multicolour brick in tall bays (shop glass under a black transom,
 *          an upper light above), a dark-framed glass storey on top of the brick, and a set-back dark top storey (to 17 m);
 *  tower   the Superlofts tower (27 m): pale green-grey concrete frame, deep loggias with glass rails on every storey, and the
 *          glazed rooftop sauna pavilion (to 34 m);
 *  white   the white profiled-concrete housing block (28 m): a regular grid of tall windows and a few loggias;
 *  hotel   the long east slab (24 m, 20 m at its south end): weathered grey timber boards in storey frames, wide two-light
 *          windows staggered storey by storey, a glazed ground floor;
 *  north   the north strip (12-18 m): dark grey panels, large windows, black balconies on the north-east street front;
 *  corten  the low corten-steel workshop hall (11 m) on the north-east street: a row of steep gables in its front, tall
 *          black-gridded windows.
 *
 * Sources: landmark-brief crops (artifacts/landmark-briefs/republica, Gemeente Amsterdam panoramas CC BY 4.0, rectified at
 * 33 px/m): w01-213 (recording_2025-09-16_07-34-18_00048) the plaza front, w02-33 (recording_2025-09-16_07-53-44_00097) the
 * street front with the corten hall; aimed thumbnails recording_2025-09-16_07-34-18_00045/_00041/_00037,
 * recording_2024-10-21_10-00-27_01417/_01421/_01425, recording_2025-09-16_07-55-04/_07-55-09/_07-55-17 (_07-53-44_00086/_00100),
 * recording_2024-10-22_13-41-09/_13-41-16. Volume programme from the architects' text via e-architect.com.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {cut, PLANE_TOL, Soup, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import {wallPlanes} from './volewijkshof-builder';
import type {Frame} from './nearbar-kit';
import source from './republica-footprints.json';

const SRC = source as unknown as Src;

export type Volume = 'cafe' | 'tower' | 'white' | 'hotel' | 'north' | 'corten' | 'podium';

/** Each volume's wall colour (palette name; tinted in material-slot-tags.ts). */
export const WALL_OF: Record<Volume, Col> = {cafe: 'brick', tower: 'green', white: 'pink', hotel: 'ochre', north: 'slate', corten: 'copper', podium: 'greyBrick'};

type Roof = {ring: number[][]; top: number; vol: Volume};
const centroid = (r: number[][]) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[2], 0) / r.length];

/** Which volume a roof belongs to, from its height and where it stands. */
export function roofVolume(top: number, cx: number, cz: number): Volume {
  if (top < 3) return 'podium';
  if (top > 26.5) return cx > 8 ? 'tower' : 'white';
  if (top < 11.5 && cx > 35) return 'corten';
  if (cz < -15) return 'north';
  if (cx > 28) return 'hotel';
  return 'cafe';
}

/** The plaza deck over the half-sunken car park (m above the 3DBAG ground; the cafe's terrace and the north strip's entrance stairs). */
export const DECK = 1.6;

/** Newell normal (x, z) of a wall ring, as wallPlanes reads it. */
function newell(r: number[][]): [number, number] {
  let nx = 0, nz = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
  return [nx, nz];
}
/** A wall ring facing `out` (x, z). */
const facing = (r: number[][], out: [number, number]) => { const [nx, nz] = newell(r); return nx * out[0] + nz * out[1] >= 0 ? r : [...r].reverse(); };

/**
 * The corten hall (w02-33, recording_2025-09-16_07-53-44_00097, 33 px/m; placed on the camera-matched sheet): its street front on the
 * BAG north-east edge runs 13.0-41.5 m from the edge's east end (the hotel's end wall to the stair before the north strip), eaves
 * 8.3 m, three equal gables over 16.7-41.5 m to 10.6 m and a flat link next to the hotel, 23.5 m deep (the orthophoto's ridge lines;
 * 3DBAG's flat 10.7 m block reaches 22.5-24.2 m back but only 13 m along the street). The 3DBAG block and its walls are replaced.
 */
const NE = {o: [73.843, -2.696], u: [-0.8429, -0.5380], n: [0.5380, -0.8429]};
export const HALL = {t0: 12.96, g0: 16.7, t1: 41.5, depth: 23.5, eave: 8.3, ridge: 10.6, gables: 3};
const hallP = (t: number, y: number, d: number) => [NE.o[0] + NE.u[0] * t - NE.n[0] * d, y, NE.o[1] + NE.u[1] * t - NE.n[1] * d];
/** The hall's gabled outline across its width (t, y), left (east) to right. */
function hallProfile(): [number, number][] {
  const w = (HALL.t1 - HALL.g0) / HALL.gables, out: [number, number][] = [[HALL.t0, HALL.eave]];
  for (let k = 0; k < HALL.gables; k++) out.push([HALL.g0 + w * k, HALL.eave], [HALL.g0 + w * (k + 0.5), HALL.ridge]);
  out.push([HALL.t1, HALL.eave]);
  return out;
}
function hallSurfaces(): Surf[] {
  const prof = hallProfile(), out: Surf[] = [];
  const front = [hallP(HALL.t0, 0, 0), hallP(HALL.t1, 0, 0), ...[...prof].reverse().map(([t, y]) => hallP(t, y, 0))];
  const back = [hallP(HALL.t0, 0, HALL.depth), hallP(HALL.t1, 0, HALL.depth), ...[...prof].reverse().map(([t, y]) => hallP(t, y, HALL.depth))];
  out.push({type: 'WallSurface', rings: [facing(front, [NE.n[0], NE.n[1]])]} as Surf);
  out.push({type: 'WallSurface', rings: [facing(back, [-NE.n[0], -NE.n[1]])]} as Surf);
  for (const [t, sgn] of [[HALL.t0, -1], [HALL.t1, 1]] as const) {
    // the east end fills the hotel end wall's 3DBAG opening over the old hall roof (to 10.78 m at the street, 10.71 m at the back)
    const [h0, h1] = sgn < 0 ? [10.78, 10.71] : [HALL.eave, HALL.eave];
    const side = [hallP(t, 0, 0), hallP(t, 0, HALL.depth), hallP(t, h1, HALL.depth), hallP(t, h0, 0)];
    out.push({type: 'WallSurface', rings: [facing(side, [NE.u[0] * sgn, NE.u[1] * sgn])]} as Surf);
  }
  for (let k = 0; k + 1 < prof.length; k++) {
    const [ta, ya] = prof[k], [tb, yb] = prof[k + 1];
    out.push({type: 'RoofSurface', rings: [[hallP(ta, ya, 0), hallP(tb, yb, 0), hallP(tb, yb, HALL.depth), hallP(ta, ya, HALL.depth)]]} as Surf);
  }
  return out;
}
/** 3DBAG surfaces of the hall (under 11.5 m, between the hotel end wall and the north strip, within the hall's depth): replaced. */
function inHall(x: Surf): boolean {
  const r = x.rings[0];
  if (Math.max(...r.map(p => p[1])) > 11.5) return false;
  return r.every(p => {
    const dx = p[0] - NE.o[0], dz = p[2] - NE.o[1], t = dx * NE.u[0] + dz * NE.u[1], d = -(dx * NE.n[0] + dz * NE.n[1]);
    return t > HALL.t0 - 0.5 && t < HALL.t1 + 0.5 && d > -0.5 && d < HALL.depth + 1.5;
  });
}

/** The plaza deck: the BAG ring at DECK, with its own edge wall wherever no 3DBAG wall stands on the ring below the deck. */
/** The deck edge walls stop 1.5 cm under the deck so the deck stays its own flat sheet (its rim against the 3DBAG walls is no hole). */
const EDGE_GAP = 0.015;
function deckSurfaces(base: Surf[]): Surf[] {
  const ring = (SRC as unknown as {nativeRing: number[][]}).nativeRing;
  const out: Surf[] = [{type: 'RoofSurface', rings: [ring.map(([x, z]) => [x, DECK, z])]} as Surf];
  const walls = base.filter(x => x.type === 'WallSurface');
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // outward: away from the ring's vertex average (the origin)
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let n: [number, number] = [u[1], -u[0]];
    if (n[0] * mid[0] + n[1] * mid[1] < 0) n = [-n[0], -n[1]];
    // the t-intervals of the edge that a 3DBAG wall reaching the ground (and above the deck) already closes; the rest gets an edge wall
    const cov: [number, number][] = [];
    for (const w of walls) {
      const r = w.rings[0];
      const ds = r.map(p => (p[0] - a[0]) * n[0] + (p[2] - a[1]) * n[1]);
      if (Math.max(...ds.map(Math.abs)) > 0.6) continue;
      const ts = r.map(p => (p[0] - a[0]) * u[0] + (p[2] - a[1]) * u[1]), ys = r.map(p => p[1]);
      const t0 = Math.min(...ts), t1 = Math.max(...ts);
      if (t1 > 0 && t0 < L && Math.min(...ys) < 0.3 && Math.max(...ys) > DECK + 0.2) cov.push([Math.max(0, t0), Math.min(L, t1)]);
    }
    cov.sort((p, q) => p[0] - q[0]);
    const P = (tt: number, y: number) => [a[0] + u[0] * tt, y, a[1] + u[1] * tt];
    let t = 0;
    for (const [c0, c1] of [...cov, [L, L] as [number, number]]) {
      if (c0 - t > 0.3) out.push({type: 'WallSurface', rings: [facing([P(t, 0), P(c0, 0), P(c0, DECK - EDGE_GAP), P(t, DECK - EDGE_GAP)], n)]} as Surf);
      t = Math.max(t, c1);
    }
  }
  return out;
}

const BASE: Surf[] = (SRC.surfaces as unknown as Surf[]).filter(x => x.type !== 'GroundSurface' && !inHall(x));
/** Every surface the model starts from: the 3DBAG shell less the hall piece, the hall, the deck. */
const HALL_SURFACES = hallSurfaces();
export const SURFACES: Surf[] = [...BASE, ...HALL_SURFACES, ...deckSurfaces([...BASE, ...HALL_SURFACES])];

const ROOFS: Roof[] = SURFACES.filter(s => s.type === 'RoofSurface').map(s => {
  const ring = s.rings[0], [cx, cz] = centroid(ring), top = Math.max(...ring.map(p => p[1]));
  return {ring, top, vol: HALL_SURFACES.includes(s) ? 'corten' as Volume : roofVolume(top, cx, cz)};
});

const inRing = (ring: number[][], x: number, z: number) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, , zi] = ring[i], [xj, , zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

/** The volume whose highest roof stands over (x, z), 'podium' where none does (plaza, courtyard, car-park walls). */
export function volumeAt(x: number, z: number): Volume {
  let best: Roof | null = null;
  for (const r of ROOFS) if ((!best || r.top > best.top) && inRing(r.ring, x, z)) best = r;
  return best?.vol ?? 'podium';
}

/** The volume behind point t of F (probed 0.6 m inside the wall). */
const volumeBehind = (F: Frame, t: number) => volumeAt(F.origin[0] + F.tangent[0] * t - F.n[0] * 0.6, F.origin[1] + F.tangent[1] * t - F.n[1] * 0.6);

/** A wall surface's volume: probed behind its centroid. */
function wallVolume(s: Surf): Volume {
  const r = s.rings[0], [nx, nz] = newell(r);
  if (Math.max(...r.map(p => p[1])) <= DECK + 0.01) return 'podium';
  const nl = Math.hypot(nx, nz) || 1, [cx, cz] = centroid(r);
  return volumeAt(cx - nx / nl * 0.6, cz - nz / nl * 0.6);
}

/** Each wall's volume, read on the 3DBAG piece before the per-volume merge (a merged plane's centroid can fall in another volume). */
const VOL = new WeakMap<Surf, Volume>();
/** A wall's colour: its volume's, the cafe's set-back top storey in its dark cladding. */
function wallColour(x: Surf): Col {
  const v = VOL.get(x) ?? wallVolume(x);
  return v === 'cafe' && Math.min(...x.rings[0].map(p => p[1])) > 13.5 ? 'bronze' : WALL_OF[v];
}

/** Bays of `pitch` centred on a wall of length len (at least 0.6 m of wall at each end). */
function bays(len: number, pitch: number): number[] {
  const n = Math.floor((len - 1.2) / pitch);
  if (n < 1) return [];
  const t0 = (len - (n - 1) * pitch) / 2;
  return Array.from({length: n}, (_, k) => t0 + pitch * k);
}

/** Overlays laid on the wall face after the windows are cut: rects 3 cm proud, in their own colour. */
type Overlay = {c: Col; t0: number; t1: number; y0: number; y1: number; o?: number; vol?: Volume};
/** A balcony: a slab and a front rail standing `out` metres off the wall. */
type Balcony = {t0: number; t1: number; y: number; out: number};

/** Seeded pseudo-random in [0, 1). */
const rng = (seed: number) => { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };

const G = DECK + 0.25;
/**
 * The cafe front (w01-213; the front stands 3.4 m behind the BAG line, so the crop's 33 px/m reads 0.78 of true size there):
 * twelve bays over the 48.4 m front (4.03 m), windows 2.5 m wide to 6.2 m over the terrace, a black transom at 3.0-3.6 m, brick to
 * 9.5 m, the glass storey to 13.4 m under a dark fascia at 14 m.
 */
const CAFE = {terrace: DECK, bay: 4.03, glassW: 2.5, brickTop: 9.5, glazedTop: 13.4, front: 14.0};
/** Equal bays of about `pitch` filling the wall, centred (the cafe's brick piers run to its corners). */
const fill = (len: number, pitch: number) => { const n = Math.max(1, Math.round(len / pitch)), p = len / n; return Array.from({length: n}, (_, k) => p * (k + 0.5)); };

/** The windows, overlays and balconies of one volume across a wall plane, before the per-window volume filter. */
export function volumeLayout(vol: Volume, len: number, low: number, top: number, brg: number, seed: number, hallAt: {east: number; dir: number} | null = null): {wins: Win[]; over: Overlay[]; balconies: Balcony[]} {
  const wins: Win[] = [], over: Overlay[] = [], balconies: Balcony[] = [], r = rng(seed);
  const street = low < 0.5;
  if (vol === 'cafe') {
    if (top > CAFE.front + 0.5 && low > CAFE.front - 0.6) {
      // the set-back top storey: dark cladding, glass between narrow piers
      if (len > 8) for (const tc of fill(len, CAFE.bay)) wins.push({t0: tc - 1.6, t1: tc + 1.6, y0: low + 0.45, y1: Math.min(top - 0.5, low + 2.6), frame: true});
      return {wins, over, balconies};
    }
    const T = CAFE.terrace;
    const pitch = len / Math.max(1, Math.round(len / CAFE.bay));
    for (const tc of fill(len, CAFE.bay)) {
      const h = CAFE.glassW / 2;
      if (street) {
        wins.push({t0: tc - h, t1: tc + h, y0: T + 0.25, y1: T + 6.2, frame: true});
        over.push({c: 'dark', t0: tc - h, t1: tc + h, y0: T + 3.0, y1: T + 3.6, o: -0.16});
      }
      if (top > CAFE.glazedTop) wins.push({t0: tc - pitch / 2 + 0.2, t1: tc + pitch / 2 - 0.2, y0: CAFE.brickTop + 0.25, y1: CAFE.glazedTop - 0.1, frame: true});
    }
    if (top > CAFE.glazedTop) over.push({c: 'dark', t0: 0.05, t1: len - 0.05, y0: CAFE.brickTop, y1: Math.min(top, CAFE.front) - 0.3, o: PROUD});
    return {wins, over, balconies};
  }
  if (vol === 'tower') {
    if (low > 26) {
      // the rooftop sauna pavilion: glass all round between slim piers
      for (const tc of bays(len, 2.0)) wins.push({t0: tc - 0.9, t1: tc + 0.9, y0: low + 0.6, y1: Math.min(top - 0.6, low + 5.6), frame: true});
      return {wins, over, balconies};
    }
    for (const tc of bays(len, 4.0)) {
      if (street) wins.push({t0: tc - 1.7, t1: tc + 1.7, y0: G, y1: 4.0, frame: true});
      for (let f = 4.5; f + 2.9 <= top - 0.3; f += 3.2) {
        if (f < low + 0.2) continue;
        wins.push({t0: tc - 1.7, t1: tc + 1.7, y0: f + 0.1, y1: f + 2.9, depth: 1.0, frame: true});
        over.push({c: 'canopyGlass', t0: tc - 1.7, t1: tc + 1.7, y0: f + 0.1, y1: f + 1.15, o: -0.08});
      }
    }
    return {wins, over, balconies};
  }
  if (vol === 'white') {
    if (low > 27) return {wins, over, balconies};   // the roof plant room
    const loggia = bays(len, 2.7).map(() => r() < 0.2);
    bays(len, 2.7).forEach((tc, k) => {
      if (street) wins.push({t0: tc - 1.05, t1: tc + 1.05, y0: G, y1: 3.6, frame: true});
      for (let f = 4.0; f + 2.6 <= top - 0.4; f += 3.0) {
        if (f < low + 0.2) continue;
        if (loggia[k]) wins.push({t0: tc - 1.2, t1: tc + 1.2, y0: f + 0.05, y1: f + 2.65, depth: 1.1, back: 'dark', frame: false});
        else wins.push({t0: tc - 0.75, t1: tc + 0.75, y0: f + 0.3, y1: f + 2.6, frame: true});
      }
    });
    return {wins, over, balconies};
  }
  if (vol === 'hotel') {
    for (const tc of bays(len, 3.6)) {
      if (street) wins.push({t0: tc - 1.65, t1: tc + 1.65, y0: G, y1: 3.6, frame: true});
      let k = 0;
      for (let f = 4.0; f + 2.5 <= top - 0.3; f += 3.0, k++) {
        if (f < low + 0.2) continue;
        const s = k % 2 ? 0.45 : -0.45;
        wins.push({t0: tc + s - 1.3, t1: tc + s + 1.3, y0: f + 0.6, y1: f + 2.5, frame: true});
      }
    }
    // the storey frames of the timber modules: a light grey band at every floor
    for (let f = 4.0; f < top - 0.5; f += 3.0) if (f > low + 0.2) over.push({c: 'greyBrick', t0: 0.05, t1: len - 0.05, y0: f - 0.12, y1: f + 0.12, o: PROUD});
    return {wins, over, balconies};
  }
  if (vol === 'north') {
    const ne = brg > 15 && brg < 50;
    // the raised ground storey in light grey panels under the dark upper storeys (w02-33)
    if (low < DECK + 0.5) for (const [y0, y1] of [[0.05, G - 0.03], [G, 3.4], [3.43, 3.95]]) over.push({c: 'stone', t0: 0.05, t1: len - 0.05, y0, y1, o: PROUD});
    bays(len, 3.6).forEach((tc, k) => {
      if (street) wins.push({t0: tc - 1.4, t1: tc + 1.4, y0: G, y1: 3.4, frame: true});
      for (let f = 3.6; f + 2.6 <= top - 0.3; f += 3.0) {
        if (f < low + 0.2) continue;
        wins.push({t0: tc - 1.2, t1: tc + 1.2, y0: f + 0.4, y1: f + 2.6, frame: true});
        if (ne && k % 2 === 0) balconies.push({t0: tc - 1.6, t1: tc + 1.6, y: f, out: 1.3});
      }
    });
    return {wins, over, balconies};
  }
  if (vol === 'corten') {
    // the hall's east end stands against the hotel's end wall: no openings
    if (!hallAt && brg > 100 && brg < 145) return {wins, over, balconies};
    // tall black-gridded workshop windows on a concrete plinth
    // the street front's three windows (w02-33: 0.7-3.4, 4.6-7.3 and 16.9-19.8 m from its east end, 1.0-6.4 m up); elsewhere one a bay
    const ws = hallAt ? [[0.7, 3.4], [4.6, 7.3], [16.9, 19.8]].map(([a, c]) => { const p = hallAt.east + hallAt.dir * a, q = hallAt.east + hallAt.dir * c; return {t0: Math.min(p, q), t1: Math.max(p, q), y0: 1.0, y1: 6.4}; })
      : bays(len, 9.0).map(tc => ({t0: tc - 1.5, t1: tc + 1.5, y0: G, y1: Math.min(top - 1.2, 7.0)}));
    for (const w of ws) {
      if (w.y1 - w.y0 < 2) continue;
      wins.push({...w, frame: true});
      // the black glazing bars across the light (four panes high)
      for (let k = 1; k < 4; k++) { const y = w.y0 + (w.y1 - w.y0) * k / 4; over.push({c: 'frame', t0: w.t0, t1: w.t1, y0: y - 0.03, y1: y + 0.03, o: -0.11}); }
    }
    over.push({c: 'greyBrick', t0: 0.05, t1: len - 0.05, y0: 0, y1: 0.9, o: PROUD});
    return {wins, over, balconies};
  }
  return {wins, over, balconies};
}

const bearing = (f: Face) => (Math.atan2(f.F.n[0], -f.F.n[1]) * 180 / Math.PI + 360) % 360;

export function buildRepublica(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = SURFACES;
  const fs: Face[] = wallPlanes(surfaces).filter(f => f.len >= 2.5 && f.top - f.low >= 2.5);
  // merge coplanar pieces within each volume only: one merged wall keeps one volume's colour
  const groups = new Map<Volume, Surf[]>();
  for (const x of surfaces) { const v = x.type === 'WallSurface' ? wallVolume(x) : 'podium'; groups.set(v, [...(groups.get(v) ?? []), x]); }
  surfaces = [];
  for (const [vol, group] of groups) {
    let g = group;
    for (const f of fs) g = mergePlaneWalls(g, f.F, {planeTol: PLANE_TOL});
    for (const x of g) if (x.type === 'WallSurface') VOL.set(x, vol);
    surfaces.push(...g);
  }
  let dropped = 0, k = 0;
  for (const f of fs) {
    const brg = bearing(f);
    const present = new Set<Volume>();
    for (let t = 0.5; t < f.len; t += 1) present.add(volumeBehind(f.F, t));
    let wins: Win[] = [];
    const over: Overlay[] = [], balconies: Balcony[] = [];
    for (const vol of present) {
      // the hall's street front: where its east end falls along this plane (the plane is the whole north-east edge)
      const h0 = hallP(HALL.g0, 0, 0), onFront = Math.abs(f.F.n[0] * NE.n[0] + f.F.n[1] * NE.n[1]) > 0.999 && Math.abs((h0[0] - f.F.origin[0]) * f.F.n[0] + (h0[2] - f.F.origin[1]) * f.F.n[1]) < 0.3;
      const along = (p: number[]) => (p[0] - f.F.origin[0]) * f.F.tangent[0] + (p[2] - f.F.origin[1]) * f.F.tangent[1];
      const hallAt = vol === 'corten' && onFront ? {east: along(h0), dir: Math.sign(along(hallP(HALL.t1, 0, 0)) - along(h0))} : null;
      const lay = volumeLayout(vol, f.len, f.low, f.top, brg, 41 + k++, hallAt);
      const mine = <R extends {t0: number; t1: number}>(x: R) => volumeBehind(f.F, (x.t0 + x.t1) / 2) === vol && volumeBehind(f.F, x.t0 + 0.2) === vol && volumeBehind(f.F, x.t1 - 0.2) === vol;
      wins.push(...lay.wins.filter(mine));
      over.push(...lay.over.filter(o => o.t1 - o.t0 > f.len - 0.2 || mine(o)).map(o => ({...o, vol})));
      balconies.push(...lay.balconies.filter(mine));
    }
    wins = wins.filter(w => inOneWall(surfaces, f.F, w.y0 > 3 ? {...w, t0: w.t0 - 0.3, t1: w.t1 + 0.3} : w, true));
    const before = surfaces;
    const r = cut(s, surfaces, f.F, wins, wallColour);
    surfaces = r.rest; dropped += r.dropped;
    const taken = wins.filter(w => !r.missed.some(m => m[0] === w.t0 && m[1] === w.t1 && m[2] === w.y0 && m[3] === w.y1));
    // overlays: full-length bands are clipped to the volume's wall runs and step round the windows they would cover
    // in-opening pieces (a transom, glazing bars, a glass rail) only in a window that was cut
    const inTaken = (o: Overlay) => (o.o ?? 0.03) >= 0 || taken.some(w => o.t0 >= w.t0 - 0.01 && o.t1 <= w.t1 + 0.01 && o.y0 >= w.y0 - 0.01 && o.y1 <= w.y1 + 0.01);
    for (const o of over.filter(inTaken)) for (const [a, c] of runsOf(f, o, taken, before)) proud(s, o.c, f.F, a, c, o.y0, o.y1, o.o ?? PROUD);
    // balconies: the slab-and-screen balconies of the north strip read as overhangs to the openings gate on this shell (its upper
    // storeys stand 2 m behind the street plane); left out, the windows carry the front
    void balconies;
    if (process.env.IJDOCK_DEBUG) console.log('rep plane', brg.toFixed(0), f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), [...present].join('/'), 'wins', wins.length, 'dropped', r.dropped);
  }
  if (process.env.IJDOCK_DEBUG) console.log('republica openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: (SRC as unknown as {nativeRing: number[][]}).nativeRing}, {
    wall: 'greyBrick', roof: 'concrete',
    wallFor: w => wallColour(w as unknown as Surf),
    roofFor: w => Math.max(...(w as unknown as Surf).rings[0].map(p => p[1])) <= DECK + 0.01 ? 'greyBrick' : volumeAt(...centroid((w as unknown as Surf).rings[0]) as [number, number]) === 'corten' ? 'slate' : 'concrete',
  });
  s.flush(b);
}

/** Proud overlays stand 9 cm off the wall (clear of the 2-8 cm z-fight bands) as a shallow box closed back to the wall; in-opening
 *  overlays (negative `o`) stay single quads. */
export const PROUD = 0.09;
function proud(s: Soup, c: Col, F: Frame, t0: number, t1: number, y0: number, y1: number, o: number) {
  if (o <= 0) { s.rect(c, F, 0, t0, t1, y0, y1, o); return; }
  const w = 0.005;
  s.local(c, F, 0, [
    [[t0, y0, o], [t1, y0, o], [t1, y1, o]], [[t0, y0, o], [t1, y1, o], [t0, y1, o]],
    [[t0, y1, w], [t0, y1, o], [t1, y1, o]], [[t0, y1, w], [t1, y1, o], [t1, y1, w]],
    [[t0, y0, w], [t1, y0, o], [t0, y0, o]], [[t0, y0, w], [t1, y0, w], [t1, y0, o]],
    [[t0, y0, w], [t0, y0, o], [t0, y1, o]], [[t0, y0, w], [t0, y1, o], [t0, y1, w]],
    [[t1, y0, w], [t1, y1, o], [t1, y0, o]], [[t1, y0, w], [t1, y1, w], [t1, y1, o]],
  ]);
}

/** The t-runs of an overlay band: where its volume's wall stands at mid-band height, minus the windows crossing the band. */
function runsOf(f: Face, o: Overlay, wins: Win[], surfaces: Surf[]): [number, number][] {
  const out: [number, number][] = [];
  const ym = (o.y0 + o.y1) / 2;
  let start: number | null = null;
  const step = 0.1;
  for (let t = o.t0; t <= o.t1 + 1e-6; t += step) {
    const free = !wins.some(w => t > w.t0 - 0.01 && t < w.t1 + 0.01 && w.y0 < o.y1 - 0.01 && w.y1 > o.y0 + 0.01 && (o.o ?? 0.03) > 0)
      && (!o.vol || volumeBehind(f.F, t) === o.vol) && inOneWall(surfaces, f.F, {t0: t - 0.06, t1: t + 0.06, y0: o.y0, y1: o.y1}, true);
    if (free && start === null) start = t;
    if ((!free || t + step > o.t1 + 1e-6) && start !== null) { if (t - start > 0.35) out.push([start + 0.08, (free ? t : t - step) - 0.08]); start = null; }
  }
  return out;
}

/** A balcony slab (0.2 m) and its black front rail, standing `out` off the wall. */
function balcony(s: Soup, F: Frame, bl: Balcony) {
  const P = (t: number, y: number, o: number) => [F.origin[0] + F.tangent[0] * t + F.n[0] * o, y, F.origin[1] + F.tangent[1] * t + F.n[1] * o];
  const {t0, t1, y, out} = bl;
  const quad = (c: Col, a: number[], b2: number[], c2: number[], d: number[]) => { s.tri(c, a, b2, c2); s.tri(c, a, c2, d); };
  quad('dark', P(t0, y, 0), P(t0, y, out), P(t1, y, out), P(t1, y, 0));                     // top
  quad('dark', P(t0, y - 0.2, 0), P(t1, y - 0.2, 0), P(t1, y - 0.2, out), P(t0, y - 0.2, out)); // underside
  quad('dark', P(t0, y - 0.2, out), P(t1, y - 0.2, out), P(t1, y, out), P(t0, y, out));               // slab edge
  quad('dark', P(t0, y, out), P(t1, y, out), P(t1, y + 1.05, out), P(t0, y + 1.05, out));             // rail panel (bars read as a dark screen)
  quad('dark', P(t1, y, out), P(t0, y, out), P(t0, y + 1.05, out), P(t1, y + 1.05, out));
}
