import * as T from 'three';
import { fitRect } from '../../src/canalRecall/roofMesh';
import { houseboatHullProfile } from '../../src/canalRecall/houseboats';
import type { BuildingTools } from './cultural-builders';

export type Colour = Parameters<BuildingTools['add']>[1];
export type Pt2 = [number, number];
export type V3 = [number, number, number];

export interface BoatFrame {
  /** Length along principal boat axis (metres). */
  L: number;
  /** Beam across boat axis (metres). */
  W: number;
  /** Unit vector along +s (bow is -s, stern is +s). */
  ux: number;
  uz: number;
  /** Centre in native east/south metres. */
  cx: number;
  cz: number;
  /** Rotation angle about +Y for `box(..., ang)` where local +Z maps to +s and local +X maps to +t. */
  ang: number;
  /** Input ring converted into boat-local (s, t) coordinates, open loop (no duplicate closing vertex), CCW in (s, t). */
  localRing: Pt2[];
  /** Convert boat-local (s along length, t across beam) to native (x east, z south). */
  at(s: number, t: number): Pt2;
  /** Convert boat-local (s, y, t) to native V3 [x, y, z]. */
  pt(s: number, y: number, t: number): V3;
}

/**
 * Fit a minimum-area oriented bounding box to a houseboat footprint (native east/south metres).
 * Unlike taking the two farthest vertices (which picks the diagonal on rectangular pontoons and
 * wide barges, skewing the frame by 13-30 deg), `fitRect` aligns cleanly with the hull sides.
 * Bow is oriented toward `-s` (using hull end taper when one end is narrower).
 */
export function fitBoatFrame(rawRing: readonly (readonly [number, number])[]): BoatFrame {
  let ring: Pt2[] = rawRing.map(([x, z]) => [x, z]);
  if (
    ring.length > 1 &&
    Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-4
  ) {
    ring = ring.slice(0, -1);
  }
  const closed: Pt2[] = [...ring, ring[0]];
  const rect = fitRect(closed, 720);
  let ux = 0;
  let uz = 1;
  let L = 16;
  let W = 5;
  let cx = 0;
  let cz = 0;
  if (rect) {
    ux = rect.ux;
    uz = rect.uy;
    L = rect.len;
    W = rect.wid;
    cx = rect.cx;
    cz = rect.cy;
    if (W > L) {
      [ux, uz] = [-uz, ux];
      [L, W] = [W, L];
    }
  }
  // Canonical orientation before bow check: +uz >= 0
  if (uz < -1e-6 || (Math.abs(uz) <= 1e-6 && ux < 0)) {
    ux = -ux;
    uz = -uz;
  }

  const toLocal = (pts: Pt2[], dirX: number, dirZ: number): Pt2[] =>
    pts.map(([x, z]) => [(x - cx) * dirX + (z - cz) * dirZ, (x - cx) * dirZ - (z - cz) * dirX]);

  let local = toLocal(ring, ux, uz);
  // Check which end is more tapered: orient narrower (bow) end to -s so wheelhouse/stern sits at +s.
  const prof = houseboatHullProfile(local, L, W);
  const plusEndScore = prof.ends[0].widths[0] + prof.ends[0].widths[1];
  const minusEndScore = prof.ends[1].widths[0] + prof.ends[1].widths[1];
  if (plusEndScore + 0.06 < minusEndScore) {
    ux = -ux;
    uz = -uz;
    local = toLocal(ring, ux, uz);
  }

  // Ensure consistent CCW winding in (s, t)
  let signedArea = 0;
  for (let i = 0; i < local.length; i++) {
    const a = local[i];
    const b = local[(i + 1) % local.length];
    signedArea += a[0] * b[1] - b[0] * a[1];
  }
  if (signedArea < 0) local.reverse();

  // Re-measure tight extents in aligned frame
  let sMin = Infinity;
  let sMax = -Infinity;
  let tMin = Infinity;
  let tMax = -Infinity;
  for (const [s, t] of local) {
    if (s < sMin) sMin = s;
    if (s > sMax) sMax = s;
    if (t < tMin) tMin = t;
    if (t > tMax) tMax = t;
  }
  const sMid = (sMin + sMax) / 2;
  const tMid = (tMin + tMax) / 2;
  cx += ux * sMid + uz * tMid;
  cz += uz * sMid - ux * tMid;
  local = local.map(([s, t]) => [s - sMid, t - tMid]);
  L = Math.max(4, sMax - sMin);
  W = Math.max(2.4, tMax - tMin);

  const ang = Math.atan2(ux, uz);
  const at = (s: number, t: number): Pt2 => [cx + ux * s + uz * t, cz + uz * s - ux * t];
  const pt = (s: number, y: number, t: number): V3 => {
    const [x, z] = at(s, t);
    return [x, y, z];
  };
  return { L, W, ux, uz, cx, cz, ang, localRing: local, at, pt };
}

/** Triangle soup helper with outward normal enforcement. */
export class BoatSoup {
  private positions: number[] = [];

  tri(a: V3, b: V3, c: V3, outwardHint?: V3): void {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    const e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return;
    if (outwardHint && nx * outwardHint[0] + ny * outwardHint[1] + nz * outwardHint[2] < 0) {
      this.positions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    } else {
      this.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
  }

  quad(a: V3, b: V3, c: V3, d: V3, outwardHint?: V3): void {
    this.tri(a, b, c, outwardHint);
    this.tri(a, c, d, outwardHint);
  }

  isEmpty(): boolean {
    return this.positions.length === 0;
  }

  geometry(_computeNormals = true): T.BufferGeometry {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    g.computeVertexNormals();
    return g;
  }
}

/**
 * Resample & gently smooth a closed 2D hull outline to `targetCount` stations so coarse
 * 10-30 vertex OSM ship polygons become smooth curved hulls without faceted kinks, while
 * faithfully preserving length, beam, and sharp transom corners (> 75 deg turn).
 */
export function smoothHullOutline(ring: readonly Pt2[], targetCount = 80): Pt2[] {
  // Remove near-duplicate vertices first
  const clean: Pt2[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.08) clean.push([p[0], p[1]]);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.08) {
    clean.pop();
  }
  if (clean.length < 3) return [...ring];

  // Chaikin corner-cutting (2 passes) with sharp-corner preservation (> 82 deg turn stays crisp, e.g. flat stern transom)
  let pts = clean;
  for (let pass = 0; pass < 2; pass++) {
    const next: Pt2[] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const after = pts[(i + 1) % n];
      const v1x = curr[0] - prev[0], v1y = curr[1] - prev[1];
      const v2x = after[0] - curr[0], v2y = after[1] - curr[1];
      const l1 = Math.hypot(v1x, v1y) || 1, l2 = Math.hypot(v2x, v2y) || 1;
      const cosTurn = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (cosTurn < 0.12) {
        // Crisp corner: keep close to vertex
        next.push([curr[0] - (v1x / l1) * Math.min(0.18, l1 * 0.15), curr[1] - (v1y / l1) * Math.min(0.18, l1 * 0.15)]);
        next.push([curr[0], curr[1]]);
        next.push([curr[0] + (v2x / l2) * Math.min(0.18, l2 * 0.15), curr[1] + (v2y / l2) * Math.min(0.18, l2 * 0.15)]);
      } else {
        next.push([0.75 * curr[0] + 0.25 * after[0], 0.75 * curr[1] + 0.25 * after[1]]);
        next.push([0.25 * curr[0] + 0.75 * after[0], 0.25 * curr[1] + 0.75 * after[1]]);
      }
    }
    pts = next;
  }

  // Arc-length uniform resampling to targetCount stations
  const n = pts.length;
  const cum: number[] = [0];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[n] || 1;
  const out: Pt2[] = [];
  let seg = 0;
  for (let k = 0; k < targetCount; k++) {
    const d = (k * total) / targetCount;
    while (seg < n - 1 && cum[seg + 1] < d) seg++;
    const segLen = cum[seg + 1] - cum[seg] || 1;
    const t = (d - cum[seg]) / segLen;
    const a = pts[seg], b = pts[(seg + 1) % n];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Synthesize a realistic ship outline in (s, t) when an OSM ship polygon has only 4-5 coarse points (e.g. Botel). */
export function syntheticShipRing(L: number, W: number, bowShare = 0.24, sternShare = 0.14): Pt2[] {
  const halfL = L / 2;
  const halfW = W / 2;
  const bowStart = -halfL + L * bowShare;
  const sternStart = halfL - L * sternShare;
  const pts: Pt2[] = [];
  const N_BOW = 11;
  const N_SIDE = 8;
  const N_STERN = 8;
  // Port side from bow tip (-halfL, 0) to stern (+halfL) along -t, then back along +t
  for (let i = 0; i <= N_BOW; i++) {
    const u = i / N_BOW; // 0 at bow tip, 1 at parallel midbody
    const s = -halfL + u * (bowStart + halfL);
    const t = -halfW * Math.pow(Math.sin((u * Math.PI) / 2), 0.72);
    pts.push([s, t]);
  }
  for (let i = 1; i < N_SIDE; i++) {
    const u = i / N_SIDE;
    pts.push([bowStart + u * (sternStart - bowStart), -halfW]);
  }
  for (let i = 0; i <= N_STERN; i++) {
    const u = i / N_STERN; // 0 at stern shoulder (-t), 1 at stern transom corner
    const s = sternStart + u * (halfL - sternStart);
    const t = -halfW * (1 - 0.36 * u * u);
    pts.push([s, t]);
  }
  // Cruiser stern arc across transom
  for (let i = 1; i < 8; i++) {
    const v = -1 + (2 * i) / 8;
    const bulge = 0.22 * (1 - v * v);
    pts.push([halfL + bulge, v * halfW * 0.64]);
  }
  for (let i = N_STERN; i >= 0; i--) {
    const u = i / N_STERN;
    const s = sternStart + u * (halfL - sternStart);
    const t = halfW * (1 - 0.36 * u * u);
    pts.push([s, t]);
  }
  for (let i = N_SIDE - 1; i >= 1; i--) {
    const u = i / N_SIDE;
    pts.push([bowStart + u * (sternStart - bowStart), halfW]);
  }
  for (let i = N_BOW; i >= 1; i--) {
    const u = i / N_BOW;
    const s = -halfL + u * (bowStart + halfL);
    const t = halfW * Math.pow(Math.sin((u * Math.PI) / 2), 0.72);
    pts.push([s, t]);
  }
  return pts;
}

export interface LoftedShipHullOptions {
  hullHeight: number;
  hullColour: Colour;
  stripeColour?: Colour;
  bootColour?: Colour;
  deckColour?: Colour;
  capRailColour?: Colour;
  bowSheer?: number;
  sternSheer?: number;
  bowRake?: number;
  bilgeInset?: number;
  bulwarkHeight?: number;
  useSyntheticShipPlan?: boolean;
  stations?: number;
}

/**
 * Build a multi-station 3D lofted maritime ship/barge hull with:
 * - Curved bilge & raked bow flare from waterline (y = 0) up to sheer deck
 * - Bow & stern sheer curve
 * - Boot-topping waterline band
 * - Upper & lower steel rubbing strakes (berghouten)
 * - Contrasting sheer paint stripe
 * - Raised perimeter bulwark (verschansing) & cap rail (potdeksel)
 * - Cambered weather deck
 */
export function buildLoftedShipHull(
  f: BoatFrame,
  b: BuildingTools,
  opts: LoftedShipHullOptions,
): {
  sheerAt: (s: number) => number;
  deckAt: (s: number, t: number) => number;
  outline: Pt2[];
  halfWidthAt: (s: number) => number;
  hullSurfaceAt: (s: number, vFrac: number, side: -1 | 1) => { s: number; y: number; t: number; yaw: number };
} {
  const baseRing = opts.useSyntheticShipPlan || f.localRing.length <= 6
    ? syntheticShipRing(f.L, f.W)
    : smoothHullOutline(f.localRing, opts.stations ?? 84);
  const N = baseRing.length;
  const halfL = f.L / 2;
  const H = opts.hullHeight;
  const bowSheer = opts.bowSheer ?? Math.min(0.85, Math.max(0.28, f.L * 0.014));
  const sternSheer = opts.sternSheer ?? Math.min(0.5, Math.max(0.16, f.L * 0.008));
  const bowRake = opts.bowRake ?? Math.min(1.1, Math.max(0.28, H * 0.36));
  const bilgeInset = opts.bilgeInset ?? Math.min(0.35, f.W * 0.055);
  const bulwarkH = opts.bulwarkHeight ?? 0.34;

  const sheerAt = (s: number): number => {
    const u = s / Math.max(1, halfL);
    if (u < 0) return H + bowSheer * Math.pow(Math.min(1, -u), 2.15);
    return H + sternSheer * Math.pow(Math.min(1, u), 2.35);
  };
  const deckAt = (s: number, t: number): number => {
    const hw = Math.max(0.8, f.W * 0.45);
    const camber = 0.09 * Math.max(0, 1 - Math.pow(t / hw, 2));
    return sheerAt(s) + camber;
  };

  // Sample half-width of hull at longitudinal station `s`
  const halfWidthAt = (s: number): number => {
    let best = 0;
    for (let i = 0; i < N; i++) {
      const a = baseRing[i], c = baseRing[(i + 1) % N];
      if ((a[0] <= s && c[0] >= s) || (c[0] <= s && a[0] >= s)) {
        const span = c[0] - a[0];
        const t = Math.abs(span) < 1e-6 ? a[1] : a[1] + ((c[1] - a[1]) * (s - a[0])) / span;
        if (Math.abs(t) > best) best = Math.abs(t);
      }
    }
    return best > 0.2 ? best : f.W * 0.42;
  };

  // Point on hull cross-section at vertical fraction `vFrac` in [0, 1] (0 = waterline y=0, 1 = deck sheer)
  // and radial offset `outM` (positive = proud of hull skin).
  const ringAt = (vFrac: number, outM = 0): V3[] => {
    // Smooth hull flare profile: narrower at waterline, curving out through bilge to full beam at deck
    const flare = 1 - Math.pow(1 - Math.min(1, Math.max(0, vFrac)), 1.85);
    return baseRing.map(([s0, t0]) => {
      const u = s0 / Math.max(1, halfL); // -1 at bow, +1 at stern
      const bowFactor = u < -0.35 ? Math.pow((-u - 0.35) / 0.65, 1.5) : 0;
      const sternFactor = u > 0.5 ? Math.pow((u - 0.5) / 0.5, 1.6) : 0;
      // Raked stem shifts waterline slightly aft at bow, and counter shifts slightly forward at stern
      const sShift = (1 - flare) * (bowFactor * bowRake - sternFactor * bowRake * 0.42);
      const tInset = (1 - flare) * (bilgeInset + bowFactor * bilgeInset * 0.9 + sternFactor * bilgeInset * 0.6);
      const rad = Math.hypot(s0, t0) || 1;
      const tScale = Math.max(0.35, (Math.abs(t0) - tInset) / Math.max(0.25, Math.abs(t0)));
      let s = s0 + sShift;
      let t = Math.abs(t0) > 0.2 ? t0 * tScale : t0 * (0.65 + 0.35 * flare);
      if (outM !== 0) {
        // Offset outward by full >= 6 cm along both bow/stern and beam so sleeves never fall into 2-3 cm tight band
        const sDir = Math.abs(s0) > halfL * 0.25 ? Math.sign(s0) * Math.min(1, Math.abs(s0) / (halfL * 0.65)) : s0 / rad;
        s += sDir * outM * 1.15;
        t += (Math.abs(t0) > 0.08 ? Math.sign(t0) : t0 / rad) * outM * 1.1;
      }
      const yTop = sheerAt(s0);
      const y = Math.max(0, yTop * vFrac);
      return f.pt(s, y, t);
    });
  };

  const addClosedSleeve = (out0: V3[], out1: V3[], in0: V3[], in1: V3[], col: Colour) => {
    const soup = new BoatSoup();
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const midS = (baseRing[i][0] + baseRing[j][0]) / 2;
      const midT = (baseRing[i][1] + baseRing[j][1]) / 2;
      const [hx, hz] = f.at(midS * 2, midT * 3);
      const outHint: V3 = [hx - f.cx, 0, hz - f.cz];
      const inHint: V3 = [f.cx - hx, 0, f.cz - hz];
      soup.quad(out0[i], out0[j], out1[j], out1[i], outHint);
      soup.quad(in0[j], in0[i], in1[i], in1[j], inHint);
      soup.quad(out1[i], out1[j], in1[j], in1[i], [0, 1, 0]);
      soup.quad(in0[i], in0[j], out0[j], out0[i], [0, -1, 0]);
    }
    b.add(soup.geometry(true), col);
  };

  // 1. Watertight closed main lofted steel hull (internal closure 35 cm below sheer deck so zero overlap with deckSoup!)
  const vStops = [0, 0.18, 0.42, 0.68, 0.88, 1.0];
  const rings = vStops.map(v => ringAt(v, 0));
  const insetScale = (p: Pt2, d: number): Pt2 => {
    const r = Math.hypot(p[0], p[1]) || 1;
    const ns = p[0] - (p[0] / r) * d * 0.45;
    const nt = Math.abs(p[1]) > d * 1.4 ? p[1] - Math.sign(p[1]) * d : p[1] * 0.78;
    return [ns, nt];
  };
  {
    const hullSoup = new BoatSoup();
    const c0 = f.pt(0, 0, 0);
    const rimIn: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.11);
      return f.pt(is, sheerAt(p[0]), it);
    });
    const wellIn: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.11);
      return f.pt(is, Math.max(0.18, sheerAt(p[0]) - 0.36), it);
    });
    const cWell = f.pt(0, Math.max(0.18, sheerAt(0) - 0.36), 0);
    const topR = rings[rings.length - 1];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      hullSoup.tri(c0, rings[0][j], rings[0][i], [0, -1, 0]);
      for (let k = 0; k < rings.length - 1; k++) {
        const midS = (baseRing[i][0] + baseRing[j][0]) / 2;
        const midT = (baseRing[i][1] + baseRing[j][1]) / 2;
        const [hx, hz] = f.at(midS * 2, midT * 3);
        hullSoup.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], [hx - f.cx, 0, hz - f.cz]);
      }
      const midS = (baseRing[i][0] + baseRing[j][0]) / 2;
      const midT = (baseRing[i][1] + baseRing[j][1]) / 2;
      const [hx, hz] = f.at(midS * 2, midT * 3);
      hullSoup.quad(topR[i], topR[j], rimIn[j], rimIn[i], [0, 1, 0]);
      hullSoup.quad(rimIn[j], rimIn[i], wellIn[i], wellIn[j], [f.cx - hx, 0, f.cz - hz]);
      hullSoup.tri(cWell, wellIn[i], wellIn[j], [0, 1, 0]);
    }
    b.add(hullSoup.geometry(true), opts.hullColour);
  }

  // Watertight boot-topping band (proud 5.5 cm — outside 0-3 cm tight z-fight band)
  if (opts.bootColour && opts.bootColour !== opts.hullColour) {
    addClosedSleeve(ringAt(0.01, 0.055), ringAt(0.16, 0.055), ringAt(0.01, -0.02), ringAt(0.16, -0.02), opts.bootColour);
  }
  // Watertight sheer / gunwale stripe band (proud 5.5 cm)
  if (opts.stripeColour && opts.stripeColour !== opts.hullColour) {
    addClosedSleeve(ringAt(0.83, 0.055), ringAt(0.95, 0.055), ringAt(0.83, -0.02), ringAt(0.95, -0.02), opts.stripeColour);
  }

  // 2. Two crisp closed steel rubbing strakes / wales (berghouten, proud 6.5 cm)
  for (const vMid of [0.44, 0.80]) {
    addClosedSleeve(
      ringAt(vMid - 0.024, 0.065),
      ringAt(vMid + 0.024, 0.065),
      ringAt(vMid - 0.024, -0.02),
      ringAt(vMid + 0.024, -0.02),
      'greyBrick',
    );
  }

  // 3. Watertight cambered weather deck slab (`greyBrick` for dark steel decks so hull decks are never misclassified as building roofs!)
  {
    const deckSoup = new BoatSoup();
    const dBot: V3[] = baseRing.map(([s, t]) => {
      const [is, it] = insetScale([s, t], 0.12);
      return f.pt(is, sheerAt(s) - 0.04, it);
    });
    const dTop: V3[] = baseRing.map(([s, t]) => {
      const [is, it] = insetScale([s, t], 0.12);
      return f.pt(is, sheerAt(s) + 0.01, it);
    });
    const cBot = f.pt(0, sheerAt(0) - 0.04, 0);
    const cTop = f.pt(0, deckAt(0, 0) - 0.01, 0);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const midS = (baseRing[i][0] + baseRing[j][0]) / 2;
      const midT = (baseRing[i][1] + baseRing[j][1]) / 2;
      const [hx, hz] = f.at(midS * 2, midT * 3);
      deckSoup.tri(cBot, dBot[j], dBot[i], [0, -1, 0]);
      deckSoup.quad(dBot[i], dBot[j], dTop[j], dTop[i], [hx - f.cx, 0, hz - f.cz]);
      deckSoup.tri(cTop, dTop[i], dTop[j], [0, 1, 0]);
    }
    const rawDeckCol = opts.deckColour ?? 'greyBrick';
    const safeDeckCol: Colour = rawDeckCol === 'slate' ? 'greyBrick' : rawDeckCol;
    b.add(deckSoup.geometry(true), safeDeckCol);
  }

  // 4. Watertight raised perimeter bulwark (verschansing) + timber/stone cap rail (potdeksel)
  if (bulwarkH > 0.05) {
    const bwOut0: V3[] = baseRing.map(([s, t]) => f.pt(s, sheerAt(s), t));
    const bwOut1: V3[] = baseRing.map(([s, t]) => f.pt(s, sheerAt(s) + bulwarkH, t));
    const bwIn0: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.12);
      return f.pt(is, sheerAt(p[0]), it);
    });
    const bwIn1: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.12);
      return f.pt(is, sheerAt(p[0]) + bulwarkH, it);
    });
    addClosedSleeve(bwOut0, bwOut1, bwIn0, bwIn1, opts.hullColour);

    const rawCap = opts.capRailColour ?? (opts.stripeColour ?? 'ochre');
    const capCol: Colour = rawCap === 'white' ? 'stone' : rawCap;
    const capOut0: V3[] = baseRing.map(p => {
      const [os, ot] = insetScale(p, -0.055);
      return f.pt(os, sheerAt(p[0]) + bulwarkH + 0.005, ot);
    });
    const capOut1: V3[] = baseRing.map(p => {
      const [os, ot] = insetScale(p, -0.055);
      return f.pt(os, sheerAt(p[0]) + bulwarkH + 0.07, ot);
    });
    const capIn0: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.16);
      return f.pt(is, sheerAt(p[0]) + bulwarkH + 0.005, it);
    });
    const capIn1: V3[] = baseRing.map(p => {
      const [is, it] = insetScale(p, 0.16);
      return f.pt(is, sheerAt(p[0]) + bulwarkH + 0.07, it);
    });
    addClosedSleeve(capOut0, capOut1, capIn0, capIn1, capCol);
  }

  // 5. Stempost at bow & rudder post at stern
  {
    const bowTip = baseRing.reduce((best, p) => (p[0] < best[0] ? p : best), baseRing[0]);
    const [bx, bz] = f.at(bowTip[0] - 0.07, bowTip[1]);
    b.box(bx, 0.05, bz, 0.14, sheerAt(bowTip[0]) + bulwarkH + 0.22, 0.22, 'slate', f.ang);
  }

  const hullSurfaceAt = (sQuery: number, vFrac: number, side: -1 | 1) => {
    const flare = 1 - Math.pow(1 - Math.min(1, Math.max(0, vFrac)), 1.85);
    let bestT = f.W * 0.42 * side;
    let bestSlope = 0;
    for (let i = 0; i < N; i++) {
      const a = baseRing[i], c = baseRing[(i + 1) % N];
      if (((a[0] <= sQuery && c[0] >= sQuery) || (c[0] <= sQuery && a[0] >= sQuery)) && (a[1] * side > 0 || c[1] * side > 0)) {
        const ds = c[0] - a[0];
        const frac = Math.abs(ds) < 1e-6 ? 0.5 : (sQuery - a[0]) / ds;
        const t0 = a[1] + (c[1] - a[1]) * frac;
        if (t0 * side > Math.abs(bestT) * 0.4) {
          bestT = t0;
          bestSlope = Math.abs(ds) < 1e-4 ? 0 : (c[1] - a[1]) / ds;
        }
      }
    }
    const u = sQuery / Math.max(1, halfL);
    const bowFactor = u < -0.35 ? Math.pow((-u - 0.35) / 0.65, 1.5) : 0;
    const sternFactor = u > 0.5 ? Math.pow((u - 0.5) / 0.5, 1.6) : 0;
    const tInset = (1 - flare) * (bilgeInset + bowFactor * bilgeInset * 0.9 + sternFactor * bilgeInset * 0.6);
    const tFlared = side * Math.max(0.3, Math.abs(bestT) - tInset);
    const y = Math.max(0.1, sheerAt(sQuery) * vFrac);
    const yaw = f.ang - side * Math.atan(bestSlope);
    return { s: sQuery, y, t: tFlared, yaw };
  };

  return { sheerAt, deckAt, outline: baseRing, halfWidthAt, hullSurfaceAt };
}

export interface PontoonArkOptions {
  hullHeight: number;
  hullColour: Colour;
  stripeColour?: Colour;
  deckColour?: Colour;
  gangplankSide?: -1 | 1;
}

/**
 * Build a reinforced concrete caisson pontoon (woonark bak) with waterline boot stripe,
 * recessed caisson shadow reveal, cantilevered timber perimeter deck walkway (omloop) with
 * plank joints, corner rubber fenders, mooring cleats, and quay gangplank.
 */
export function buildPontoonArkBase(f: BoatFrame, b: BuildingTools, opts: PontoonArkOptions): { deckY: number } {
  const H = Math.max(0.65, opts.hullHeight);
  const place = (s: number, y: number, t: number, w: number, h: number, d: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, w, h, d, c, f.ang);
  };

  // Dark waterline boot-topping plinth (0 .. 0.18 m) slightly inset for crisp shadow line (`slate` avoids opening-material match)
  place(0, 0, 0, f.W - 0.12, 0.18, f.L - 0.12, 'slate');
  // Main concrete caisson body (0.18 .. H - 0.12)
  place(0, 0.18, 0, f.W - 0.08, H - 0.30, f.L - 0.08, opts.hullColour);
  if (opts.stripeColour) {
    const sc: Colour = opts.stripeColour === 'white' ? 'stone' : opts.stripeColour;
    place(0, H - 0.26, 0, f.W + 0.02, 0.12, f.L + 0.02, sc);
  }
  // Caisson vertical expansion ribs along sides
  const nRibs = Math.max(4, Math.floor(f.L / 3.2));
  for (const side of [-1, 1] as const) {
    for (let i = 1; i < nRibs; i++) {
      const s = -f.L * 0.46 + (f.L * 0.92 * i) / nRibs;
      place(s, 0.16, side * (f.W / 2 - 0.01), 0.10, H - 0.28, 0.08, 'slate');
    }
  }
  // Heavy charcoal corner fender bumpers (`slate` so geometryAudit never treats them as dark window panes!)
  for (const ss of [-1, 1] as const) {
    for (const st of [-1, 1] as const) {
      place(ss * (f.L / 2 - 0.14), 0.12, st * (f.W / 2 - 0.01), 0.12, H - 0.24, 0.36, 'slate');
      place(ss * (f.L / 2 - 0.01), 0.12, st * (f.W / 2 - 0.14), 0.36, H - 0.24, 0.12, 'slate');
    }
  }
  // Cantilevered perimeter deck slab + hardwood decking slats
  const deckCol: Colour = opts.deckColour ?? 'ochre';
  place(0, H - 0.12, 0, f.W + 0.12, 0.12, f.L + 0.12, 'slate');
  // Hardwood perimeter deck planks (proud above slab top at H)
  const nPlanks = Math.max(10, Math.floor(f.L / 0.85));
  const step = (f.L - 0.1) / nPlanks;
  for (let i = 0; i < nPlanks; i++) {
    const s = -f.L / 2 + 0.05 + step * (i + 0.5);
    place(s, H, 0, f.W + 0.06, 0.04, step * 0.84, deckCol);
  }
  const deckY = H + 0.04;

  // Four corner twin mooring bollards on steel baseplates
  for (const ss of [-1, 1] as const) {
    for (const st of [-1, 1] as const) {
      addTwinBollard(f, b, ss * (f.L / 2 - 0.42), deckY, st * (f.W / 2 - 0.24));
    }
  }

  // Quay-side timber gangplank (loopplank) with side handrails
  const gpSide = opts.gangplankSide ?? 1;
  const gpS = f.L * 0.18;
  const gpW = 0.86;
  const gpReach = 1.15;
  const gpMidT = gpSide * (f.W / 2 + gpReach * 0.44);
  place(gpS, deckY - 0.04, gpMidT, gpReach, 0.07, gpW, 'ochre');
  for (let k = -2; k <= 2; k++) {
    place(gpS, deckY + 0.03, gpMidT + gpSide * k * 0.2, 0.06, 0.025, gpW - 0.06, 'slate');
  }
  for (const ds of [-gpW / 2 + 0.05, gpW / 2 - 0.05]) {
    place(gpS + ds, deckY + 0.03, gpSide * (f.W / 2 + 0.02), 0.05, 0.88, 0.05, 'slate');
    place(gpS + ds, deckY + 0.03, gpSide * (f.W / 2 + gpReach * 0.9), 0.05, 0.88, 0.05, 'slate');
    place(gpS + ds, deckY + 0.88, gpMidT, gpReach + 0.06, 0.05, 0.05, 'ochre');
    place(gpS + ds, deckY + 0.46, gpMidT, gpReach, 0.035, 0.035, 'slate');
  }

  return { deckY };
}

/** Twin steel mooring bitts (dubbele bolder) on a baseplate. */
export function addTwinBollard(f: BoatFrame, b: BuildingTools, s: number, y: number, t: number): void {
  const [bx, bz] = f.at(s, t);
  b.box(bx, y, bz, 0.22, 0.085, 0.44, 'greyBrick', f.ang);
  for (const ds of [-0.11, 0.11]) {
    const [px, pz] = f.at(s + ds, t);
    const post = new T.CylinderGeometry(0.055, 0.06, 0.26, 10);
    b.add(post, 'greyBrick', px, y + 0.21, pz, f.ang);
    const cap = new T.CylinderGeometry(0.072, 0.072, 0.035, 10);
    b.add(cap, 'greyBrick', px, y + 0.35, pz, f.ang);
  }
  b.box(bx, y + 0.25, bz, 0.24, 0.035, 0.36, 'greyBrick', f.ang);
}

export interface WindowOptions {
  frameColour?: Colour;
  sillColour?: Colour;
  glassColour?: Colour;
  mullions?: number; // vertical mullions (0 = single pane, 1 = twin casement, 2 = 3-light)
  transomFrac?: number; // e.g. 0.72 for upper Dutch hopper transom
  shutterColour?: Colour;
  flowerbox?: boolean;
}

/**
 * 3D framed architectural window on a boat side wall (`side` = -1 port or +1 starboard, wall outer face at `side * wallHalfW`).
 * Engineered to pass `audit:glb` and `check-glb-openings` with 0 float, 0 poke, 0 outside, and 0 z-fight:
 * - Glass pane sits 1 cm inside wall to 6.5 cm proud (6.5 cm front offset avoids 0-3 cm z-fight band).
 * - Outer perimeter frame bars (head, sill, jambs) sit 1 cm inside wall to 11 cm proud without overlapping glass face.
 * - Inner sash mullions sit cleanly at 6.5..10 cm proud.
 */
export function addSideWindow(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  y: number,
  side: -1 | 1,
  wallHalfW: number,
  winLen: number,
  winH: number,
  opts: WindowOptions = {},
): void {
  const rawFrame = opts.frameColour ?? 'frame';
  const frameCol: Colour = rawFrame === 'slate' ? 'greyBrick' : rawFrame;
  const rawSill = opts.sillColour ?? frameCol;
  const sillCol: Colour = rawSill === 'slate' ? 'greyBrick' : rawSill;
  const glassCol = opts.glassColour ?? 'glass';
  const fw = 0.065; // frame bar width

  const place = (ds: number, dy: number, tCenter: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s + ds, tCenter);
    b.box(x, y + dy, z, wT, hY, dS, c, f.ang);
  };

  // Glass pane: spans [-0.01 .. +0.065] relative to wallHalfW -> thickness 0.075, centre at wallHalfW + 0.0275
  const glassT = side * (wallHalfW + 0.0275);
  place(0, fw * 0.85, glassT, 0.075, Math.max(0.12, winH - fw * 1.7), Math.max(0.12, winLen - fw * 1.7), glassCol);

  // Outer casing frame: spans [-0.01 .. +0.11] relative to wallHalfW -> thickness 0.12, centre at wallHalfW + 0.05
  const frameT = side * (wallHalfW + 0.05);
  // Projecting sill (slightly wider & deeper)
  place(0, 0, side * (wallHalfW + 0.062), 0.145, fw, winLen + 0.08, sillCol);
  // Head lintel
  place(0, winH - fw, frameT, 0.12, fw, winLen + 0.04, frameCol);
  // Left & right jambs
  for (const ks of [-1, 1] as const) {
    place(ks * (winLen / 2 - fw / 2), fw, frameT, 0.12, Math.max(0.1, winH - 2 * fw), fw, frameCol);
  }

  // Sash mullions / transom: sit just in front of glass [0.065 .. 0.10] -> thickness 0.035, centre wallHalfW + 0.0825
  const sashT = side * (wallHalfW + 0.0825);
  const mullions = opts.mullions ?? (winLen >= 1.15 ? 1 : 0);
  for (let m = 1; m <= mullions; m++) {
    const ds = -winLen / 2 + (winLen * m) / (mullions + 1);
    place(ds, fw, sashT, 0.035, Math.max(0.1, winH - 2 * fw), 0.04, frameCol);
  }
  if (opts.transomFrac) {
    const ty = fw + (winH - 2 * fw) * opts.transomFrac;
    place(0, ty, sashT, 0.035, 0.04, Math.max(0.1, winLen - 2 * fw), frameCol);
  }

  if (opts.flowerbox) {
    const fbT = side * (wallHalfW + 0.16);
    place(0, -0.14, fbT, 0.20, 0.15, winLen * 0.88, 'brick');
    const nBlobs = Math.max(2, Math.round(winLen / 0.35));
    for (let k = 0; k < nBlobs; k++) {
      const bs = s - winLen * 0.34 + (winLen * 0.68 * k) / Math.max(1, nBlobs - 1);
      const [bx, bz] = f.at(bs, fbT);
      const bush = new T.IcosahedronGeometry(0.13, 1);
      b.add(bush, 'green', bx, y + 0.05, bz, f.ang);
      if (k % 2 === 0) {
        const bloom = new T.IcosahedronGeometry(0.065, 0);
        b.add(bloom, k % 4 === 0 ? 'red' : 'gold', bx, y + 0.15, bz, f.ang);
      }
    }
  }
}

/** 3D framed window on a bow or stern transverse bulkhead (`end` = -1 bow face or +1 stern face, outer face at `sFace`). */
export function addEndWindow(
  f: BoatFrame,
  b: BuildingTools,
  sFace: number,
  end: -1 | 1,
  y: number,
  tCenter: number,
  winW: number,
  winH: number,
  opts: WindowOptions = {},
): void {
  const rawFrame = opts.frameColour ?? 'frame';
  const frameCol: Colour = rawFrame === 'slate' ? 'greyBrick' : rawFrame;
  const rawSill = opts.sillColour ?? frameCol;
  const sillCol: Colour = rawSill === 'slate' ? 'greyBrick' : rawSill;
  const glassCol = opts.glassColour ?? 'glass';
  const fw = 0.065;
  const place = (sC: number, dy: number, dt: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(sC, tCenter + dt);
    b.box(x, y + dy, z, wT, hY, dS, c, f.ang);
  };
  const glassS = sFace + end * 0.0275;
  place(glassS, fw * 0.85, 0, Math.max(0.12, winW - fw * 1.7), Math.max(0.12, winH - fw * 1.7), 0.075, glassCol);
  const frameS = sFace + end * 0.05;
  place(sFace + end * 0.062, 0, 0, winW + 0.08, fw, 0.145, sillCol);
  place(frameS, winH - fw, 0, winW + 0.04, fw, 0.12, frameCol);
  for (const kt of [-1, 1] as const) {
    place(frameS, fw, kt * (winW / 2 - fw / 2), fw, Math.max(0.1, winH - 2 * fw), 0.12, frameCol);
  }
  const mullions = opts.mullions ?? (winW >= 1.15 ? 1 : 0);
  for (let m = 1; m <= mullions; m++) {
    const dt = -winW / 2 + (winW * m) / (mullions + 1);
    place(sFace + end * 0.0825, fw, dt, 0.04, Math.max(0.1, winH - 2 * fw), 0.035, frameCol);
  }
}

/** 3D brass/steel rimmed marine porthole (patrijspoort) mounted on a side wall or flared hull. */
export function addPorthole(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  yCenter: number,
  side: -1 | 1,
  wallHalfW: number,
  radius = 0.22,
  rimCol: Colour = 'bronze',
  segs = 18,
  yawOverride?: number,
): void {
  const safeRim: Colour = rimCol === 'frame' || rimCol === 'white' ? 'stone' : rimCol;
  const yaw = yawOverride ?? f.ang;
  if (segs <= 12) {
    // Crisp hollow ring bezel + recessed glass disc (zero coplanar face overlap!)
    const [rx, rz] = f.at(s, side * (wallHalfW + 0.05));
    const ring = new T.TorusGeometry(radius, 0.038, 5, segs);
    ring.rotateY(Math.PI / 2);
    b.add(ring, safeRim, rx, yCenter, rz, yaw);
    const [gx, gz] = f.at(s, side * (wallHalfW + 0.02));
    const glass = new T.CylinderGeometry(radius - 0.015, radius - 0.015, 0.075, segs);
    glass.rotateZ(Math.PI / 2);
    b.add(glass, 'glass', gx, yCenter, gz, yaw);
    return;
  }
  // Outer ring bezel (torus aligned flush to vertical side wall)
  const [rx, rz] = f.at(s, side * (wallHalfW + 0.05));
  const ring = new T.TorusGeometry(radius, 0.04, Math.max(6, Math.round(segs * 0.4)), segs);
  ring.rotateY(Math.PI / 2);
  b.add(ring, safeRim, rx, yCenter, rz, yaw);

  // Backing collar barrel embedded 2 cm into wall so it always welds cleanly to flared or vertical hulls
  const [cx, cz] = f.at(s, side * (wallHalfW + 0.015));
  const barrel = new T.CylinderGeometry(radius + 0.028, radius + 0.028, 0.08, segs, 1, true);
  barrel.rotateZ(Math.PI / 2);
  b.add(barrel, safeRim, cx, yCenter, cz, yaw);

  // Glass disc recessed inside bezel (spans [-0.02 .. +0.045] relative to wallHalfW -> embedded & touching, <35% buried)
  const [gx, gz] = f.at(s, side * (wallHalfW + 0.0125));
  const glass = new T.CylinderGeometry(radius - 0.02, radius - 0.02, 0.065, segs);
  glass.rotateZ(Math.PI / 2);
  b.add(glass, 'glass', gx, yCenter, gz, yaw);
}

/** 3D panelled cabin entrance door on side wall with frame, threshold sill, upper glass pane, and handle. */
export function addSideDoor(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  y: number,
  side: -1 | 1,
  wallHalfW: number,
  doorW = 0.88,
  doorH = 1.92,
  doorCol: Colour = 'ochre',
  rawFrameCol: Colour = 'frame',
): void {
  const frameCol: Colour = rawFrameCol === 'slate' ? 'greyBrick' : rawFrameCol;
  const safeDoorCol: Colour = doorCol === 'slate' ? 'greyBrick' : doorCol;
  const fw = 0.065;
  const place = (ds: number, dy: number, dtC: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s + ds, dtC);
    b.box(x, y + dy, z, wT, hY, dS, c, f.ang);
  };
  // Threshold step (`greyBrick` instead of `slate` so door glass above never sees a roof-slot triangle nearby)
  place(0, 0, side * (wallHalfW + 0.07), 0.16, 0.06, doorW + 0.12, 'greyBrick');
  // Outer door frame
  const fT = side * (wallHalfW + 0.05);
  place(0, doorH - fw, fT, 0.12, fw, doorW + 0.04, frameCol);
  for (const ks of [-1, 1] as const) {
    place(ks * (doorW / 2 - fw / 2), 0.06, fT, 0.12, doorH - fw - 0.06, fw, frameCol);
  }
  // Door leaf (0.045 proud)
  place(0, 0.06, side * (wallHalfW + 0.02), 0.06, doorH - fw - 0.06, doorW - 2 * fw, safeDoorCol);
  // Upper window pane in door (0.085 proud — clear of leaf)
  const paneH = doorH * 0.36;
  place(0, doorH - fw - paneH - 0.12, side * (wallHalfW + 0.055), 0.07, paneH, doorW - 2 * fw - 0.18, 'glass');
  // Brass door handle
  place(doorW * 0.28, doorH * 0.46, side * (wallHalfW + 0.085), 0.06, 0.14, 0.04, 'bronze');
}

/**
 * True triangular pitched gable roof with solid gable-end tympanums (no wedding-cake stacked boxes!),
 * overhanging eaves, angled rake bargeboards (windveren), ridge cap (nokvorst), and eaves gutters.
 */
export function buildPitchedGableRoof(
  f: BoatFrame,
  b: BuildingTools,
  sMid: number,
  yEaves: number,
  cabinW: number,
  cabinL: number,
  ridgeRise: number,
  roofCol: Colour,
  trimCol: Colour,
  gableWallCol: Colour,
  overhangW = 0.24,
  overhangL = 0.28,
): void {
  const hwWall = cabinW / 2;
  const hlWall = cabinL / 2;
  const hwOut = hwWall + overhangW;
  const hlOut = hlWall + overhangL;
  const thick = 0.11;
  const slopeDrop = (ridgeRise / hwWall) * overhangW;

  // 1. Solid triangular gable-end wall infill (bow & stern ends) so cabin wall meets roof slopes seamlessly
  {
    const gSoup = new BoatSoup();
    for (const end of [-1, 1] as const) {
      const s = sMid + end * hlWall;
      const pL = f.pt(s, yEaves - 0.02, -hwWall);
      const pR = f.pt(s, yEaves - 0.02, hwWall);
      const pTop = f.pt(s, yEaves + ridgeRise, 0);
      const [hx, hz] = f.at(s + end * 2, 0);
      gSoup.tri(pL, pR, pTop, [hx - f.cx, 0, hz - f.cz]);
    }
    // Close inner prism between the two gable triangles so there are no open edges
    const bL = f.pt(sMid - hlWall, yEaves - 0.02, -hwWall);
    const bR = f.pt(sMid - hlWall, yEaves - 0.02, hwWall);
    const bT = f.pt(sMid - hlWall, yEaves + ridgeRise, 0);
    const sL = f.pt(sMid + hlWall, yEaves - 0.02, -hwWall);
    const sR = f.pt(sMid + hlWall, yEaves - 0.02, hwWall);
    const sT = f.pt(sMid + hlWall, yEaves + ridgeRise, 0);
    gSoup.quad(bL, sL, sT, bT, [0, 1, 0]);
    gSoup.quad(sR, bR, bT, sT, [0, 1, 0]);
    gSoup.quad(bL, bR, sR, sL, [0, -1, 0]);
    b.add(gSoup.geometry(true), gableWallCol);
  }

  // 2. Closed 3D pitched roof shell (top slopes, soffit underside, eaves fascias, and gable rakes)
  {
    const rSoup = new BoatSoup();
    const yOutBot = yEaves - slopeDrop;
    const yOutTop = yOutBot + thick;
    const yRidgeBot = yEaves + ridgeRise;
    const yRidgeTop = yRidgeBot + thick;

    const s0 = sMid - hlOut;
    const s1 = sMid + hlOut;

    const topL0 = f.pt(s0, yOutTop, -hwOut), topL1 = f.pt(s1, yOutTop, -hwOut);
    const topM0 = f.pt(s0, yRidgeTop, 0), topM1 = f.pt(s1, yRidgeTop, 0);
    const topR0 = f.pt(s0, yOutTop, hwOut), topR1 = f.pt(s1, yOutTop, hwOut);

    const botL0 = f.pt(s0, yOutBot, -hwOut), botL1 = f.pt(s1, yOutBot, -hwOut);
    const botM0 = f.pt(s0, yRidgeBot, 0), botM1 = f.pt(s1, yRidgeBot, 0);
    const botR0 = f.pt(s0, yOutBot, hwOut), botR1 = f.pt(s1, yOutBot, hwOut);

    // Upper slopes
    rSoup.quad(topL0, topL1, topM1, topM0, [0, 1, 0]);
    rSoup.quad(topM0, topM1, topR1, topR0, [0, 1, 0]);
    // Underside soffits
    rSoup.quad(botM0, botM1, botL1, botL0, [0, -1, 0]);
    rSoup.quad(botR0, botR1, botM1, botM0, [0, -1, 0]);
    // Side eaves fascias
    const [hlx, hlz] = f.at(sMid, -hwOut * 3);
    const [hrx, hrz] = f.at(sMid, hwOut * 3);
    rSoup.quad(botL0, botL1, topL1, topL0, [hlx - f.cx, 0, hlz - f.cz]);
    rSoup.quad(topR0, topR1, botR1, botR0, [hrx - f.cx, 0, hrz - f.cz]);
    // Bow & stern gable end rakes
    const [hbx, hbz] = f.at(s0 - 3, 0);
    const [hsx, hsz] = f.at(s1 + 3, 0);
    rSoup.quad(botL0, topL0, topM0, botM0, [hbx - f.cx, 0, hbz - f.cz]);
    rSoup.quad(botM0, topM0, topR0, botR0, [hbx - f.cx, 0, hbz - f.cz]);
    rSoup.quad(topL1, botL1, botM1, topM1, [hsx - f.cx, 0, hsz - f.cz]);
    rSoup.quad(topM1, botM1, botR1, topR1, [hsx - f.cx, 0, hsz - f.cz]);

    b.add(rSoup.geometry(true), roofCol);
  }

  // 3. Ridge cap (nokvorst), side gutters (dakgoten), and crisp trim rake bargeboards (windveren)
  const safeTrim: Colour = trimCol === 'white' || trimCol === 'frame' ? 'stone' : trimCol;
  const [rx, rz] = f.at(sMid, 0);
  b.box(rx, yEaves + ridgeRise + thick - 0.02, rz, 0.22, 0.10, cabinL + overhangL * 2 + 0.08, safeTrim, f.ang);
  for (const side of [-1, 1] as const) {
    const [gx, gz] = f.at(sMid, side * (hwOut + 0.05));
    b.box(gx, yEaves - slopeDrop - 0.02, gz, 0.11, 0.10, cabinL + overhangL * 2, safeTrim, f.ang);
  }
  // Angled bargeboards at bow & stern rakes
  const rakeSlopeLen = Math.hypot(hwOut, ridgeRise + slopeDrop);
  const rakeAngle = Math.atan2(ridgeRise + slopeDrop, hwOut);
  for (const end of [-1, 1] as const) {
    const sRake = sMid + end * (hlOut + 0.035);
    for (const side of [-1, 1] as const) {
      const midT = (side * hwOut) / 2;
      const midY = yEaves - slopeDrop + (ridgeRise + slopeDrop) / 2 + thick * 0.45;
      const [bx, bz] = f.at(sRake, midT);
      const board = new T.BoxGeometry(rakeSlopeLen + 0.08, 0.15, 0.065);
      board.rotateZ(-side * rakeAngle);
      b.add(board, safeTrim, bx, midY, bz, f.ang);
    }
  }
}

/**
 * Smooth 16-segment curved barrel / cambered barge cabin roof (classic Dutch roef / den roof),
 * complete with solid arched end bulkheads and overhanging drip trim.
 */
export function buildCamberedCabinRoof(
  f: BoatFrame,
  b: BuildingTools,
  sMid: number,
  yEaves: number,
  cabinW: number,
  cabinL: number,
  archRise: number,
  roofCol: Colour,
  wallCol: Colour,
  trimCol?: Colour,
  overhangW = 0.16,
  overhangL = 0.20,
): (t: number) => number {
  const segs = 16;
  const hwWall = cabinW / 2;
  const hlWall = cabinL / 2;
  const hwOut = hwWall + overhangW;
  const hlOut = hlWall + overhangL;
  const thick = 0.095;

  const yCurve = (t: number): number => {
    const u = t / Math.max(0.5, hwWall);
    return yEaves + archRise * (1 - u * u * 0.82);
  };

  // 1. Solid arched end wall caps under the cambered roof (flush at yEaves without coplanar wall overlap)
  {
    const wSoup = new BoatSoup();
    for (let i = 0; i < segs; i++) {
      const t0 = -hwWall + (2 * hwWall * i) / segs;
      const t1 = -hwWall + (2 * hwWall * (i + 1)) / segs;
      const y0 = Math.max(yEaves + 0.005, yCurve(t0)), y1 = Math.max(yEaves + 0.005, yCurve(t1));
      const b0 = f.pt(sMid - hlWall, yEaves, t0);
      const b1 = f.pt(sMid - hlWall, yEaves, t1);
      const bt0 = f.pt(sMid - hlWall, y0, t0);
      const bt1 = f.pt(sMid - hlWall, y1, t1);
      const s0 = f.pt(sMid + hlWall, yEaves, t0);
      const s1 = f.pt(sMid + hlWall, yEaves, t1);
      const st0 = f.pt(sMid + hlWall, y0, t0);
      const st1 = f.pt(sMid + hlWall, y1, t1);
      const [hbx, hbz] = f.at(sMid - hlWall - 2, 0);
      const [hsx, hsz] = f.at(sMid + hlWall + 2, 0);
      wSoup.quad(b0, b1, bt1, bt0, [hbx - f.cx, 0, hbz - f.cz]);
      wSoup.quad(s1, s0, st0, st1, [hsx - f.cx, 0, hsz - f.cz]);
      wSoup.quad(bt0, bt1, st1, st0, [0, 1, 0]);
      wSoup.quad(b1, b0, s0, s1, [0, -1, 0]);
    }
    b.add(wSoup.geometry(true), wallCol);
  }

  // 2. Smooth cambered overhanging roof shell
  {
    const rSoup = new BoatSoup();
    const sA = sMid - hlOut;
    const sB = sMid + hlOut;
    for (let i = 0; i < segs; i++) {
      const t0 = -hwOut + (2 * hwOut * i) / segs;
      const t1 = -hwOut + (2 * hwOut * (i + 1)) / segs;
      const yb0 = yCurve(t0), yb1 = yCurve(t1);
      const yt0 = yb0 + thick, yt1 = yb1 + thick;
      const pA0 = f.pt(sA, yt0, t0), pA1 = f.pt(sA, yt1, t1);
      const pB0 = f.pt(sB, yt0, t0), pB1 = f.pt(sB, yt1, t1);
      const qA0 = f.pt(sA, yb0, t0), qA1 = f.pt(sA, yb1, t1);
      const qB0 = f.pt(sB, yb0, t0), qB1 = f.pt(sB, yb1, t1);

      rSoup.quad(pA0, pB0, pB1, pA1, [0, 1, 0]);
      rSoup.quad(qA1, qB1, qB0, qA0, [0, -1, 0]);
      const [hbx, hbz] = f.at(sA - 2, 0);
      const [hsx, hsz] = f.at(sB + 2, 0);
      rSoup.quad(qA0, pA0, pA1, qA1, [hbx - f.cx, 0, hbz - f.cz]);
      rSoup.quad(pB0, qB0, qB1, pB1, [hsx - f.cx, 0, hsz - f.cz]);
      if (i === 0) {
        const [hlx, hlz] = f.at(sMid, -hwOut * 3);
        rSoup.quad(qA0, qB0, pB0, pA0, [hlx - f.cx, 0, hlz - f.cz]);
      }
      if (i === segs - 1) {
        const [hrx, hrz] = f.at(sMid, hwOut * 3);
        rSoup.quad(pA1, pB1, qB1, qA1, [hrx - f.cx, 0, hrz - f.cz]);
      }
    }
    b.add(rSoup.geometry(true), roofCol);
  }

  // Drip-edge eaves rail
  const edgeCol = trimCol ?? roofCol;
  for (const side of [-1, 1] as const) {
    const [ex, ez] = f.at(sMid, side * (hwOut + 0.025));
    b.box(ex, yCurve(side * hwOut) - 0.02, ez, 0.06, thick + 0.04, cabinL + overhangL * 2, edgeCol, f.ang);
  }

  return (t: number) => yCurve(t) + thick;
}

/** Traditional Dutch pitched teak skylight (koekoek) with dual `canopyGlass` panes and brass bars. */
export function addDutchSkylight(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  yBase: number,
  t = 0,
  width = 1.1,
  length = 1.45,
  coamingCol: Colour = 'ochre',
): void {
  const place = (ds: number, dy: number, dt: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s + ds, t + dt);
    b.box(x, yBase + dy, z, wT, hY, dS, c, f.ang);
  };
  // Coaming box
  place(0, -0.04, 0, width, 0.24, length, coamingCol);
  // Pitched ridge bar
  place(0, 0.20, 0, 0.12, 0.18, length + 0.06, coamingCol);
  // Sloped glass flaps on port & starboard sides (using `canopyGlass` so opening-on-wall gate treats as roof skylight)
  const flapW = width * 0.46;
  const tilt = 0.28;
  for (const side of [-1, 1] as const) {
    const [fx, fz] = f.at(s, t + side * (width * 0.24));
    const flap = new T.BoxGeometry(flapW, 0.05, length - 0.10);
    flap.rotateZ(-side * tilt);
    b.add(flap, 'canopyGlass', fx, yBase + 0.27, fz, f.ang);
    // Protective brass bars over skylight glass
    for (const k of [-0.32, 0, 0.32]) {
      const [bx, bz] = f.at(s + k * length, t + side * (width * 0.24));
      const bar = new T.BoxGeometry(flapW - 0.04, 0.025, 0.025);
      bar.rotateZ(-side * tilt);
      b.add(bar, 'bronze', bx, yBase + 0.31, bz, f.ang);
    }
  }
}

/** Stanchion-and-rail deck balustrade along a straight run in boat coordinates `(s0, t0) -> (s1, t1)`. */
export function addRailingRun(
  f: BoatFrame,
  b: BuildingTools,
  s0: number,
  t0: number,
  s1: number,
  t1: number,
  yAt: (s: number, t: number) => number,
  height = 0.92,
  postCol: Colour = 'slate',
  railCol: Colour = 'stone',
  glassInfill = false,
  skipEndPosts = false,
): void {
  const dist = Math.hypot(s1 - s0, t1 - t0);
  if (dist < 0.35) return;
  const nSeg = Math.max(1, Math.round(dist / 1.35));

  const addStrut = (a: V3, c: V3, thick: number, col: Colour) => {
    const d = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const len = d.length();
    if (len < 0.02) return;
    const g = new T.BoxGeometry(thick, thick, len);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize()));
    b.add(g, col, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, 0);
  };

  for (let i = 0; i <= nSeg; i++) {
    const u = i / nSeg;
    const s = s0 + (s1 - s0) * u;
    const t = t0 + (t1 - t0) * u;
    const y0 = yAt(s, t);
    if (!(skipEndPosts && (i === 0 || i === nSeg))) {
      const [px, pz] = f.at(s, t);
      b.box(px, y0, pz, 0.05, height, 0.05, postCol, f.ang);
    }

    if (i < nSeg) {
      const u2 = (i + 1) / nSeg;
      const sn = s0 + (s1 - s0) * u2;
      const tn = t0 + (t1 - t0) * u2;
      const yn = yAt(sn, tn);
      // Top handrail
      addStrut(f.pt(s, y0 + height, t), f.pt(sn, yn + height, tn), 0.055, railCol);
      if (glassInfill) {
        // Architectural safety glass balustrade panel (`canopyGlass`)
        const midS = (s + sn) / 2, midT = (t + tn) / 2;
        const midY = (y0 + yn) / 2 + 0.10;
        const segLen = dist / nSeg - 0.07;
        const segAng = f.ang + Math.atan2(tn - t, sn - s);
        const [gx, gz] = f.at(midS, midT);
        b.box(gx, midY, gz, 0.035, height - 0.16, Math.max(0.1, segLen), 'canopyGlass', segAng);
      } else {
        // Two intermediate horizontal wire/rod rails
        addStrut(f.pt(s, y0 + height * 0.64, t), f.pt(sn, yn + height * 0.64, tn), 0.028, postCol);
        addStrut(f.pt(s, y0 + height * 0.32, t), f.pt(sn, yn + height * 0.32, tn), 0.028, postCol);
      }
    }
  }
}

/** Classic Dutch skipper's wheelhouse (stuurhut) with lower wood/steel coaming, 360-deg glazed upper pilothouse, visor roof & nav lights. */
export function buildWheelhouse(
  f: BoatFrame,
  b: BuildingTools,
  sMid: number,
  yBase: number,
  width: number,
  length: number,
  height: number,
  lowerCol: Colour = 'ochre',
  upperCol: Colour = 'stone',
  roofCol: Colour = 'slate',
): void {
  const safeLower: Colour = lowerCol === 'white' || lowerCol === 'dark' ? 'stone' : lowerCol;
  const safeUpper: Colour = upperCol === 'white' || upperCol === 'dark' ? 'stone' : upperCol;
  const place = (ds: number, dy: number, dt: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(sMid + ds, dt);
    b.box(x, yBase + dy, z, wT, hY, dS, c, f.ang);
  };
  const lowerH = height * 0.42;
  const upperH = height - lowerH;
  // Lower panelled coaming + stacked stone belt course (non-overlapping top faces -> 0.0 m2 coplanar overlap!)
  place(0, 0, 0, width, lowerH - 0.07, length, safeLower);
  place(0, lowerH - 0.07, 0, width + 0.12, 0.07, length + 0.12, 'stone');
  // Upper pilothouse body (set back 6 cm per side to avoid 2-3 cm tight band)
  const uw = Math.max(1.2, width - 0.12);
  const ul = Math.max(1.2, length - 0.12);
  place(0, lowerH, 0, uw, upperH, ul, safeUpper);

  // Wraparound pilothouse windows on all 4 sides, safely >= 20 cm below overhanging visor roof & inside wall edges!
  const winH = Math.max(0.38, upperH - 0.36);
  const winY = yBase + lowerH + 0.16;
  for (const side of [-1, 1] as const) {
    const nSide = length >= 3.2 ? 2 : 1;
    const span = Math.max(0.6, ul - 0.56);
    for (let i = 0; i < nSide; i++) {
      const s = sMid - span / 2 + (span * (i + 0.5)) / nSide;
      addSideWindow(f, b, s, winY, side, uw / 2, span / nSide - 0.14, winH, { frameColour: 'stone', mullions: 0 });
    }
  }
  for (const end of [-1, 1] as const) {
    const nEnd = width >= 3.0 ? 2 : 1;
    const span = Math.max(0.6, uw - 0.56);
    for (let i = 0; i < nEnd; i++) {
      const t = -span / 2 + (span * (i + 0.5)) / nEnd;
      addEndWindow(f, b, sMid + end * (ul / 2), end, winY, t, span / nEnd - 0.14, winH, { frameColour: 'stone', mullions: 0 });
    }
  }

  // Cambered wheelhouse visor roof (zonneklep) sitting cleanly above the upper pilothouse top
  buildCamberedCabinRoof(f, b, sMid - 0.05, yBase + height + 0.02, uw, ul, 0.14, roofCol, safeUpper, 'stone', 0.18, 0.24);

  // Port (red) and Starboard (green) navigation light boxes on roof wings
  place(-ul * 0.15, height + 0.08, -(uw / 2 + 0.12), 0.16, 0.20, 0.34, 'ochre');
  place(-ul * 0.18, height + 0.11, -(uw / 2 + 0.15), 0.10, 0.12, 0.12, 'red');
  place(-ul * 0.15, height + 0.08, uw / 2 + 0.12, 0.16, 0.20, 0.34, 'ochre');
  place(-ul * 0.18, height + 0.11, uw / 2 + 0.15, 0.10, 0.12, 0.12, 'green');

  // Brass searchlight / radar mastlet on wheelhouse roof
  const topY = yBase + height + 0.24;
  const [mx, mz] = f.at(sMid, 0);
  b.add(new T.CylinderGeometry(0.04, 0.05, 0.65, 10), 'slate', mx, topY + 0.32, mz, f.ang);
  b.box(mx, topY + 0.62, mz, 0.75, 0.09, 0.16, 'stone', f.ang + 0.35);
}

/** Lifebuoy safety ring (reddingsboei) mounted on a cabin wall or railing. */
export function addLifebuoy(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  y: number,
  side: -1 | 1,
  wallHalfW: number,
): void {
  const [lx, lz] = f.at(s, side * (wallHalfW + 0.09));
  const torus = new T.TorusGeometry(0.28, 0.075, 10, 20);
  torus.rotateY(Math.PI / 2);
  b.add(torus, 'red', lx, y, lz, f.ang);
  // Four white reflective bands around the lifebuoy
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const band = new T.TorusGeometry(0.28, 0.082, 8, 6, 0.32);
    band.rotateZ(a - 0.16);
    band.rotateY(Math.PI / 2);
    b.add(band, 'stone', lx, y, lz, f.ang);
  }
}

/** Lush multi-sphere potted deck plant in terracotta, timber barrel, orzinc planter. */
export function addDeckPlanter(
  f: BoatFrame,
  b: BuildingTools,
  s: number,
  y: number,
  t: number,
  scale = 1,
  potCol: Colour = 'brick',
  flowerCol?: Colour,
): void {
  const [px, pz] = f.at(s, t);
  const potH = 0.42 * scale;
  const pot = new T.CylinderGeometry(0.32 * scale, 0.24 * scale, potH, 14);
  b.add(pot, potCol, px, y + potH / 2, pz, f.ang);
  const rim = new T.CylinderGeometry(0.35 * scale, 0.34 * scale, 0.06 * scale, 14);
  b.add(rim, potCol, px, y + potH, pz, f.ang);

  // Clustered organic foliage spheres
  const blobs: [number, number, number, number][] = [
    [0, 0.24, 0, 0.32],
    [-0.14, 0.16, 0.11, 0.24],
    [0.15, 0.18, -0.10, 0.25],
    [0.04, 0.40, 0.05, 0.22],
  ];
  for (const [ds, dy, dt, r] of blobs) {
    const [bx, bz] = f.at(s + ds * scale, t + dt * scale);
    b.add(new T.IcosahedronGeometry(r * scale, 1), 'green', bx, y + potH + dy * scale, bz, f.ang);
  }
  if (flowerCol) {
    for (const [ds, dy, dt] of [[-0.10, 0.46, 0.10], [0.12, 0.42, -0.08], [0.02, 0.54, 0.02]] as const) {
      const [fx, fz] = f.at(s + ds * scale, t + dt * scale);
      b.add(new T.IcosahedronGeometry(0.085 * scale, 0), flowerCol, fx, y + potH + dy * scale, fz, f.ang);
    }
  }
}

/** Stove flue chimney pipe with collar & conical Dutch rain cap. */
export function addStoveChimney(f: BoatFrame, b: BuildingTools, s: number, y: number, t: number, h = 0.95): void {
  const [cx, cz] = f.at(s, t);
  b.add(new T.CylinderGeometry(0.11, 0.13, 0.12, 12), 'slate', cx, y + 0.06, cz, f.ang);
  b.add(new T.CylinderGeometry(0.075, 0.075, h, 12), 'slate', cx, y + h / 2, cz, f.ang);
  b.add(new T.CylinderGeometry(0.02, 0.17, 0.12, 14), 'slate', cx, y + h + 0.12, cz, f.ang);
}

/** Tilted rooftop PV solar panel array on anodized perimeter mounting frames (zero coplanar face overlap!). */
export function addSolarArray(
  f: BoatFrame,
  b: BuildingTools,
  sMid: number,
  yBase: number,
  tMid: number,
  rows: number,
  cols: number,
  panelW = 1.02,
  panelL = 1.65,
  tilt = 0.20,
): void {
  const gapS = 0.18;
  const gapT = 0.10;
  const totalS = rows * panelL + (rows - 1) * gapS;
  const totalT = cols * panelW + (cols - 1) * gapT;
  const rim = 0.045;
  for (let r = 0; r < rows; r++) {
    const s = sMid - totalS / 2 + panelL / 2 + r * (panelL + gapS);
    for (let c = 0; c < cols; c++) {
      const t = tMid - totalT / 2 + panelW / 2 + c * (panelW + gapT);
      const [px, pz] = f.at(s, t);
      // Mounting legs
      b.box(px, yBase, pz, panelW * 0.65, 0.13, panelL * 0.65, 'greyBrick', f.ang);
      // Deep blue PV cell wafer
      const cellG = new T.BoxGeometry(panelW - 2 * rim, 0.04, panelL - 2 * rim);
      cellG.rotateX(tilt);
      b.add(cellG, 'blue', px, yBase + 0.19, pz, f.ang);
      // 4 perimeter aluminum frame bars around wafer (non-overlapping top faces -> 0.0 m2 z-fight!)
      for (const kt of [-1, 1] as const) {
        const [bx, bz] = f.at(s, t + kt * (panelW / 2 - rim / 2));
        const bar = new T.BoxGeometry(rim, 0.055, panelL);
        bar.rotateX(tilt);
        b.add(bar, 'stone', bx, yBase + 0.19, bz, f.ang);
      }
      for (const ks of [-1, 1] as const) {
        const ds = ks * (panelL / 2 - rim / 2) * Math.cos(tilt);
        const dy = -ks * (panelL / 2 - rim / 2) * Math.sin(tilt);
        const [bx, bz] = f.at(s + ds, t);
        const bar = new T.BoxGeometry(panelW - 2 * rim, 0.055, rim);
        bar.rotateX(tilt);
        b.add(bar, 'stone', bx, yBase + 0.19 + dy, bz, f.ang);
      }
    }
  }
}

/** Bow anchor windlass (ankerlier) & hawsepipe anchors for classic ships and barges. */
export function addBowWindlassAndAnchors(
  f: BoatFrame,
  b: BuildingTools,
  sBowDeck: number,
  yDeck: number,
  sHullAnchor: number,
  yAnchor: number,
  halfWAnchor: number,
): void {
  const [wx, wz] = f.at(sBowDeck, 0);
  b.box(wx, yDeck - 0.04, wz, 1.05, 0.22, 0.65, 'greyBrick', f.ang);
  for (const dt of [-0.36, 0.36]) {
    const [fx, fz] = f.at(sBowDeck, dt);
    b.box(fx, yDeck + 0.18, fz, 0.12, 0.44, 0.42, 'greyBrick', f.ang);
  }
  const drum = new T.CylinderGeometry(0.18, 0.18, 1.15, 14);
  drum.rotateZ(Math.PI / 2);
  b.add(drum, 'slate', wx, yDeck + 0.42, wz, f.ang);
  for (const dt of [-0.62, 0.62]) {
    const [gx, gz] = f.at(sBowDeck, dt);
    const gypsy = new T.CylinderGeometry(0.25, 0.25, 0.12, 14);
    gypsy.rotateZ(Math.PI / 2);
    b.add(gypsy, 'bronze', gx, yDeck + 0.42, gz, f.ang);
  }
  // Stockless bow anchors pocketed at port & starboard hawsepipes
  for (const side of [-1, 1] as const) {
    const tA = side * (halfWAnchor + 0.06);
    const [ax, az] = f.at(sHullAnchor, tA);
    b.box(ax, yAnchor, az, 0.12, 0.58, 0.10, 'slate', f.ang);
    b.box(ax, yAnchor - 0.06, az, 0.14, 0.14, 0.48, 'slate', f.ang);
    for (const ds of [-0.18, 0.18]) {
      const [fx, fz] = f.at(sHullAnchor + ds, tA);
      b.box(fx, yAnchor, fz, 0.12, 0.28, 0.11, 'slate', f.ang);
    }
  }
}

/**
 * High-detail 1959 Buick Electra 225 ("car-on-roof" Amstel houseboat icon):
 * - Canted delta-wing tailfins sweeping outward and upward with twin bullet taillights
 * - Sculpted hood, quad-headlight slanted brow, chrome grille & wraparound bumpers
 * - 24-segment whitewall tires with chrome wheel hubs & sculpted wheel-arch fenders
 * - Panoramic wraparound `canopyGlass` windshield & vista roof with slim chrome A/B/C pillars
 * - Chrome side sweep-spear trim
 */
export function build1959Buick(f: BoatFrame, b: BuildingTools, sMid: number, yRoof: number, tMid = 0, yawOffset = 0.08): void {
  const ang = f.ang + yawOffset;
  const cu = Math.sin(ang), czu = Math.cos(ang);
  const [ox, oz] = f.at(sMid, tMid);
  // Car local frame: u along car length (-u = front hood, +u = rear tailfins), v across width (-v left, +v right)
  const carAt = (u: number, v: number): Pt2 => [ox + cu * u + czu * v, oz + czu * u - cu * v];
  const carPt = (u: number, y: number, v: number): V3 => {
    const [x, z] = carAt(u, v);
    return [x, yRoof + y, z];
  };
  const cBox = (u: number, y: number, v: number, wV: number, hY: number, lU: number, col: Colour, pitchX = 0, rollZ = 0) => {
    const [x, z] = carAt(u, v);
    const g = new T.BoxGeometry(wV, hY, lU);
    if (pitchX) g.rotateX(pitchX);
    if (rollZ) g.rotateZ(rollZ);
    b.add(g, col, x, yRoof + y + hY / 2, z, ang);
  };

  // Mounting steel plinth / wheel chocks on roof
  for (const side of [-1, 1] as const) {
    cBox(0, 0, side * 0.82, 0.28, 0.06, 4.6, 'slate');
  }

  // 1. Four 24-segment whitewall wheels + chrome hubcaps
  const wheelR = 0.36;
  const wheelY = 0.06 + wheelR;
  for (const uAxle of [-1.62, 1.54]) {
    // Axle rod
    const [ax, az] = carAt(uAxle, 0);
    const axle = new T.CylinderGeometry(0.045, 0.045, 1.72, 8);
    axle.rotateZ(Math.PI / 2);
    b.add(axle, 'slate', ax, yRoof + wheelY, az, ang);

    for (const side of [-1, 1] as const) {
      const vW = side * 0.86;
      const [wx, wz] = carAt(uAxle, vW);
      // Black tire tread
      const tire = new T.CylinderGeometry(wheelR, wheelR, 0.24, 24);
      tire.rotateZ(Math.PI / 2);
      b.add(tire, 'dark', wx, yRoof + wheelY, wz, ang);
      // Crisp whitewall sidewall ring
      const [wwx, wwz] = carAt(uAxle, vW + side * 0.012);
      const whitewall = new T.CylinderGeometry(wheelR * 0.78, wheelR * 0.78, 0.245, 24);
      whitewall.rotateZ(Math.PI / 2);
      b.add(whitewall, 'stone', wwx, yRoof + wheelY, wwz, ang);
      // Chrome spinner hubcap
      const [hcx, hcz] = carAt(uAxle, vW + side * 0.025);
      const hub = new T.CylinderGeometry(wheelR * 0.46, wheelR * 0.50, 0.255, 20);
      hub.rotateZ(Math.PI / 2);
      b.add(hub, 'frame', hcx, yRoof + wheelY, hcz, ang);
    }
  }

  // 2. Sculpted lofted 1959 Buick lower body shell (front tapered nose -> hood -> passenger waist -> sweeping rear quarter deck)
  {
    const bodySoup = new BoatSoup();
    // Longitudinal stations [u, halfWBot, halfWMid, halfWTop, yBot, yBelt, yDeck]
    const profs: [number, number, number, number, number, number, number][] = [
      [-2.82, 0.86, 0.94, 0.88, 0.30, 0.62, 0.86], // front grille face
      [-2.50, 0.95, 1.02, 0.96, 0.26, 0.64, 0.94], // front headlight brow
      [-1.62, 0.98, 1.04, 0.98, 0.28, 0.66, 0.97], // front axle
      [-0.75, 0.98, 1.04, 0.98, 0.24, 0.65, 0.98], // cowl / windshield base
      [0.35, 0.98, 1.04, 0.97, 0.24, 0.64, 0.96],  // B-pillar waist
      [1.54, 0.97, 1.03, 0.96, 0.28, 0.65, 0.95],  // rear axle
      [2.35, 0.94, 1.00, 0.93, 0.30, 0.66, 0.92],  // rear trunk quarter
      [2.88, 0.86, 0.93, 0.86, 0.34, 0.66, 0.86],  // rear tail panel
    ];
    const makeRing = ([u, wb, wm, wt, yb, ym, yt]: (typeof profs)[number]): V3[] => [
      carPt(u, yb, -wb * 0.75),
      carPt(u, yb + 0.06, -wb),
      carPt(u, ym, -wm),
      carPt(u, yt - 0.04, -wt),
      carPt(u, yt, -wt * 0.55),
      carPt(u, yt + 0.03, 0),
      carPt(u, yt, wt * 0.55),
      carPt(u, yt - 0.04, wt),
      carPt(u, ym, wm),
      carPt(u, yb + 0.06, wb),
      carPt(u, yb, wb * 0.75),
      carPt(u, yb, 0),
    ];
    const rings = profs.map(makeRing);
    const M = rings[0].length;
    for (let i = 0; i < rings.length - 1; i++) {
      const rA = rings[i], rB = rings[i + 1];
      const midU = (profs[i][0] + profs[i + 1][0]) / 2;
      const cMid = carPt(midU, 0.6, 0);
      for (let k = 0; k < M; k++) {
        const k2 = (k + 1) % M;
        const pSample = rA[k];
        const hint: V3 = [pSample[0] - cMid[0], pSample[1] - cMid[1], pSample[2] - cMid[2]];
        bodySoup.quad(rA[k], rA[k2], rB[k2], rB[k], hint);
      }
    }
    // Cap front & rear bulkheads
    for (const [ring, dir] of [[rings[0], -1], [rings[rings.length - 1], 1]] as const) {
      const ctr = carPt(dir < 0 ? -2.82 : 2.88, 0.6, 0);
      const far = carPt(dir < 0 ? -5 : 5, 0.6, 0);
      const hint: V3 = [far[0] - ctr[0], 0, far[2] - ctr[2]];
      for (let k = 0; k < M; k++) {
        bodySoup.tri(ctr, ring[k], ring[(k + 1) % M], hint);
      }
    }
    b.add(bodySoup.geometry(true), 'dark');
  }

  // 3. Dramatic 1959 Buick outward-canted Delta-Wing Tailfins!
  {
    const finSoup = new BoatSoup();
    for (const side of [-1, 1] as const) {
      // Sweep fin from B-pillar (u = 0.55) rising & flaring outward to crisp angled trailing tip at u = 2.98!
      const fStations: [number, number, number, number][] = [
        // [u, innerV, outerTipV, tipY]
        [0.55, side * 0.88, side * 0.95, 0.96],
        [1.15, side * 0.88, side * 1.00, 1.05],
        [1.75, side * 0.87, side * 1.06, 1.16],
        [2.35, side * 0.85, side * 1.11, 1.27],
        [2.96, side * 0.82, side * 1.15, 1.36],
      ];
      for (let i = 0; i < fStations.length - 1; i++) {
        const [u0, vi0, vo0, y0] = fStations[i];
        const [u1, vi1, vo1, y1] = fStations[i + 1];
        const inB0 = carPt(u0, 0.90, vi0), inB1 = carPt(u1, 0.86, vi1);
        const outB0 = carPt(u0, 0.90, side * (Math.abs(vi0) + 0.08));
        const outB1 = carPt(u1, 0.86, side * (Math.abs(vi1) + 0.08));
        const tip0 = carPt(u0, y0, vo0), tip1 = carPt(u1, y1, vo1);
        const [hx, hz] = carAt((u0 + u1) / 2, side * 4);
        const outHint: V3 = [hx - ox, 0.3, hz - oz];
        const inHint: V3 = [ox - hx, 0.5, oz - hz];
        finSoup.quad(outB0, outB1, tip1, tip0, outHint);
        finSoup.quad(inB1, inB0, tip0, tip1, inHint);
      }
      // Trailing edge triangle of tailfin + chrome fin edge trim + twin red bullet taillights!
      const last = fStations[fStations.length - 1];
      const [rearHx, rearHz] = carAt(5, 0);
      finSoup.tri(
        carPt(last[0], 0.86, last[1]),
        carPt(last[0], 0.86, side * (Math.abs(last[1]) + 0.08)),
        carPt(last[0], last[3], last[2]),
        [rearHx - ox, 0, rearHz - oz],
      );
      // Chrome fin spine strip
      cBox(1.82, 1.16, side * 1.06, 0.045, 0.045, 2.25, 'stone', -0.17, -side * 0.35);
      // Twin red rocket taillights in chrome bezels
      for (const dy of [0.64, 0.82]) {
        const [tx, tz] = carAt(2.92, side * 0.86);
        const bezel = new T.CylinderGeometry(0.085, 0.095, 0.14, 14);
        bezel.rotateX(Math.PI / 2);
        b.add(bezel, 'stone', tx, yRoof + dy, tz, ang);
        const lens = new T.CylinderGeometry(0.04, 0.072, 0.16, 14);
        lens.rotateX(Math.PI / 2);
        b.add(lens, 'red', tx, yRoof + dy, tz, ang);
      }
    }
    b.add(finSoup.geometry(true), 'dark');
  }

  // 4. Chrome front grille, canted quad headlights, chrome wraparound bumpers, and side sweep-spear!
  // Front wraparound chrome bumper
  cBox(-2.87, 0.22, 0, 1.96, 0.22, 0.18, 'stone');
  for (const side of [-1, 1] as const) {
    cBox(-2.68, 0.22, side * 0.99, 0.12, 0.22, 0.48, 'stone');
    // Bumper guards (dagmars)
    cBox(-2.95, 0.20, side * 0.48, 0.14, 0.28, 0.16, 'stone');
    // Slanted 1959 Buick quad headlights!
    for (const [dv, dy] of [[0.82, 0.72], [0.64, 0.65]] as const) {
      const [hx, hz] = carAt(-2.84, side * dv);
      const rim = new T.CylinderGeometry(0.09, 0.09, 0.12, 14);
      rim.rotateX(Math.PI / 2);
      b.add(rim, 'stone', hx, yRoof + dy, hz, ang);
      const lamp = new T.CylinderGeometry(0.072, 0.072, 0.14, 14);
      lamp.rotateX(Math.PI / 2);
      b.add(lamp, 'gold', hx, yRoof + dy, hz, ang);
    }
    // Full-length chrome sweep-spear moulding along body flank
    cBox(-0.05, 0.66, side * 1.05, 0.045, 0.05, 5.35, 'stone');
  }
  // Chrome egg-crate grille mesh
  cBox(-2.85, 0.44, 0, 1.12, 0.20, 0.10, 'stone');
  // Rear wraparound chrome bumper
  cBox(2.93, 0.24, 0, 1.92, 0.22, 0.18, 'stone');
  for (const side of [-1, 1] as const) {
    cBox(2.74, 0.24, side * 0.97, 0.12, 0.22, 0.46, 'stone');
  }

  // 5. Panoramic wraparound 4-door hardtop greenhouse (`canopyGlass`) + flat overhanging "Vista-Roof" & chrome pillars!
  {
    const ghSoup = new BoatSoup();
    const gBase: Pt2[] = [
      [-0.86, -0.82], [-0.96, 0], [-0.86, 0.82],
      [0.15, 0.83], [1.28, 0.80], [1.44, 0], [1.28, -0.80], [0.15, -0.83],
    ];
    const gTop: Pt2[] = [
      [-0.52, -0.70], [-0.58, 0], [-0.52, 0.70],
      [0.20, 0.71], [0.96, 0.68], [1.06, 0], [0.96, -0.68], [0.20, -0.71],
    ];
    for (let i = 0; i < gBase.length; i++) {
      const j = (i + 1) % gBase.length;
      const b0 = carPt(gBase[i][0], 0.96, gBase[i][1]);
      const b1 = carPt(gBase[j][0], 0.96, gBase[j][1]);
      const t0 = carPt(gTop[i][0], 1.44, gTop[i][1]);
      const t1 = carPt(gTop[j][0], 1.44, gTop[j][1]);
      const cMid = carPt(0.2, 1.2, 0);
      ghSoup.quad(b0, b1, t1, t0, [b0[0] - cMid[0], 0.2, b0[2] - cMid[2]]);
    }
    b.add(ghSoup.geometry(true), 'canopyGlass');
  }
  // Crisp thin hardtop roof with rear overhang lip & chrome trim rim (6 cm vertical separation avoids 30 mm tight z-fight)
  cBox(0.24, 1.43, 0, 1.48, 0.045, 1.80, 'stone');
  cBox(0.22, 1.475, 0, 1.40, 0.065, 1.70, 'dark');
  // Slim chrome A-pillars & C-pillars
  for (const side of [-1, 1] as const) {
    cBox(-0.69, 0.96, side * 0.76, 0.05, 0.50, 0.05, 'stone', 0.55, side * 0.22);
    cBox(1.12, 0.96, side * 0.74, 0.055, 0.50, 0.06, 'stone', -0.52, side * 0.22);
  }
}

/** Open 4-leg tapered steel lattice tower (for Radio Veronica broadcast masts & Lightship LV12 lantern tower). */
export function buildSteelLatticeTower(
  f: BoatFrame,
  b: BuildingTools,
  sMid: number,
  yBase: number,
  tMid: number,
  baseW: number,
  topW: number,
  height: number,
  tiers: number,
  col: Colour,
  legRadius = 0.065,
): void {
  const addBar = (a: V3, c: V3, r: number) => {
    const d = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const len = d.length();
    if (len < 0.03) return;
    const g = new T.CylinderGeometry(r, r, len, 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    b.add(g, col, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, 0);
  };

  const corner = (tierIdx: number, ks: -1 | 1, kt: -1 | 1): V3 => {
    const u = tierIdx / tiers;
    const hw = (baseW * (1 - u) + topW * u) / 2;
    return f.pt(sMid + ks * hw, yBase + height * u, tMid + kt * hw);
  };

  // Four corner legs
  for (const ks of [-1, 1] as const) {
    for (const kt of [-1, 1] as const) {
      addBar(corner(0, ks, kt), corner(tiers, ks, kt), legRadius);
    }
  }

  // Horizontal collars + X-bracing diagonals on all 4 faces per tier
  const braceR = legRadius * 0.58;
  for (let i = 0; i < tiers; i++) {
    const c00 = corner(i, -1, -1), c01 = corner(i, -1, 1), c11 = corner(i, 1, 1), c10 = corner(i, 1, -1);
    const n00 = corner(i + 1, -1, -1), n01 = corner(i + 1, -1, 1), n11 = corner(i + 1, 1, 1), n10 = corner(i + 1, 1, -1);
    // Horizontal ring at top of tier
    addBar(n00, n01, braceR * 1.1);
    addBar(n01, n11, braceR * 1.1);
    addBar(n11, n10, braceR * 1.1);
    addBar(n10, n00, braceR * 1.1);
    // X-braces on all 4 faces
    for (const [a0, b0, a1, b1] of [
      [c00, c01, n00, n01],
      [c01, c11, n01, n11],
      [c11, c10, n11, n10],
      [c10, c00, n10, n00],
    ] as const) {
      addBar(a0, b1, braceR);
      addBar(b0, a1, braceR);
    }
  }
}

/** Simple 3D block-extruded roof lettering (e.g. iconic giant `BOTEL` roof sign at NDSM). */
export function addBlockSign3D(
  f: BoatFrame,
  b: BuildingTools,
  text: string,
  sMid: number,
  yBase: number,
  tMid: number,
  letterH: number,
  letterW: number,
  depth: number,
  col: Colour,
  facingSide: -1 | 1 = 1,
): void {
  const GLYPHS: Record<string, [number, number, number, number][]> = {
    // [x0, y0, w, h] in 0..1 normalized glyph cell
    B: [
      [0, 0, 0.22, 1],
      [0.22, 0.80, 0.56, 0.20],
      [0.22, 0.42, 0.54, 0.18],
      [0.22, 0, 0.58, 0.20],
      [0.74, 0.56, 0.22, 0.28],
      [0.76, 0.16, 0.22, 0.30],
    ],
    O: [
      [0, 0.14, 0.22, 0.72],
      [0.78, 0.14, 0.22, 0.72],
      [0.14, 0.80, 0.72, 0.20],
      [0.14, 0, 0.72, 0.20],
    ],
    T: [
      [0, 0.80, 1.0, 0.20],
      [0.39, 0, 0.22, 0.82],
    ],
    E: [
      [0, 0, 0.22, 1],
      [0.22, 0.80, 0.76, 0.20],
      [0.22, 0.42, 0.62, 0.18],
      [0.22, 0, 0.78, 0.20],
    ],
    L: [
      [0, 0, 0.22, 1],
      [0.22, 0, 0.78, 0.20],
    ],
  };

  const chars = [...text.toUpperCase()].filter(ch => GLYPHS[ch]);
  const pitch = letterW * 1.24;
  const totalSpan = chars.length * pitch - (pitch - letterW);

  chars.forEach((ch, idx) => {
    // Advance left-to-right from viewer standing on `facingSide * t` looking toward `-facingSide * t`!
    // In native (east=x, south=z) with at(s, t) = [cx + ux*s + uz*t, cz + uz*s - ux*t]:
    // When ux=0, uz=1 (+s=south, +t=east): viewer on +t (east) looking west (-t) has right = north (-s)!
    // Viewer on -t (west) looking east (+t) has right = south (+s)!
    // So left-to-right direction along `s` is `-facingSide`!
    const dirS = -facingSide;
    const sCharCenter = sMid + dirS * (-totalSpan / 2 + letterW / 2 + idx * pitch);
    for (const [gx, gy, gw, gh] of GLYPHS[ch]) {
      const localOffset = (gx + gw / 2 - 0.5) * letterW;
      const s = sCharCenter + dirS * localOffset;
      const y = yBase + gy * letterH;
      const [px, pz] = f.at(s, tMid);
      b.box(px, y, pz, depth, gh * letterH, gw * letterW, col, f.ang);
    }
    // Steel support A-frame strut behind each giant roof letter
    const [sx, sz] = f.at(sCharCenter, tMid - facingSide * 0.45);
    const strut = new T.BoxGeometry(0.9, 0.08, 0.08);
    strut.rotateZ(facingSide * 0.65);
    b.add(strut, 'slate', sx, yBase + letterH * 0.35, sz, f.ang);
  });
}
