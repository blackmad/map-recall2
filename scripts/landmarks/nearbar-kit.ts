import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wallTop} from './worship-walls';
import type {Wall} from './worship-walls';
import type {Surface} from './worship-shell';

/**
 * Facade kit for the "near-bar" landmark rework. Everything is authored against a wall frame:
 * x runs along the wall tangent (viewer's right when facing the wall from outside), y up, z out of the wall.
 * Every solid has its back face on the wall plane (out = 0) so nothing floats; flat decoration is a thin solid.
 */
export type Frame = {origin: [number, number]; tangent: [number, number]; n: [number, number]};
export const frameOf = (w: Wall): Frame => ({origin: w.origin, tangent: w.tangent, n: w.n});
type Col = string;
/** Depth every solid sinks behind its wall plane (hidden inside the building) so uneven 3DBAG walls still catch it. */
let SINK = 0;
let SINK_N = 0;
let STAGGER = false;
/** `stagger` spreads the back planes of layered solids (see sinkNext); off by default so existing models keep their exact geometry. */
export const setSink = (v: number, stagger = false) => { SINK = v; SINK_N = 0; STAGGER = stagger; };
export const getSink = () => SINK;
/**
 * Sink depth for the next solid: the base sink plus a small deterministic stagger (0-0.2 m in 4.5 cm steps). Layered trims all sink behind the same wall
 * plane, so their hidden back faces would otherwise be exactly coplanar and z-fight wherever the shell lets light in; staggering the back planes keeps
 * the visible fronts untouched (every solid still ends at out + d) and separates the hidden ones.
 */
const sinkNext = () => (SINK > 0 ? SINK + (STAGGER ? ((SINK_N++ * 5) % 7) * 0.045 : 0) : 0);

export function put(b: BuildingTools, f: Frame, g: T.BufferGeometry, t: number, y: number, out: number, colour: Col) {
  g.rotateY(Math.atan2(f.n[0], f.n[1]));
  g.translate(f.origin[0] + f.tangent[0] * t + f.n[0] * out, y, f.origin[1] + f.tangent[1] * t + f.n[1] * out);
  b.add(g, colour as never);
}
/** Box with its back face at `out`, bottom at y, centred at t. */
export function slab(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, colour: Col, out = 0) {
  const k = sinkNext();
  put(b, f, new T.BoxGeometry(w, h, d + k).translate(0, h / 2, (d + k) / 2), t, y, out - k, colour);
}
/** Thin projecting strip (courses of a few cm): front and top faces only, 4 triangles instead of 12; the top runs back into the wall (sunk like `slab`) so the strip stays attached. */
export function ledgeStrip(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, colour: Col, out = 0) {
  const k = sinkNext(), g = new T.BoxGeometry(w, h, d + k).translate(0, h / 2, (d + k) / 2);
  const idx = g.getIndex()!.array as ArrayLike<number>, keep: number[] = [];
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  for (const face of [2, 4]) for (let i = 0; i < 6; i++) keep.push(idx[face * 6 + i]);
  g.setIndex(keep);
  put(b, f, g, t, y, out - k, colour);
}
/** Round-headed slab (rectangle plus half-disc), bottom at y. `segments` is the curve resolution of the half-disc (8 default; small blind arches need 3-4). */
export function archSlab(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, colour: Col, out = 0, segments = 8) {
  const s = new T.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  const k = sinkNext();
  put(b, f, new T.ExtrudeGeometry(s, {depth: d + k, bevelEnabled: false, curveSegments: segments}), t, y, out - k, colour);
}
/** Arched band (round-headed outline of thickness `th`, open at the bottom). */
export function archBand(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, th: number, d: number, colour: Col, out = 0, segments = 8) {
  const r = w / 2, ri = r - th, s = new T.Shape();
  s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0);
  s.lineTo(ri, 0); s.lineTo(ri, h - r); s.absarc(0, h - r, ri, 0, Math.PI, false); s.lineTo(-ri, 0); s.lineTo(-r, 0);
  const k = sinkNext();
  put(b, f, new T.ExtrudeGeometry(s, {depth: d + k, bevelEnabled: false, curveSegments: segments}), t, y, out - k, colour);
}
/** Flat-topped solid polygon in (x,y), extruded outward from the wall. */
export function poly(b: BuildingTools, f: Frame, t: number, y: number, pts: [number, number][], d: number, colour: Col, out = 0,
  holes?: [number, number][][]) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  // openings through the solid (lane mon-gable-cut-20261211: a window across a gable's foot is cut through the gable solid
  // and the wall behind it as one opening); absent or empty: the same shape as before
  for (const h of holes ?? []) s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
  const k = sinkNext();
  put(b, f, new T.ExtrudeGeometry(s, {depth: d + k, bevelEnabled: false}), t, y, out - k, colour);
}
/** Disc facing out of the wall, centre height y. */
export function disc(b: BuildingTools, f: Frame, t: number, y: number, r: number, d: number, colour: Col, out = 0) {
  put(b, f, new T.CylinderGeometry(r, r, d, 20).rotateX(Math.PI / 2).translate(0, 0, d / 2), t, y, out, colour);
}
/** Ring (annulus) facing out of the wall, centre height y. */
export function ringSlab(b: BuildingTools, f: Frame, t: number, y: number, r0: number, r1: number, d: number, colour: Col, out = 0, segments = 20) {
  const s = new T.Shape(); s.absarc(0, 0, r1, 0, Math.PI * 2, false);
  const hole = new T.Path(); hole.absarc(0, 0, r0, 0, Math.PI * 2, true); s.holes.push(hole);
  put(b, f, new T.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: segments}), t, y, out, colour);
}
/** Segmental arch band (flat-ish arc of chord W and rise `rise`) with its springing at y. */
export function segBand(b: BuildingTools, f: Frame, t: number, y: number, W: number, rise: number, th: number, d: number, colour: Col, out = 0) {
  const R = (W * W / 4 + rise * rise) / (2 * rise), n = 12, pts: [number, number][] = [];
  const yo = (x: number) => rise - R + Math.sqrt(R * R - x * x);
  for (let i = 0; i <= n; i++) { const x = -W / 2 + W * i / n; pts.push([x, yo(x)]); }
  for (let i = n; i >= 0; i--) { const x = -W / 2 + W * i / n; pts.push([x, yo(x) - th]); }
  poly(b, f, t, y, pts, d, colour, out);
}
/** Quarter-dome awning hood hanging over an opening: top edge at y+h on the wall, lip `proj` out at y. */
export function awning(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, proj: number, colour: Col) {
  const s = new T.Shape();
  s.moveTo(0, h); s.quadraticCurveTo(proj * 0.95, h, proj, 0); s.lineTo(0, 0); s.lineTo(0, h);
  const g = new T.ExtrudeGeometry(s, {depth: w, bevelEnabled: false, curveSegments: 8});
  // shape x -> outward (z), extrusion z -> along -x; centre on t
  g.rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
  put(b, f, g, t, y, 0, colour);
}
/** Wall-top lookup that falls back to the wall's max when t is outside its polygon. */
export function topAt(w: Wall, t: number) {
  const v = wallTop(w, t);
  return Number.isFinite(v) ? v : Math.max(...w.poly.map(p => p[1]));
}

/**
 * Windows with arched heads in white frames, glazing bars and a sill, spaced evenly along a wall.
 * Sheets stand on distinct layers: frame 8 cm, glass 13 cm, glazing bars 18 cm, sill 20 cm. Everything is a solid that sinks
 * into the wall (slab/archSlab sink their hidden back face), so the assembly still touches the wall and the opening audit
 * reads it as mounted; before 2026-10-20 the layers were 8/11/14 cm, i.e. 3 cm apart, which the coplanar-overlap audit
 * counts as `window/frame 3 cm proud of an unholed wall` (2-3 cm is the tight band that bleeds through in the game).
 */
export function archWindows(b: BuildingTools, f: Frame, ts: number[], o: {y: number; w: number; h: number; wall?: Wall; frame?: Col; glass?: Col; sill?: Col; bars?: number; rows?: number}) {
  const frame = o.frame ?? 'white', glass = o.glass ?? 'glass';
  for (const t of ts) {
    if (o.wall && (topAt(o.wall, t - o.w / 2) < o.y + o.h + 0.3 || topAt(o.wall, t + o.w / 2) < o.y + o.h + 0.3)) continue;
    archSlab(b, f, t, o.y - 0.04, o.w + 0.2, o.h + 0.12, 0.08, frame);
    archSlab(b, f, t, o.y, o.w, o.h, 0.13, glass);
    const bars = o.bars ?? 1;
    for (let k = 1; k <= bars; k++) slab(b, f, t - o.w / 2 + o.w * k / (bars + 1), o.y, 0.05, o.h - o.w / 2, 0.18, frame);
    const rows = o.rows ?? 2;
    for (let r = 1; r <= rows; r++) slab(b, f, t, o.y + (o.h - o.w / 2) * r / (rows + 1), o.w, 0.05, 0.18, frame);
    if (o.sill) slab(b, f, t, o.y - 0.14, o.w + 0.45, 0.1, 0.2, o.sill);
  }
}

/** 5x7 capitals; rows are merged into runs so the sign stays cheap. */
export const GL: Record<string, string[]> = {
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'], // barbizon-palace (BARBIZON lettering)
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], // byzantium (BYZANTIUM lettering)
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'], // sameplace (CAFE SAMEPLACE board)
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  // lower case on the same 7-row grid with the baseline on row 6 (the Booking.com wordmark)
  b: ['10000', '10000', '10110', '11001', '10001', '10001', '11110'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  n: ['00000', '00000', '10110', '11001', '10001', '10001', '10001'],
  g: ['00000', '00000', '01111', '10001', '10001', '10001', '01111', '00001', '01110'], // 9 rows: the tail drops below the baseline
  c: ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10001', '10001'],
  // the AkzoNobel wordmark (akzonobel-center): lower-case z, e and l
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  // the KPN office at the Teleportboulevard (kpn-teleport): the XS4ALL sign and the lower-case kpn wordmark on the roof
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  p: ['00000', '00000', '11110', '10001', '10001', '10001', '11110', '10000', '10000'], // 9 rows: the stem drops below the baseline
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'], // morgan-mees (MORGAN & MEES lettering)
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  // digits (date stones such as the Odeon's "1662", Singel 460)
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
};
/** Letters as solid pixel runs in a wall frame (or crisp sticker-label quads when `b.sign` is provided); back face at `out`. `pxY` (default px) stretches the glyphs vertically. Returns total width. */
export function letters(b: BuildingTools, f: Frame, text: string, t: number, y: number, out: number, px: number, d: number, colour: Col, pxY = px) {
  const total = ([...text].length * 6 - 1) * px;
  if (typeof b.sign === 'function' && pxY === px) {
    const angle = Math.atan2(f.n[0], f.n[1]);
    b.sign(text, f.origin[0] + f.tangent[0] * t + f.n[0] * out, y, f.origin[1] + f.tangent[1] * t + f.n[1] * out, px, colour as never, total, angle);
    return total;
  }
  let u = t - total / 2;
  for (const ch of text) {
    const rows = GL[ch];
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]; let k = 0;
      while (k < 5) {
        if (row[k] !== '1') { k++; continue; }
        let e = k; while (e < 5 && row[e] === '1') e++;
        slab(b, f, u + (k + e) / 2 * px, y + (6 - j) * pxY, (e - k) * px, pxY, d, colour, out);
        k = e;
      }
    }
    u += 6 * px;
  }
  return total;
}

/** Highest roof y at (x,z) across planar roof surfaces (plane interpolation), or null. */
export function roofHeightAt(surfaces: Surface[], x: number, z: number): number | null {
  let best: number | null = null;
  for (const s of surfaces) {
    if (s.type !== 'RoofSurface') continue;
    const r = s.rings[0];
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i], c = r[j];
      if ((a[2] > z) !== (c[2] > z) && x < (c[0] - a[0]) * (z - a[2]) / (c[2] - a[2]) + a[0]) inside = !inside;
    }
    if (!inside) continue;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    if (Math.abs(ny) < 1e-6) continue;
    const y = r[0][1] - (nx * (x - r[0][0]) + nz * (z - r[0][2])) / ny;
    if (best === null || y > best) best = y;
  }
  return best;
}

/** The wall as seen from the open side. wallsOf() flips interior walls (clerestories, upper hall walls)
 * inward because both sides of them are inside the BAG ring; pick the side with the lower roof instead. */
export function faceOut(w: Wall, surfaces: Surface[]): Wall {
  const mx = w.origin[0] + w.tangent[0] * w.length / 2, mz = w.origin[1] + w.tangent[1] * w.length / 2;
  const a = roofHeightAt(surfaces, mx + w.n[0] * 0.5, mz + w.n[1] * 0.5), c = roofHeightAt(surfaces, mx - w.n[0] * 0.5, mz - w.n[1] * 0.5);
  if (a === null || c === null || a <= c + 0.15) return w;
  return {...w, n: [-w.n[0], -w.n[1]], tangent: [-w.tangent[0], -w.tangent[1]], origin: [w.origin[0] + w.tangent[0] * w.length, w.origin[1] + w.tangent[1] * w.length], poly: w.poly.map(p => [w.length - p[0], p[1]] as [number, number])};
}

function inRingXZ(ring: number[][], x: number, z: number) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], c = ring[j];
    if ((a[1] > z) !== (c[1] > z) && x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]) yes = !yes;
  }
  return yes;
}
/** Wall frame on ring edge i -> i+1 (native east/south metres): x = viewer's right facing the wall from outside, z outward. `off` shifts the plane outward. */
export function ringFrame(ring: number[][], i: number, off = 0, into = false): {f: Frame; len: number} {
  const a = ring[i], c = ring[(i + 1) % ring.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const tx = (c[0] - a[0]) / len, tz = (c[1] - a[1]) / len;
  let n: [number, number] = [-tz, tx], tangent: [number, number] = [tx, tz], o = a;
  if (inRingXZ(ring, (a[0] + c[0]) / 2 + n[0] * 0.4, (a[1] + c[1]) / 2 + n[1] * 0.4) !== into) { n = [tz, -tx]; tangent = [-tx, -tz]; o = c; }
  return {f: {origin: [o[0] + n[0] * off, o[1] + n[1] * off], tangent, n}, len};
}
/**
 * Items laid along a ring's outside (curved-wall lettering, bays round a drum): each item `w` metres of perimeter, read left to
 * right facing the wall from outside, the run centred on the ring vertex nearest `c`. Returns, per item, the ring edge under
 * its centre (an index into `ordered`, the ring in the direction ringFrame reads left to right) and its offset `t` along that
 * edge. Pure; moved here from noorderparkbad-builder.ts (2026-11-15, pools2 lane) so every curved front can use it.
 */
export function alongRingPlacements(ring: number[][], c: [number, number], widths: number[]): {ordered: number[][]; at: {edge: number; t: number}[]} {
  const flipped = ringFrame(ring, 0).f.origin[0] !== ring[0][0] || ringFrame(ring, 0).f.origin[1] !== ring[0][1];
  const ord = flipped ? [...ring].reverse() : ring;
  const S: number[] = [0];
  for (let i = 0; i < ord.length; i++) { const a = ord[i], q = ord[(i + 1) % ord.length]; S.push(S[i] + Math.hypot(q[0] - a[0], q[1] - a[1])); }
  const P = S[ord.length];
  let k0 = 0, best = Infinity;
  ord.forEach((p, i) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < best) { best = d; k0 = i; } });
  const total = widths.reduce((s, w) => s + w, 0);
  let s = S[k0] - total / 2;
  const at: {edge: number; t: number}[] = [];
  for (const w of widths) {
    const m = (((s + w / 2) % P) + P) % P;
    let j = 0; while (j < ord.length - 1 && S[j + 1] <= m) j++;
    at.push({edge: j, t: m - S[j]});
    s += w;
  }
  return {ordered: ord, at};
}
/** alongRingPlacements, calling `put` with the frame of the edge under each item's centre. */
export function alongRing(ring: number[][], c: [number, number], items: {ch: string; w: number}[], put: (f: Frame, t: number, ch: string) => void) {
  const {ordered, at} = alongRingPlacements(ring, c, items.map(it => it.w));
  at.forEach((p, k) => put(ringFrame(ordered, p.edge).f, p.t, items[k].ch));
}
/** Median outward offset of the 3DBAG eave vertices along a ring edge: where the shell wall really is. */
export function eaveOffset(ring: number[][], roofs: {rings: number[][][]}[], i: number, u0 = 0.3, u1 = Infinity, reach = 0.8) {
  const a = ring[i], c = ring[(i + 1) % ring.length], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const tx = (c[0] - a[0]) / len, tz = (c[1] - a[1]) / len, {f} = ringFrame(ring, i);
  const offs: number[] = [];
  for (const r of roofs) for (const p of r.rings[0]) {
    const u = (p[0] - a[0]) * tx + (p[2] - a[1]) * tz, o = ((p[0] - a[0]) * tz - (p[2] - a[1]) * tx) * -1;
    const side = (-tz) * f.n[0] + tx * f.n[1] > 0 ? 1 : -1;
    if (u > u0 && u < Math.min(u1, len - 0.3) && Math.abs(o) < reach) offs.push(o * side);
  }
  offs.sort((x, y) => x - y);
  return offs.length ? offs[Math.floor(offs.length / 2)] : 0;
}

/** Ray probe against the shell so details can snap to where the (skirted, uneven) shell wall really is. */
export function wallProbe(shell: T.BufferGeometry[]) {
  const group = new T.Group();
  for (const g of shell) group.add(new T.Mesh(g, new T.MeshBasicMaterial({side: T.DoubleSide})));
  group.updateMatrixWorld(true);
  const rc = new T.Raycaster();
  return {
    /** Outward offset of the shell wall from frame f at (t, y), or null when no wall is within 2 m. */
    offset(f: Frame, t: number, y: number): number | null {
      const reach = 2;
      const o = new T.Vector3(f.origin[0] + f.tangent[0] * t + f.n[0] * reach, y, f.origin[1] + f.tangent[1] * t + f.n[1] * reach);
      rc.set(o, new T.Vector3(-f.n[0], 0, -f.n[1])); rc.far = reach * 2;
      const hit = rc.intersectObject(group, true).find(h => h.distance > 0.001);
      return hit ? reach - hit.distance : null;
    },
    /** Outward offset and unit surface normal (x, y, z; facing along f.n) of whatever the shell presents at (t, y), or null. */
    hit(f: Frame, t: number, y: number): {offset: number; normal: [number, number, number]} | null {
      const reach = 2;
      const o = new T.Vector3(f.origin[0] + f.tangent[0] * t + f.n[0] * reach, y, f.origin[1] + f.tangent[1] * t + f.n[1] * reach);
      rc.set(o, new T.Vector3(-f.n[0], 0, -f.n[1])); rc.far = reach * 2;
      const h = rc.intersectObject(group, true).find(q => q.distance > 0.001);
      if (!h || !h.face) return null;
      const n = h.face.normal.clone();
      if (n.x * f.n[0] + n.z * f.n[1] < 0) n.negate();
      return {offset: reach - h.distance, normal: [n.x, n.y, n.z]};
    },
    /** Frame shifted onto the wall at (t, y). */
    snap(f: Frame, t: number, y: number): Frame {
      const off = this.offset(f, t, y);
      return off === null ? f : {...f, origin: [f.origin[0] + f.n[0] * off, f.origin[1] + f.n[1] * off]};
    },
  };
}

/** Rectangular sash windows: white frame, glazing bars, pale sill and an optional flat lintel. */
/** Front-facing quad at `out` (2 triangles): for glass panes and thin bars whose sides and back are never seen. */
export function facePanel(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, colour: Col, out = 0) {
  put(b, f, new T.PlaneGeometry(w, h).translate(0, h / 2, out), t, y, 0, colour);
}
/** Slab without its back and bottom faces (they sit in the wall or on the sill): 8 triangles instead of 12. */
export function leanSlab(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, colour: Col, out = 0) {
  const k = sinkNext(), g = new T.BoxGeometry(w, h, d + k).translate(0, h / 2, (d + k) / 2);
  const idx = g.getIndex()!.array as ArrayLike<number>, keep: number[] = [];
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (6 indices each)
  for (let face = 0; face < 6; face++) if (face !== 3 && face !== 5) for (let i = 0; i < 6; i++) keep.push(idx[face * 6 + i]);
  g.setIndex(keep);
  put(b, f, g, t, y, out - k, colour);
}
export function sashWindows(b: BuildingTools, f: Frame, ts: number[], o: {lean?: boolean; y: number; w: number; h: number; cols?: number; rows?: number; sill?: Col; lintel?: Col; frame?: Col; glass?: Col; snap?: (f: Frame, t: number, y: number) => Frame | null}) {
  const frame = o.frame ?? 'white', cols = o.cols ?? 2, rows = o.rows ?? 3;
  // Frame 7 cm, glass 12 cm, glazing bars 17 cm (5 cm apart, and every layer sinks its own back face): the old 7/10/13 cm
  // stack put the pane 3 cm in front of the frame, which the coplanar-overlap audit reads as a tight z-fight.
  for (const t of ts) {
    const g = o.snap ? o.snap(f, t, o.y + o.h / 2) : f;
    if (!g) continue;
    if (o.lean) {
      // Lean variant (opt-in, keeps every other model's geometry): glass and bars are single quads, frame and sill drop their hidden faces.
      leanSlab(b, g, t, o.y - 0.06, o.w + 0.26, o.h + 0.12, 0.07, frame);
      facePanel(b, g, t, o.y, o.w, o.h, o.glass ?? 'glass', 0.12);
      for (let k = 1; k < cols; k++) facePanel(b, g, t - o.w / 2 + o.w * k / cols, o.y, 0.045, o.h, frame, 0.17);
      for (let r = 1; r < rows; r++) facePanel(b, g, t, o.y + o.h * r / rows - 0.02, o.w, 0.045, frame, 0.17);
      if (o.sill) ledgeStrip(b, g, t, o.y - 0.17, o.w + 0.5, 0.1, 0.2, o.sill);
      if (o.lintel) leanSlab(b, g, t, o.y + o.h + 0.06, o.w + 0.4, 0.14, 0.14, o.lintel);
      continue;
    }
    slab(b, g, t, o.y - 0.06, o.w + 0.26, o.h + 0.12, 0.07, frame);
    slab(b, g, t, o.y, o.w, o.h, 0.12, o.glass ?? 'glass');
    for (let k = 1; k < cols; k++) slab(b, g, t - o.w / 2 + o.w * k / cols, o.y, 0.045, o.h, 0.17, frame);
    for (let r = 1; r < rows; r++) slab(b, g, t, o.y + o.h * r / rows - 0.02, o.w, 0.045, 0.17, frame);
    if (o.sill) slab(b, g, t, o.y - 0.17, o.w + 0.5, 0.1, 0.2, o.sill);
    if (o.lintel) slab(b, g, t, o.y + o.h + 0.06, o.w + 0.4, 0.14, 0.14, o.lintel);
  }
}

/**
 * A brick pattern panel of nested diamonds (2026-11-15, pools2 lane): Noorderparkbad's entrance piers carry a red diamond
 * lattice laid in brick into white brick (w09-59, w10-40). It was drawn as one X glyph; a reviewer read it as "an X", not a
 * lattice. The pattern is a grid of `cols` x `rows` brick cells: within each `period`-cell tile, a cell is on when its
 * Manhattan distance to the tile centre is a multiple of `step` (concentric diamonds, the tiles' corners joining into the
 * lattice between them). Pure: rows top-down of '0'/'1', like the GL glyphs.
 */
export function diamondLatticeRows(cols: number, rows: number, period = 10, step = 3): string[] {
  const out: string[] = [];
  const h = period / 2;
  for (let j = 0; j < rows; j++) {
    let row = '';
    for (let i = 0; i < cols; i++) {
      // tile coordinates centred on the panel's middle column, so the pattern is symmetric left to right
      const u = (((i - (cols - 1) / 2) % period) + period) % period, v = (((j - (rows - 1) / 2) % period) + period) % period;
      const du = Math.min(u, period - u), dv = Math.min(v, period - v);
      const d = Math.round(du + dv);
      row += d % step === 0 && d <= h * 2 ? '1' : '0';
    }
    out.push(row);
  }
  return out;
}
/**
 * Draw a pattern panel: a background slab (`ground`) w x h with its back on the wall, and the '1' cells of `pattern` as
 * merged horizontal runs standing `d` proud of it in `ink`. `pattern` rows run top-down. Returns the run count.
 */
export function patternPanel(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, pattern: string[], ground: Col, ink: Col, depth = 0.25, d = 0.04, out = 0) {
  slab(b, f, t, y, w, h, depth, ground, out);
  const rows = pattern.length, cols = pattern[0]?.length ?? 0, cw = w / cols, ch = h / rows;
  let n = 0;
  for (let j = 0; j < rows; j++) {
    const row = pattern[j]; let k = 0;
    while (k < cols) {
      if (row[k] !== '1') { k++; continue; }
      let e = k; while (e < cols && row[e] === '1') e++;
      slab(b, f, t - w / 2 + ((k + e) / 2) * cw, y + (rows - 1 - j) * ch, (e - k) * cw, ch, d, ink, out + depth);
      n++; k = e;
    }
  }
  return n;
}
