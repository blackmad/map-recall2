import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import { BoatSoup, type BoatFrame, type Colour, type Pt2, type V3 } from './houseboat-kit';

/**
 * Tall-ship kit (lane houseboats-oneoffs, 2026-12-17): what the houseboat kit could not say for the square-rigged
 * one-offs (the VOC replica Amsterdam at the Scheepvaartmuseum and the bark Pollux at NDSM):
 *
 * - `frameFromAxis`: a boat frame from a traced bow and stern point, so a bluff-bowed hull whose plan tapers more at
 *   the stern (an East Indiaman's beak) is not turned round by fitBoatFrame's taper rule.
 * - `buildTallShipHull`: a hull lofted from a plan half-breadth, with tumblehome above the wale, a raked stem, a
 *   cut-up counter, a stepped rail (forecastle, waist, quarterdeck, poop) and paint bands that are part of the skin
 *   (no proud sleeves, so nothing z-fights), a flat transom and a main deck.
 * - `buildSquareMast`: masts in sections (lower mast, topmast, topgallant) with doublings, round tops or crosstrees,
 *   yards with furled sails and lifts.
 * - `addShrouds`: shrouds from the chainwales to the masthead with simplified ratlines.
 * - `addSpar`, `addBowsprit`, `addLateenYard`, `addGaffRig`, `addFlag`.
 *
 * Every builder is in boat coordinates (s along the length, bow at -s; y up from the waterline; t across) through a
 * BoatFrame, and adds to BuildingTools only. Nothing in houseboat-kit.ts changes, so every existing boat is
 * byte-identical.
 */

// ---------------------------------------------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------------------------------------------

/** Boat frame whose -s end is the given bow point and +s end the stern point (native east/south metres). */
export function frameFromAxis(bow: Pt2, stern: Pt2, ring: readonly Pt2[]): BoatFrame {
  const dx = stern[0] - bow[0];
  const dz = stern[1] - bow[1];
  const len = Math.hypot(dx, dz);
  if (len < 1) throw new Error('frameFromAxis: bow and stern coincide');
  const ux = dx / len;
  const uz = dz / len;
  const cx = (bow[0] + stern[0]) / 2;
  const cz = (bow[1] + stern[1]) / 2;
  const localRing: Pt2[] = ring.map(([x, z]) => [(x - cx) * ux + (z - cz) * uz, (x - cx) * uz - (z - cz) * ux]);
  let tMin = Infinity;
  let tMax = -Infinity;
  for (const [, t] of localRing) {
    tMin = Math.min(tMin, t);
    tMax = Math.max(tMax, t);
  }
  const at = (s: number, t: number): Pt2 => [cx + ux * s + uz * t, cz + uz * s - ux * t];
  const pt = (s: number, y: number, t: number): V3 => {
    const [x, z] = at(s, t);
    return [x, y, z];
  };
  return { L: len, W: tMax - tMin, ux, uz, cx, cz, ang: Math.atan2(ux, uz), localRing, at, pt };
}

/**
 * Half-breadth of a plan ring (boat-local s, t) at station s: half the t-extent of the ring's section there, so a
 * traced plan that is not centred on the axis still gives a symmetric hull. 0 outside the ring.
 */
export function planHalfBreadth(ring: readonly Pt2[], s: number): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    if ((a[0] - s) * (c[0] - s) > 0 || a[0] === c[0]) continue;
    const t = a[1] + ((c[1] - a[1]) * (s - a[0])) / (c[0] - a[0]);
    lo = Math.min(lo, t);
    hi = Math.max(hi, t);
  }
  return hi > lo ? (hi - lo) / 2 : 0;
}

/** Piecewise-linear function through (x, y) knots, clamped at both ends. Knots must be sorted by x. */
export function piecewise(knots: readonly (readonly [number, number])[]): (x: number) => number {
  if (!knots.length) throw new Error('piecewise: no knots');
  return (x: number) => {
    if (x <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      const [x1, y1] = knots[i];
      if (x <= x1) {
        const [x0, y0] = knots[i - 1];
        return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    }
    return knots[knots.length - 1][1];
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Spars and lines
// ---------------------------------------------------------------------------------------------------------------

/** A tapered round spar (or a line, with r0 = r1) between two boat-local points (s, y, t). */
export function addSpar(f: BoatFrame, b: BuildingTools, a: V3, c: V3, r0: number, r1: number, col: Colour, radial = 8): void {
  const pa = f.pt(a[0], a[1], a[2]);
  const pc = f.pt(c[0], c[1], c[2]);
  const d = new T.Vector3(pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]);
  const len = d.length();
  if (len < 0.05) return;
  // CylinderGeometry: radiusTop at +y; +y is turned onto a -> c, so the top is at c.
  const g = new T.CylinderGeometry(r1, r0, len, radial, 1, false);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
  b.add(g, col, (pa[0] + pc[0]) / 2, (pa[1] + pc[1]) / 2, (pa[2] + pc[2]) / 2, 0);
}

/** A rope: a thin 4-sided line between two boat-local points. */
export function addLine(f: BoatFrame, b: BuildingTools, a: V3, c: V3, r: number, col: Colour): void {
  addSpar(f, b, a, c, r, r, col, 4);
}

// ---------------------------------------------------------------------------------------------------------------
// Hull
// ---------------------------------------------------------------------------------------------------------------

export interface HullBand {
  /** Top of the band above the waterline at plan station s (the last band's top is the rail top). */
  top: (s: number) => number;
  colour: Colour;
}

export interface TallShipHullOptions {
  /** Plan half-breadth at the wale (what an aerial photo sees), at plan station s. */
  halfBreadthAt: (s: number) => number;
  /** Plan extremities: stem head (bow, negative) and transom (stern) in s. */
  sBow: number;
  sStern: number;
  /** Rail top above the waterline at plan station s. */
  railTopAt: (s: number) => number;
  /** Main (weather) deck height at the side, at plan station s. */
  deckAt: (s: number) => number;
  /** Paint bands from the keel up; band k spans from band k-1's top (or the keel) to its own top. */
  bands: HullBand[];
  /** Keel depth drawn below the waterline (negative), default -0.6. */
  keelY?: number;
  /** Height of the widest section (the main wale), default 3. */
  maxBreadthY?: number;
  /** Half-breadth at the keel line as a share of the plan half-breadth, default 0.84. */
  keelBreadth?: number;
  /** Tumblehome: the rail half-breadth is (1 - tumblehome) of the plan half-breadth, default 0.12. */
  tumblehome?: number;
  /** How far aft of the stem head the stem meets the keel line (raked stem), default 1.6. */
  stemRake?: number;
  /** How far forward of the transom the counter meets the keel line, default 2. */
  counterCut?: number;
  /** Height where the counter reaches the transom, default 3. */
  counterTopY?: number;
  /** Bulwark thickness inside the rail, default 0.28. */
  bulwark?: number;
  /** Inner bulwark, rail cap and deck colours. */
  innerColour: Colour;
  capColour: Colour;
  deckColour: Colour;
  /** Longitudinal stations, default 72 (cosine-spaced towards the ends). */
  stations?: number;
}

export interface TallShipHull {
  /** Outer half-breadth of the skin at plan station s and height y. */
  halfBreadthAtY: (s: number, y: number) => number;
  /** Where the hull's plan station s lands at height y (stem rake, counter). */
  sAtY: (sPlan: number, y: number) => number;
  railTopAt: (s: number) => number;
  deckAt: (s: number) => number;
  sBow: number;
  sStern: number;
}

/** Cosine-spaced stations in [0, 1], dense at both ends (a bluff bow needs them). */
export function hullStations(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push((1 - Math.cos((Math.PI * i) / n)) / 2);
  return out;
}

/** Section shape: share of the plan half-breadth at height y, for a rail top rt. Pure. */
export function sectionShare(y: number, rt: number, o: { keelY: number; maxBreadthY: number; keelBreadth: number; tumblehome: number }): number {
  if (y <= o.maxBreadthY) {
    const u = Math.max(0, Math.min(1, (y - o.keelY) / Math.max(0.1, o.maxBreadthY - o.keelY)));
    return o.keelBreadth + (1 - o.keelBreadth) * Math.sin((u * Math.PI) / 2);
  }
  const u = Math.max(0, Math.min(1, (y - o.maxBreadthY) / Math.max(0.1, rt - o.maxBreadthY)));
  return 1 - o.tumblehome * Math.pow(u, 1.35);
}

export function buildTallShipHull(f: BoatFrame, b: BuildingTools, o: TallShipHullOptions): TallShipHull {
  const keelY = o.keelY ?? -0.6;
  const shape = {
    keelY,
    maxBreadthY: o.maxBreadthY ?? 3,
    keelBreadth: o.keelBreadth ?? 0.84,
    tumblehome: o.tumblehome ?? 0.12,
  };
  const stemRake = o.stemRake ?? 1.6;
  const counterCut = o.counterCut ?? 2;
  const counterTopY = o.counterTopY ?? 3;
  const bulwark = o.bulwark ?? 0.28;
  const span = o.sStern - o.sBow;
  const bowRt = o.railTopAt(o.sBow);

  const sAtY = (sPlan: number, y: number): number => {
    const bowShift = stemRake * Math.pow(Math.max(0, 1 - (y - keelY) / Math.max(0.1, bowRt - keelY)), 1.3);
    const sternShift = counterCut * Math.pow(Math.max(0, 1 - (y - keelY) / Math.max(0.1, counterTopY - keelY)), 1.6);
    const s0 = o.sBow + bowShift;
    const s1 = o.sStern - sternShift;
    return s0 + ((sPlan - o.sBow) * (s1 - s0)) / span;
  };
  const halfBreadthAtY = (s: number, y: number): number => o.halfBreadthAt(s) * sectionShare(y, o.railTopAt(s), shape);

  const u = hullStations(o.stations ?? 72);
  const sPlan = u.map(v => o.sBow + v * span);
  // Levels inside each band: its bottom and top, plus a mid level for tall bands so the tumblehome curves.
  const bandLevels = (k: number, s: number): number[] => {
    const y0 = k === 0 ? keelY : Math.min(o.bands[k - 1].top(s), o.railTopAt(s));
    const y1 = Math.max(y0, Math.min(o.bands[k].top(s), o.railTopAt(s)));
    const n = y1 - y0 > 1.6 ? Math.ceil((y1 - y0) / 1.2) : 1;
    return Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
  };
  const tDir = (side: number): V3 => [f.uz * side, 0, -f.ux * side];
  const sDir: V3 = [f.ux, 0, f.uz];

  for (let k = 0; k < o.bands.length; k++) {
    const soup = new BoatSoup();
    for (let i = 0; i < sPlan.length - 1; i++) {
      const la = bandLevels(k, sPlan[i]);
      const lb = bandLevels(k, sPlan[i + 1]);
      const n = Math.max(la.length, lb.length);
      const lev = (l: number[], j: number) => l[Math.min(l.length - 1, Math.round((j * (l.length - 1)) / (n - 1)))];
      for (let j = 0; j < n - 1; j++) {
        for (const side of [-1, 1]) {
          const p = (si: number, y: number): V3 => f.pt(sAtY(sPlan[si], y), y, side * halfBreadthAtY(sPlan[si], y));
          soup.quad(p(i, lev(la, j)), p(i + 1, lev(lb, j)), p(i + 1, lev(lb, j + 1)), p(i, lev(la, j + 1)), tDir(side));
        }
      }
    }
    // Transom: the band's slice across the stern station.
    const last = sPlan.length - 1;
    const lt = bandLevels(k, sPlan[last]);
    for (let j = 0; j < lt.length - 1; j++) {
      const q = (y: number, side: number): V3 => f.pt(sAtY(sPlan[last], y), y, side * halfBreadthAtY(sPlan[last], y));
      soup.quad(q(lt[j], -1), q(lt[j], 1), q(lt[j + 1], 1), q(lt[j + 1], -1), sDir);
    }
    if (!soup.isEmpty()) b.add(soup.geometry(), o.bands[k].colour);
  }

  // Keel-line cap (under water, keeps the shell closed).
  {
    const soup = new BoatSoup();
    for (let i = 0; i < sPlan.length - 1; i++) {
      const p = (si: number, side: number): V3 => f.pt(sAtY(sPlan[si], keelY), keelY, side * halfBreadthAtY(sPlan[si], keelY));
      soup.quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1), [0, -1, 0]);
    }
    b.add(soup.geometry(), o.bands[0].colour);
  }

  // Rail cap, inner bulwark and main deck. The inner line is the rail line moved in by the bulwark thickness.
  {
    const cap = new BoatSoup();
    const inner = new BoatSoup();
    const deck = new BoatSoup();
    const innerS0 = o.sBow + 0.6;
    const innerS1 = o.sStern - bulwark;
    const inPlan = u.map(v => innerS0 + v * (innerS1 - innerS0));
    const outer = (s: number, side: number): V3 => {
      const y = o.railTopAt(s);
      return f.pt(sAtY(s, y), y, side * halfBreadthAtY(s, y));
    };
    const innerTop = (s: number, side: number): V3 => {
      const y = o.railTopAt(s);
      return f.pt(sAtY(s, y), y, side * Math.max(0.05, halfBreadthAtY(s, y) - bulwark));
    };
    const innerDeck = (s: number, side: number): V3 => {
      const y = o.deckAt(s);
      return f.pt(sAtY(s, y), y, side * Math.max(0.05, halfBreadthAtY(s, o.railTopAt(s)) - bulwark));
    };
    for (let i = 0; i < sPlan.length - 1; i++) {
      for (const side of [-1, 1]) {
        cap.quad(outer(sPlan[i], side), outer(sPlan[i + 1], side), innerTop(sPlan[i + 1], side), innerTop(sPlan[i], side), [0, 1, 0]);
      }
    }
    // Transom rail cap
    {
      const s = sPlan[sPlan.length - 1];
      cap.quad(outer(s, -1), outer(s, 1), innerTop(s, 1), innerTop(s, -1), [0, 1, 0]);
    }
    for (let i = 0; i < inPlan.length - 1; i++) {
      for (const side of [-1, 1]) {
        const inward: V3 = [-f.uz * side, 0, f.ux * side];
        inner.quad(innerDeck(inPlan[i], side), innerDeck(inPlan[i + 1], side), innerTop(inPlan[i + 1], side), innerTop(inPlan[i], side), inward);
      }
      deck.quad(innerDeck(inPlan[i], -1), innerDeck(inPlan[i + 1], -1), innerDeck(inPlan[i + 1], 1), innerDeck(inPlan[i], 1), [0, 1, 0]);
    }
    // Inside of the transom and of the stem head
    {
      const s = inPlan[inPlan.length - 1];
      inner.quad(innerDeck(s, -1), innerDeck(s, 1), innerTop(s, 1), innerTop(s, -1), [-f.ux, 0, -f.uz]);
      const s0 = inPlan[0];
      inner.quad(innerDeck(s0, -1), innerDeck(s0, 1), innerTop(s0, 1), innerTop(s0, -1), [f.ux, 0, f.uz]);
    }
    b.add(cap.geometry(), o.capColour);
    b.add(inner.geometry(), o.innerColour);
    b.add(deck.geometry(), o.deckColour);
  }

  return { halfBreadthAtY, sAtY, railTopAt: o.railTopAt, deckAt: o.deckAt, sBow: o.sBow, sStern: o.sStern };
}

/**
 * A raised deck (forecastle, quarterdeck, poop) as a solid inside the bulwarks, from the main deck up to `yTop`
 * between plan stations s0 and s1, with its break bulkheads. `inset` keeps it inside the bulwark.
 */
export function addRaisedDeck(
  f: BoatFrame,
  b: BuildingTools,
  hull: TallShipHull,
  s0: number,
  s1: number,
  yTop: number,
  topColour: Colour,
  sideColour: Colour,
  inset = 0.3,
  steps = 14,
): void {
  const top = new BoatSoup();
  const side = new BoatSoup();
  const ss = Array.from({ length: steps + 1 }, (_, i) => s0 + ((s1 - s0) * i) / steps);
  const hw = (s: number) => Math.max(0.1, hull.halfBreadthAtY(s, hull.railTopAt(s)) - inset);
  const p = (s: number, y: number, sd: number): V3 => f.pt(hull.sAtY(s, y), y, sd * hw(s));
  for (let i = 0; i < steps; i++) {
    top.quad(p(ss[i], yTop, -1), p(ss[i + 1], yTop, -1), p(ss[i + 1], yTop, 1), p(ss[i], yTop, 1), [0, 1, 0]);
  }
  for (const [s, dir] of [[s0, -1], [s1, 1]] as const) {
    const yb = hull.deckAt(s) - 0.05;
    side.quad(p(s, yb, -1), p(s, yb, 1), p(s, yTop, 1), p(s, yTop, -1), [f.ux * dir, 0, f.uz * dir]);
  }
  b.add(top.geometry(), topColour);
  b.add(side.geometry(), sideColour);
}

/**
 * A square port in the hull side: a dark opening standing `proud` off the skin and, if `lidColour` is given, a lid
 * hinged on its top edge and swung out by `lidOpenDeg` (VOC gunport lids, red inside).
 */
export function addHullPort(
  f: BoatFrame,
  b: BuildingTools,
  hull: TallShipHull,
  s: number,
  yCentre: number,
  side: -1 | 1,
  size: number,
  holeColour: Colour,
  lidColour?: Colour,
  lidOpenDeg = 50,
  proud = 0.06,
): void {
  // The skin curves (tumblehome, bow flare): stand the port off the widest point it covers so no corner is buried.
  let tSurf = 0;
  for (const ds of [-size / 2, 0, size / 2]) for (const dy of [-size / 2, 0, size / 2]) tSurf = Math.max(tSurf, hull.halfBreadthAtY(s + ds, yCentre + dy));
  const sAt = hull.sAtY(s, yCentre);
  const [x, z] = f.at(sAt, side * (tSurf + proud / 2));
  b.box(x, yCentre - size / 2, z, proud, size, size, holeColour, f.ang);
  if (!lidColour) return;
  // Lid hinged on the top edge, its lower edge swung out by lidOpenDeg.
  const a = (lidOpenDeg * Math.PI) / 180;
  const tH = side * (tSurf + proud + 0.02);
  const yH = yCentre + size / 2 + 0.03;
  const yL = yH - size * Math.cos(a);
  const tL = tH + side * size * Math.sin(a);
  const h = size * 0.52;
  addQuadSlab(f, b, [sAt - h, yH, tH], [sAt + h, yH, tH], [sAt + h, yL, tL], [sAt - h, yL, tL], 0.08, lidColour);
}

/** A thin slab from four boat-local corners (a planar quad) thickened by `thick` along its normal. */
export function addQuadSlab(f: BoatFrame, b: BuildingTools, p0: V3, p1: V3, p2: V3, p3: V3, thick: number, col: Colour): void {
  const q = [p0, p1, p2, p3].map(p => new T.Vector3(...f.pt(p[0], p[1], p[2])));
  const n = new T.Vector3().subVectors(q[1], q[0]).cross(new T.Vector3().subVectors(q[3], q[0])).normalize().multiplyScalar(thick / 2);
  const top = q.map(v => v.clone().add(n));
  const bot = q.map(v => v.clone().sub(n));
  const soup = new BoatSoup();
  const v = (x: T.Vector3): V3 => [x.x, x.y, x.z];
  const c = q.reduce((acc, x) => acc.add(x), new T.Vector3()).multiplyScalar(0.25);
  const out = (a: T.Vector3, bb: T.Vector3): V3 => {
    const m = new T.Vector3().addVectors(a, bb).multiplyScalar(0.5).sub(c);
    return [m.x, m.y, m.z];
  };
  soup.quad(v(top[0]), v(top[1]), v(top[2]), v(top[3]), [n.x, n.y, n.z]);
  soup.quad(v(bot[0]), v(bot[3]), v(bot[2]), v(bot[1]), [-n.x, -n.y, -n.z]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    soup.quad(v(bot[i]), v(bot[j]), v(top[j]), v(top[i]), out(q[i], q[j]));
  }
  b.add(soup.geometry(), col);
}

// ---------------------------------------------------------------------------------------------------------------
// Masts, yards and rigging
// ---------------------------------------------------------------------------------------------------------------

export interface MastSection {
  length: number;
  radiusBottom: number;
  radiusTop: number;
  colour: Colour;
}

export interface SquareYard {
  /** Height of the yard above the waterline. */
  y: number;
  length: number;
  radius: number;
  colour: Colour;
  /** Furled sail bundle on top of the yard, as a share of the yard length. */
  furled?: { colour: Colour; radius: number; share?: number };
  /** Lifts from the masthead above to the yardarms. */
  lifts?: { colour: Colour; radius: number };
}

export interface SquareMastSpec {
  /** Mast station s at its foot and foot height (the deck it stands on). */
  s: number;
  footY: number;
  /** Aft rake of the mast in degrees (positive leans the head towards +s). */
  rakeDeg?: number;
  /** Lower mast, topmast, topgallant ... from the foot up. */
  sections: MastSection[];
  /** Overlap of each section with the one below (the doubling). */
  doubling: number;
  /** A round top just below the head of section `section` (VOC tops), or crosstrees (`round: false`). */
  tops?: { section: number; radius: number; colour: Colour; round: boolean; depth?: number }[];
  yards?: SquareYard[];
  truck?: { colour: Colour; radius: number };
}

export interface MastPlan {
  /** Per section: foot and head height, and the section's axis offset in s (topmasts stand forward of the head). */
  sections: { y0: number; y1: number; ds: number }[];
  /** Height of the truck. */
  topY: number;
  /** s of the mast axis at height y. */
  sAt: (y: number) => number;
}

/** Stack the sections with their doublings. Pure (tested). */
export function planMast(spec: SquareMastSpec): MastPlan {
  const rake = Math.tan(((spec.rakeDeg ?? 0) * Math.PI) / 180);
  const sections: MastPlan['sections'] = [];
  let y = spec.footY;
  let ds = 0;
  spec.sections.forEach((sec, i) => {
    if (i > 0) {
      const prev = spec.sections[i - 1];
      y -= spec.doubling;
      ds -= prev.radiusTop + sec.radiusBottom + 0.04;
    }
    sections.push({ y0: y, y1: y + sec.length, ds });
    y += sec.length;
  });
  const sAt = (yy: number) => spec.s + (yy - spec.footY) * rake;
  return { sections, topY: y, sAt };
}

export function buildSquareMast(f: BoatFrame, b: BuildingTools, spec: SquareMastSpec): MastPlan {
  const plan = planMast(spec);
  spec.sections.forEach((sec, i) => {
    const { y0, y1, ds } = plan.sections[i];
    addSpar(f, b, [plan.sAt(y0) + ds, y0, 0], [plan.sAt(y1) + ds, y1, 0], sec.radiusBottom, sec.radiusTop, sec.colour, i === 0 ? 12 : 8);
    // Cap (eselshoofd) at the head of every section that carries another: a dark block.
    if (i < spec.sections.length - 1) {
      const [x, z] = f.at(plan.sAt(y1) + ds - 0.2, 0);
      b.box(x, y1 - 0.25, z, sec.radiusTop * 2.6, 0.35, sec.radiusTop * 2 + spec.sections[i + 1].radiusBottom * 2 + 0.5, 'dark', f.ang);
    }
  });
  for (const top of spec.tops ?? []) {
    const { y1, ds } = plan.sections[top.section];
    const yTop = y1 - spec.doubling + 0.05;
    const [x, z] = f.at(plan.sAt(yTop) + ds - 0.15, 0);
    if (top.round) {
      const depth = top.depth ?? 0.45;
      b.add(new T.CylinderGeometry(top.radius, top.radius * 0.9, depth, 18), top.colour, x, yTop, z, f.ang);
    } else {
      // Crosstrees and trestletrees
      b.box(x, yTop - 0.08, z, top.radius * 2, 0.16, 0.16, top.colour, f.ang);
      b.box(x, yTop + 0.06, z, 0.5, 0.14, top.radius * 0.9, top.colour, f.ang);
    }
  }
  for (const yd of spec.yards ?? []) {
    const sy = plan.sAt(yd.y) - 0.45;
    const half = yd.length / 2;
    addSpar(f, b, [sy, yd.y, 0], [sy, yd.y, -half], yd.radius, yd.radius * 0.45, yd.colour, 8);
    addSpar(f, b, [sy, yd.y, 0], [sy, yd.y, half], yd.radius, yd.radius * 0.45, yd.colour, 8);
    if (yd.furled) {
      const hs = (yd.length * (yd.furled.share ?? 0.82)) / 2;
      const r = yd.furled.radius;
      const yF = yd.y + yd.radius + r * 0.55;
      addSpar(f, b, [sy - 0.05, yF, 0], [sy - 0.05, yF, -hs], r, r * 0.55, yd.furled.colour, 8);
      addSpar(f, b, [sy - 0.05, yF, 0], [sy - 0.05, yF, hs], r, r * 0.55, yd.furled.colour, 8);
    }
    if (yd.lifts) {
      // From the head of the section the yard hangs on.
      const sec = plan.sections.find(p => p.y1 > yd.y + 0.5) ?? plan.sections[plan.sections.length - 1];
      for (const side of [-1, 1]) {
        addLine(f, b, [plan.sAt(sec.y1) + sec.ds, sec.y1 - 0.3, 0], [sy, yd.y, side * half * 0.95], yd.lifts.radius, yd.lifts.colour);
      }
    }
  }
  if (spec.truck) {
    const [x, z] = f.at(plan.sAt(plan.topY) + plan.sections[plan.sections.length - 1].ds, 0);
    b.add(new T.CylinderGeometry(spec.truck.radius, spec.truck.radius, 0.18, 10), spec.truck.colour, x, plan.topY + 0.09, z, 0);
  }
  return plan;
}

export interface ShroudSpec {
  /** Mast head the shrouds go to. */
  headS: number;
  headY: number;
  /** Half-spread at the masthead (shrouds pass either side of the mast). */
  headT: number;
  /** Chain line: first chainplate station, spacing towards +s, height and half-breadth. */
  chainS: number;
  chainSpacing: number;
  chainY: number;
  chainT: number;
  count: number;
  radius: number;
  colour: Colour;
  /** Ratlines: vertical spacing (0 for none), radius and colour. */
  ratlineStep: number;
  ratlineRadius?: number;
  ratlineColour?: Colour;
}

/** Heights of the ratlines between the chain and the head, leaving 0.7 m clear at both ends. Pure (tested). */
export function planRatlines(chainY: number, headY: number, step: number): number[] {
  if (step <= 0 || headY - chainY < 2) return [];
  const out: number[] = [];
  for (let y = chainY + 0.7; y <= headY - 0.7 + 1e-9; y += step) out.push(Number(y.toFixed(3)));
  return out;
}

/** Shrouds on both sides with simplified ratlines (one straight line across the shrouds at each height). */
export function addShrouds(f: BoatFrame, b: BuildingTools, spec: ShroudSpec): void {
  const lerp = (a: V3, c: V3, y: number): V3 => {
    const u = (y - a[1]) / (c[1] - a[1]);
    return [a[0] + (c[0] - a[0]) * u, y, a[2] + (c[2] - a[2]) * u];
  };
  for (const side of [-1, 1]) {
    const lines: [V3, V3][] = [];
    for (let i = 0; i < spec.count; i++) {
      const foot: V3 = [spec.chainS + i * spec.chainSpacing, spec.chainY, side * spec.chainT];
      const head: V3 = [spec.headS, spec.headY, side * spec.headT];
      lines.push([foot, head]);
      addLine(f, b, foot, head, spec.radius, spec.colour);
    }
    if (lines.length < 2) continue;
    for (const y of planRatlines(spec.chainY, spec.headY, spec.ratlineStep)) {
      const a = lerp(lines[0][0], lines[0][1], y);
      const c = lerp(lines[lines.length - 1][0], lines[lines.length - 1][1], y);
      addLine(f, b, a, c, spec.ratlineRadius ?? spec.radius * 0.7, spec.ratlineColour ?? spec.colour);
    }
  }
}

/** Bowsprit from its heel on deck, raked up at `angleDeg`, tapered; returns the tip (s, y). */
export function addBowsprit(
  f: BoatFrame,
  b: BuildingTools,
  heel: { s: number; y: number },
  angleDeg: number,
  length: number,
  r0: number,
  r1: number,
  col: Colour,
): { s: number; y: number } {
  const a = (angleDeg * Math.PI) / 180;
  const tip = { s: heel.s - Math.cos(a) * length, y: heel.y + Math.sin(a) * length };
  addSpar(f, b, [heel.s, heel.y, 0], [tip.s, tip.y, 0], r0, r1, col, 10);
  return tip;
}

/**
 * A lateen yard (VOC mizzen) crossing the mast at `crossY`, its fore end low, tilted `angleDeg` from horizontal,
 * `foreShare` of its length forward of the mast, with the sail furled along it.
 */
export function addLateenYard(
  f: BoatFrame,
  b: BuildingTools,
  mastS: number,
  crossY: number,
  length: number,
  angleDeg: number,
  foreShare: number,
  r: number,
  col: Colour,
  furled?: { colour: Colour; radius: number },
): void {
  const a = (angleDeg * Math.PI) / 180;
  const cs = mastS - 0.4;
  const fore: V3 = [cs - Math.cos(a) * length * foreShare, crossY - Math.sin(a) * length * foreShare, 0];
  const aft: V3 = [cs + Math.cos(a) * length * (1 - foreShare), crossY + Math.sin(a) * length * (1 - foreShare), 0];
  addSpar(f, b, [cs, crossY, 0], fore, r, r * 0.5, col);
  addSpar(f, b, [cs, crossY, 0], aft, r, r * 0.5, col);
  if (furled) {
    const off = r + furled.radius * 0.5;
    const n: V3 = [Math.sin(a) * off, -Math.cos(a) * off, 0];
    const mid: V3 = [cs + n[0], crossY + n[1], 0];
    const p = (q: V3, k: number): V3 => [mid[0] + (q[0] - cs) * k, mid[1] + (q[1] - crossY) * k, 0];
    addSpar(f, b, mid, p(fore, 0.85), furled.radius, furled.radius * 0.5, furled.colour);
    addSpar(f, b, mid, p(aft, 0.85), furled.radius, furled.radius * 0.5, furled.colour);
  }
}

/** Gaff and boom (a bark's spanker) aft of a mast, with the sail furled on the boom. */
export function addGaffRig(
  f: BoatFrame,
  b: BuildingTools,
  mastS: number,
  boomY: number,
  boomLength: number,
  gaffY: number,
  gaffLength: number,
  gaffPeakDeg: number,
  r: number,
  col: Colour,
  furled?: { colour: Colour; radius: number },
): void {
  addSpar(f, b, [mastS + 0.25, boomY, 0], [mastS + 0.25 + boomLength, boomY + 0.3, 0], r, r * 0.6, col);
  const a = (gaffPeakDeg * Math.PI) / 180;
  addSpar(f, b, [mastS + 0.25, gaffY, 0], [mastS + 0.25 + Math.cos(a) * gaffLength, gaffY + Math.sin(a) * gaffLength, 0], r * 0.9, r * 0.5, col);
  if (furled) {
    const y = boomY + r + furled.radius * 0.6;
    addSpar(f, b, [mastS + 0.6, y, 0], [mastS + 0.25 + boomLength * 0.9, y + 0.27, 0], furled.radius, furled.radius * 0.6, furled.colour);
  }
}

/** A flag on a staff: horizontal stripes from the top down, flying towards +s (aft) by default. */
export function addFlag(
  f: BoatFrame,
  b: BuildingTools,
  luff: { s: number; y: number; t: number },
  width: number,
  height: number,
  stripes: Colour[],
  fly: 1 | -1 = 1,
): void {
  const h = height / stripes.length;
  stripes.forEach((c, i) => {
    const [x, z] = f.at(luff.s + (fly * width) / 2, luff.t);
    b.box(x, luff.y - (i + 1) * h, z, 0.04, h, width, c, f.ang);
  });
}
