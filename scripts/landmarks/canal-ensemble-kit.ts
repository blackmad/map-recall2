/**
 * Helpers for the Centrum canal ensembles (lane rereview-ens-a-20261209): a row of canal houses, each its own BAG pand at its
 * own height, built as one hand block.
 *
 * `mansardPerPand`: 3DBAG draws each canal house's roof as many shards (a saddle cut at every chimney, dormer and rear step),
 * which read jumbled on the gallery card. Each listed pand gets its own `mansardShell` at its own eaves (the front cornice
 * line), so the row keeps its stepped roofline and every house reads as one roof; a pand not listed keeps 3DBAG's roof.
 * The new roof surfaces take their pand's index (mansardShell gives -1). Surfaces are returned in pand order of first
 * appearance; a pand's other surfaces keep their relative order.
 */
import earcutFn from 'earcut';
import {mansardShell, type MansardOpts} from './mansard-roof';

type Surf = {type: string; rings: number[][][]};

export function mansardPerPand<S extends Surf>(surfaces: S[], pandOf: number[], roofs: Record<number, MansardOpts>): {surfaces: S[]; pands: number[]} {
  const order: number[] = [];
  pandOf.forEach(p => { if (!order.includes(p)) order.push(p); });
  const outS: S[] = [], outP: number[] = [];
  for (const p of order) {
    const idx = pandOf.map((q, i) => (q === p ? i : -1)).filter(i => i >= 0);
    const sub = idx.map(i => surfaces[i]);
    const spec = roofs[p];
    if (!spec) { sub.forEach(s => { outS.push(s); outP.push(p); }); continue; }
    const r = mansardShell(sub as never, idx.map(() => p), spec);
    (r.surfaces as unknown as S[]).forEach((s, k) => { outS.push(s); outP.push(r.pands[k] === -1 ? p : r.pands[k]); });
  }
  return {surfaces: outS, pands: outP};
}

/** Window rows read off a rectified crop (metres above the crop's foot), scaled by `k` onto the model's wall height. */
export const scaleRows = (rows: [number, number][], k: number): [number, number][] =>
  rows.map(([a, b]) => [Math.round(a * k * 100) / 100, Math.round(b * k * 100) / 100]);

/**
 * `houseShells`: a canal house redrawn whole from its BAG footprint, in place of every 3DBAG surface of its pand (the gallery
 * card read mansards over 3DBAG's rear walls and shards as a heap; lane rereview-ens-a-20261209, second pass).
 *  - the main body: the footprint within `depth` m of the house's own front (its nearest point to the street line), walls
 *    from the ground to the roof, a saddle roof with its ridge parallel to the street: from `eaves` at the front and at the
 *    back up `run` m inward to `ridge` (a run under half the depth leaves a flat deck at `ridge`: the flat-topped mansard);
 *  - the rear wing: the rest of the footprint, walls to a flat roof at `rear` (its wall along the main body's back starts at
 *    the wing roof). A house's side walls rise to its own roof line, so a taller neighbour's side wall closes the step.
 * Every wall carries a vertex wherever a roof crease meets it, so walls and roof share their edges (no open loops). Pands not
 * listed keep their 3DBAG surfaces in order; with no houses the input comes back unchanged. `party` lists the edges of the
 * walls standing against another listed house (no street sees them: `isParty` tells the builder to keep them plain).
 */

export type HouseShell = {
  /** main body depth from the house's front (m) */
  depth: number;
  eaves: number;
  ridge: number;
  /** horizontal run of each slope (m); default half the main body's depth (a plain saddle) */
  run?: number;
  /** flat roof height of the rear wing (m) */
  rear?: number;
  /** the back slope's eaves, when lower than the front's (default `eaves`) */
  backEaves?: number;
  /** this house's own street line, when it fronts another street than the row's (a corner block's side street) */
  street?: {a: Pt; n: Pt};
  /**
   * a gable-fronted house: the main body's ridge runs back from the street over the middle of the front (its eaves on the
   * side walls, `run` the horizontal run of each slope across the front, default half its width), so the front and back walls
   * rise to a point at `ridge` (lane rereview-ens-b-20261209, Geldersekade's spout and warehouse gables)
   */
  across?: boolean;
  /**
   * with `across`: the ridge over the middle of the front itself rather than of the main body (lane
   * mon-herengracht-pass2-20261212: Singel 178's body widens 2.5 m to one side behind a 5.6 m front, which put the ridge 1.3 m
   * off the bell's axis and the gable window under the slope). The slopes run from the front's ends; body beyond them takes the
   * eaves. Absent: the body's middle, byte-identical.
   */
  acrossOnFront?: boolean;
  /**
   * lower bays (lane mon-prinsengracht-318-332-20261211: Koolhaas' Prinsengracht 328 keeps its right bay a storey under the
   * left one, a dormer on its roof): the front from `a` to `b` (two points on the front line, local x/z) tops out at `top`;
   * over that stretch the main body is cut down for `depth` m back from the front, its roof rising `rise` m (default 0: a flat
   * deck) towards the cut, where a step wall climbs to the house's own roof. The front and side walls take a vertex at each
   * step. Absent: the house as before, byte-identical.
   */
  steps?: StepBay[];
  /**
   * a jog in BAG's outline before the front (lane mon-gable-cut-20261211: Prinsengracht 801's outline takes in its stoop 1.3 m
   * before the front, and the stoop's edge then set the house's front): outline corners standing more than `keep` m (default
   * 0.3) before the line through `a` with outward normal `n` are left off, so the shell runs along that line and the builder
   * draws the stoop. Absent: the outline as before, byte-identical.
   */
  jog?: {a: Pt; n: Pt; keep?: number};
  /**
   * hipped ends (2026-12-22: Singel 200-208 and other canal corners, which the kit could only close with an upright gable end):
   * the roof also slopes up from the named sides, each over its own horizontal run (m), so a corner block turns its corner
   * with a sloped roof. `left` / `right` as seen from the street, `front` / `back` for a ridge running back from it
   * (`across`). All slopes start at `eaves`. Absent: the house as before, byte-identical.
   */
  hip?: {left?: number; right?: number; front?: number; back?: number};
};
export type StepBay = {a: Pt; b: Pt; top: number; depth: number; rise?: number};
type Pt = [number, number];
/** The part of a ring with lo <= f(p) <= hi (f linear), Sutherland-Hodgman against each bound; [] when nothing is left. */
export function clipSlab(ring: Pt[], f: (p: Pt) => number, lo: number, hi: number): Pt[][][] {
  const cut = (r: Pt[], keep: (x: number) => number): Pt[] => {
    const out: Pt[] = [];
    r.forEach((a, k) => {
      const b = r[(k + 1) % r.length], ka = keep(f(a)), kb = keep(f(b));
      if (ka >= 0) out.push(a);
      if ((ka >= 0) !== (kb >= 0)) { const t = ka / (ka - kb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    });
    return out;
  };
  const r = cut(cut(ring, x => x - lo), x => hi - x).map(p => [r3(p[0]), r3(p[1])] as Pt)
    .filter((p, i, all) => { const q = all[(i + 1) % all.length]; return p[0] !== q[0] || p[1] !== q[1]; });
  let ar = 0;
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; ar += p[0] * q[1] - q[0] * p[1]; });
  return r.length >= 3 && Math.abs(ar) > 1e-3 ? [[r]] : [];
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const openR = (r: Pt[]): Pt[] => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);

const insideRing = (ring: Pt[], p: Pt): boolean => {
  let r = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) r = !r;
  }
  return r;
};

export function houseShells<S extends Surf>(surfaces: S[], pandOf: number[], rings: number[][][], street: {a: Pt; n: Pt},
  houses: Record<number, HouseShell>): {surfaces: S[]; pands: number[]; party: [Pt, Pt][]} {
  if (!Object.keys(houses).length) return {surfaces, pands: pandOf, party: []};
  const party: [Pt, Pt][] = [];
  const outS: S[] = [], outP: number[] = [];
  surfaces.forEach((s, i) => { if (!houses[pandOf[i]]) { outS.push(s); outP.push(pandOf[i]); } });
  type Plan = {pand: number; foot: Pt[]; main: Pt[][][]; rearP: Pt[][][]; regions: Pt[][][][]; height: (p: Pt) => number; rearH: number;
    at: (p: Pt) => number; onCut: (a: Pt, b: Pt) => boolean;
    /** lower bays (`steps`): each its roof region, roof height and test; `wallTop` the walls' top across the steps */
    bays: {region: Pt[][][]; h: (p: Pt) => number}[]; wallTop: (p: Pt) => number; inBay: (p: Pt) => boolean};
  const plans: Plan[] = Object.entries(houses).map(([key, h]) => {
    const st = h.street ?? street, v: Pt = [-st.n[0], -st.n[1]], u: Pt = [v[1], -v[0]];
    const dOf = (p: Pt) => (p[0] - st.a[0]) * v[0] + (p[1] - st.a[1]) * v[1];
    const pand = Number(key), jog = h.jog;
    const kept = jog ? rings[pand].filter(p => (p[0] - jog.a[0]) * jog.n[0] + (p[1] - jog.a[1]) * jog.n[1] < (jog.keep ?? 0.3)) : rings[pand];
    const foot = openR(kept.map(p => [r3(p[0]), r3(p[1])] as Pt));
    // the house's front: its nearest outline edge over 1.5 m running along the street, within 2 m of its nearest corner; else
    // (a front broken into short pieces) the frontmost run of parallel edges with 1.5 m within 20 cm, at its longest edge's
    // line. A stoop or bay jutting out before it is left off: the builder draws those on the front
    const ds = foot.map(dOf), dMax = Math.max(...ds), dMin = Math.min(...ds);
    const along = foot.map((a, k) => [a, foot[(k + 1) % foot.length]] as [Pt, Pt]).map(([a, b]) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return {L, d: (dOf(a) + dOf(b)) / 2, par: L > 0.2 && Math.abs(((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1]) / L) > 0.95};
    }).filter(e => e.par && e.d < dMin + 2).sort((x, y) => x.d - y.d);
    const long = along.find(e => e.L > 1.5);
    const frontRun = along.map(e => along.filter(f => f.d >= e.d - 1e-6 && f.d <= e.d + 0.2)).find(es => es.reduce((m, f) => m + f.L, 0) >= 1.5);
    const d0 = long ? long.d : frontRun ? frontRun.reduce((m, e) => (e.L > m.L ? e : m)).d : dMin;
    const d1 = Math.min(dMax, d0 + h.depth);
    // corners within 20 cm of the front line move onto it: a few-cm jog in BAG's outline would stand a sliver of wall a hand's
    // breadth before or behind the front (z-fight with the front's trim)
    for (const p of foot) { const e = dOf(p) - d0; if (Math.abs(e) < 0.2 && e !== 0) { p[0] = r3(p[0] - v[0] * e); p[1] = r3(p[1] - v[1] * e); } }
    // and a corner left in a straight run goes (one wall per straight run: an opening across it stays on one wall)
    for (let k = foot.length - 1; k >= 0 && foot.length > 3; k--) {
      const a = foot[(k + foot.length - 1) % foot.length], b = foot[k], c = foot[(k + 1) % foot.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L > 0 && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / L < 0.01) foot.splice(k, 1);
    }
    const main = clipSlab(foot, dOf, d0 - 1e-4, d1);
    const rearP = d1 < dMax - 0.3 ? clipSlab(foot, dOf, d1, dMax + 1) : [];
    const run = Math.min(h.run ?? (d1 - d0) / 2, (d1 - d0) / 2), be = h.backEaves ?? h.eaves;
    const kF = (h.ridge - h.eaves) / run, kB = (h.ridge - be) / run;
    let height = (p: Pt) => { const d = dOf(p); return Math.min(h.ridge, h.eaves + kF * Math.max(0, d - d0), be + kB * (d1 - d)); };
    // roof regions: front slope, deck, back slope (split lines through the crease points)
    const dF = d0 + run, dB = kB > 0 ? d1 - (h.ridge - be) / kB : d1;
    let regions = [[d0 - 1, dF], ...(dB > dF + 1e-3 ? [[dF, dB]] : []), [Math.max(dF, dB), d1 + 1]]
      .flatMap(([lo, hi]) => (main.length ? [clipSlab(main[0][0], dOf, lo, hi)] : []));
    if (h.across && main.length) {
      // the gable-fronted saddle: slopes across the front from the side walls' eaves to a ridge over its middle
      const uOf = (p: Pt) => (p[0] - st.a[0]) * u[0] + (p[1] - st.a[1]) * u[1], us = main[0][0].map(uOf);
      const fu = h.acrossOnFront ? main[0][0].filter(p => dOf(p) - d0 < 0.5).map(uOf) : us;
      const u0 = Math.min(...fu), u1 = Math.max(...fu), half = (u1 - u0) / 2, uc = (u0 + u1) / 2;
      const runA = Math.min(h.run ?? half, half), kA = (h.ridge - h.eaves) / runA;
      height = (p: Pt) => Math.min(h.ridge, h.eaves + kA * Math.max(0, half - Math.abs(uOf(p) - uc)));
      const lo0 = h.acrossOnFront ? Math.min(...us) - 1 : u0 - 1, hi1 = h.acrossOnFront ? Math.max(...us) + 1 : u1 + 1;
      regions = [[lo0, u0 + runA], ...(runA < half - 1e-3 ? [[u0 + runA, u1 - runA]] : []), [u1 - runA, hi1]]
        .map(([lo, hi]) => clipSlab(main[0][0], uOf, lo, hi));
    }
    if (h.hip && main.length) {
      // every slope a plane rising from its own side; the roof is the lowest of them and each keeps the part where it is lowest
      const uOf = (p: Pt) => (p[0] - st.a[0]) * u[0] + (p[1] - st.a[1]) * u[1], us = main[0][0].map(uOf), u0 = Math.min(...us), u1 = Math.max(...us), rise = h.ridge - h.eaves;
      const side = (f: (p: Pt) => number, r: number, foot = h.eaves) => (p: Pt) => foot + (h.ridge - foot) * f(p) / r;
      const runS = Math.min(h.run ?? (h.across ? (u1 - u0) / 2 : (d1 - d0) / 2), h.across ? (u1 - u0) / 2 : (d1 - d0) / 2);
      const planes: ((p: Pt) => number)[] = h.across ? [side(p => uOf(p) - u0, runS), side(p => u1 - uOf(p), runS)] : [side(p => dOf(p) - d0, runS), side(p => d1 - dOf(p), runS, be)];
      const {left, right, front, back} = h.hip;
      // u runs to the viewer's left along the street line
      if (left) planes.push(side(p => u1 - uOf(p), left));
      if (right) planes.push(side(p => uOf(p) - u0, right));
      if (front) planes.push(side(p => dOf(p) - d0, front));
      if (back) planes.push(side(p => d1 - dOf(p), back));
      if (rise > 0) planes.push(() => h.ridge);
      height = (p: Pt) => Math.min(...planes.map(f => f(p)));
      regions = planes.map((f, i) => planes.reduce<Pt[][][]>((mp, g, j) => (i === j || !mp.length ? mp : clipSlab(mp[0][0], p => g(p) - f(p), j < i ? 1e-6 : -1e-6, 1e9)), main)).filter(r => r.length);
    }
    // the wing's roof: given, or 3DBAG's highest roof corner of this pand behind the main body, at most the back eaves
    const wingYs = surfaces.flatMap((s, i) => (pandOf[i] === pand && s.type === 'RoofSurface' ? s.rings[0] : []))
      .filter(p => dOf([p[0], p[2]]) > d1 + 0.3).map(p => p[1]);
    const rearH = Math.min(be, h.rear ?? (wingYs.length ? Math.max(3, ...wingYs) : 3));
    // lower bays: each cut out of the roof regions and given its own roof; the walls take the bay's top over it
    const bays: Plan['bays'] = [], tests: ((p: Pt) => number | null)[] = [];
    const uOfB = (p: Pt) => (p[0] - st.a[0]) * u[0] + (p[1] - st.a[1]) * u[1];
    for (const sb of h.steps ?? []) {
      if (!main.length) break;
      const ua = Math.min(uOfB(sb.a), uOfB(sb.b)), ub = Math.max(uOfB(sb.a), uOfB(sb.b)), dn = Math.min(d1, d0 + sb.depth);
      const rise = sb.rise ?? 0, bh = (p: Pt) => sb.top + rise * Math.max(0, Math.min(1, (dOf(p) - d0) / (dn - d0)));
      const strip = (r: Pt[]) => clipSlab(r, uOfB, ua, ub);
      const region = strip(main[0][0]).flatMap(q => clipSlab(q[0], dOf, d0 - 1, dn));
      if (!region.length) continue;
      regions = regions.flatMap(rg => rg.length ? [
        clipSlab(rg[0][0], uOfB, -1e9, ua), clipSlab(rg[0][0], uOfB, ub, 1e9),
        strip(rg[0][0]).flatMap(q => clipSlab(q[0], dOf, dn, 1e9))] : [rg]).filter(rg => rg.length);
      bays.push({region, h: bh});
      tests.push(p => { const uu = uOfB(p), d = dOf(p); return uu >= ua - 1e-6 && uu <= ub + 1e-6 && d <= dn + 1e-6 ? bh(p) : null; });
    }
    const wallTop = (p: Pt) => { for (const t of tests) { const y = t(p); if (y !== null) return y; } return height(p); };
    const inBay = (p: Pt) => tests.some(t => t(p) !== null);
    const at = (p: Pt) => (dOf(p) <= d1 + 1e-3 ? (tests.length ? wallTop(p) : height(p)) : rearP.length ? rearH : 0);
    const onCut = (a: Pt, b: Pt) => Math.abs(dOf(a) - d1) < 0.01 && Math.abs(dOf(b) - d1) < 0.01;
    return {pand, foot, main, rearP, regions, height, rearH, at, onCut, bays, wallTop, inBay};
  });
  // every roof corner of every house: walls are split there, so a wall meets its own and its neighbour's roof at a vertex
  const roofPts: Pt[] = plans.flatMap(P => [...P.regions, P.rearP, ...P.bays.map(B => B.region)].flatMap(mp => mp.flatMap(poly => poly.flat())));
  /** an edge's points: its ends and every roof corner on it, in order */
  const pts0 = (a: Pt, b: Pt): Pt[] => {
    const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, L = Math.sqrt(L2);
    const ts = [0, 1, ...roofPts.map(p => {
      const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2;
      const off = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L;
      return off < 0.005 && t > 1e-3 && t < 1 - 1e-3 ? t : -1;
    }).filter(t => t > 0)].sort((x, y) => x - y).filter((t, i, s) => i === 0 || t - s[i - 1] > 1e-4);
    return ts.map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as Pt);
  };
  for (const P of plans) {
    const add = (s: Surf) => { outS.push(s as S); outP.push(P.pand); };
    const tri = (mp: Pt[][][], y: (p: Pt) => number) => {
      for (const poly of mp) {
        const flat = poly.flat(), holes: number[] = [];
        let n = 0;
        poly.forEach((r, i) => { if (i) holes.push(n); n += r.length; });
        const idx = earcutFn(flat.flat(), holes, 2);
        for (let k = 0; k < idx.length; k += 3) {
          const t = [idx[k], idx[k + 1], idx[k + 2]].map(j => [flat[j][0], r3(y(flat[j])), flat[j][1]]);
          const ar = (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) - (t[2][0] - t[0][0]) * (t[1][2] - t[0][2]);
          if (Math.abs(ar) < 1e-4) continue;
          add({type: 'RoofSurface', rings: [ar < 0 ? t : [t[0], t[2], t[1]]]});
        }
      }
    };
    P.regions.forEach(rg => tri(rg, P.height));
    P.bays.forEach(B => tri(B.region, B.h));
    if (P.rearP.length) tri(P.rearP, () => P.rearH);
    // walls: every outline edge, split at the roof corners on it, from the ground (the wing roof on the main body's back; a
    // listed neighbour's roof on a party wall) to this house's roof; a wall with nothing above its foot is left out
    const walls = (mp: Pt[][][], top: (p: Pt) => number, skipCut: boolean, cutFoot: number) => {
      // each outline edge is cut where another listed house's corner lies on it: the part along that house and the part
      // open to the street become their own walls (a long side wall half against a shorter neighbour)
      const pieces = (a: Pt, b: Pt): [Pt, Pt][] => {
        const L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, L = Math.sqrt(L2);
        // just outside the edge at t (3 cm out, away from this house)
        const nrm: Pt = [-(b[1] - a[1]) / L * 0.03, (b[0] - a[0]) / L * 0.03];
        const sgn = insideRing(P.foot, [(a[0] + b[0]) / 2 + nrm[0], (a[1] + b[1]) / 2 + nrm[1]]) ? -1 : 1;
        const outAt = (t: number): Pt => [a[0] + (b[0] - a[0]) * t + sgn * nrm[0], a[1] + (b[1] - a[1]) * t + sgn * nrm[1]];
        const cuts = plans.filter(Q => Q !== P).flatMap(Q => Q.foot.map(p => {
          const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L2;
          const off = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L;
          // only where the neighbour starts or stops along the edge
          return off < 0.02 && t * L > 0.3 && (1 - t) * L > 0.3
            && insideRing(Q.foot, outAt(t - 0.15 / L)) !== insideRing(Q.foot, outAt(t + 0.15 / L)) ? t : -1;
        })).filter(t => t > 0).sort((x, y) => x - y).filter((t, i, all) => i === 0 || (t - all[i - 1]) * L > 0.3);
        const ts = [0, ...cuts, 1];
        return ts.slice(1).map((t, i) => [[a[0] + (b[0] - a[0]) * ts[i], a[1] + (b[1] - a[1]) * ts[i]], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]] as [Pt, Pt]);
      };
      for (const poly of mp) for (const r of poly) r.forEach((a0, k) => pieces(a0, r[(k + 1) % r.length]).forEach(([a, b]) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.05) return;
        const cut = P.onCut(a, b);
        if (cut && skipCut) return;
        // the neighbour across this edge: a listed house whose footprint holds the points 3 cm outside it along its whole length
        // (lots with a gap between them keep both walls whole: the gap stays closed)
        const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nrm: Pt = [-(b[1] - a[1]) / L * 0.03, (b[0] - a[0]) / L * 0.03];
        const sgn = insideRing(P.foot, [mid[0] + nrm[0], mid[1] + nrm[1]]) ? -1 : 1;
        const probes = [0.5, ...(L > 0.6 ? [0.15 / L, 1 - 0.15 / L] : [])].map(t => [a[0] + (b[0] - a[0]) * t + sgn * nrm[0], a[1] + (b[1] - a[1]) * t + sgn * nrm[1]] as Pt);
        const N = cut ? undefined : plans.find(Q => Q !== P && probes.every(q => insideRing(Q.foot, q)));
        // a party wall the neighbour's roof rises over along its whole length is left to the neighbour (ties: the lower pand
        // number keeps it); otherwise it stands from the ground, the one wall in that plane
        const hidden = N && pts0(a, b).every(p => N.at(p) >= top(p) - 1e-3) && (pts0(a, b).some(p => N.at(p) > top(p) + 1e-3) || N.pand < P.pand);
        const foot = (p: Pt) => (cut ? cutFoot : hidden ? top(p) : 0);
        const pts = pts0(a, b);
        if (pts.every(p => top(p) - foot(p) < 0.05)) return;
        // across a lower bay's edge the top steps: the point carries both heights (seen from either side along the edge)
        const tops = P.bays.length && !skipCut ? stepTops(pts, P.wallTop, P.height) : pts.map(p => [p, top(p)] as [Pt, number]);
        const ring = [...pts.map(p => [p[0], r3(foot(p)), p[1]]), ...tops.slice().reverse().map(([p, y]) => [p[0], r3(y), p[1]])]
          .filter((q, i, all) => { const w = all[(i + 1) % all.length]; return Math.abs(q[0] - w[0]) + Math.abs(q[1] - w[1]) + Math.abs(q[2] - w[2]) > 1e-6; });
        if (ring.length < 3) return;
        add({type: 'WallSurface', rings: [ring]});
        if (N) party.push([a, b]);
      }));
    };
    walls(P.main, P.bays.length ? P.wallTop : P.height, false, P.rearP.length ? P.rearH : 0);
    walls(P.rearP, () => P.rearH, true, 0);
    // the step walls: a bay's edges inside the house climb from the bay's roof to the house's own, facing the bay
    for (const B of P.bays) for (const poly of B.region) for (const r of poly) r.forEach((a, k) => {
      const b = r[(k + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) return;
      const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nrm: Pt = [-(b[1] - a[1]) / L * 0.03, (b[0] - a[0]) / L * 0.03];
      const inner = (q: Pt) => insideRing(P.foot, q) && !P.inBay(q);
      if (!(inner([mid[0] + nrm[0], mid[1] + nrm[1]]) || inner([mid[0] - nrm[0], mid[1] - nrm[1]]))) return;
      if (!insideRing(P.foot, [mid[0] + nrm[0], mid[1] + nrm[1]]) || !insideRing(P.foot, [mid[0] - nrm[0], mid[1] - nrm[1]])) return;
      const pts = pts0(b, a);
      if (pts.every(p => P.height(p) - B.h(p) < 0.05)) return;
      const ring = [...pts.map(p => [p[0], r3(B.h(p)), p[1]]), ...pts.slice().reverse().map(p => [p[0], r3(Math.max(B.h(p), P.height(p))), p[1]])]
        .filter((q, i, all) => { const w = all[(i + 1) % all.length]; return Math.abs(q[0] - w[0]) + Math.abs(q[1] - w[1]) + Math.abs(q[2] - w[2]) > 1e-6; });
      if (ring.length >= 3) add({type: 'WallSurface', rings: [ring]});
    });
  }
  return {surfaces: outS, pands: outP, party};
}

/** A wall's top points along `pts` under `top`, a point where the top steps (a lower bay's edge) carrying both heights, the
 * one seen coming along the edge first. */
function stepTops(pts: Pt[], top: (p: Pt) => number, outer: (p: Pt) => number): [Pt, number][] {
  const out: [Pt, number][] = [];
  pts.forEach((p, i) => {
    const side = (q: Pt | undefined) => {
      if (!q) return null;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = Math.min(0.01, L / 2);
      return top([p[0] + (q[0] - p[0]) / L * e, p[1] + (q[1] - p[1]) / L * e]);
    };
    // on the step the bay's own top (exact at the point) and the house's roof (`outer`, exact) on the side that leaves the bay
    const yb = side(pts[i - 1]), ya = side(pts[i + 1]), y0 = top(p), off = (y: number | null) => y !== null && Math.abs(y - y0) > 0.05;
    if (off(yb) && !off(ya) && ya !== null) out.push([p, outer(p)], [p, y0]);
    else if (off(ya) && !off(yb) && yb !== null) out.push([p, y0], [p, outer(p)]);
    else out.push([p, off(yb) || off(ya) ? outer(p) : y0]);
  });
  return out;
}

/** A wall on one of `houseShells`' party edges (its centre within 3 cm of the edge): the builder keeps it plain. */
export const isParty = (party: [Pt, Pt][]) => (w: {cx: number; cz: number}) => party.some(([a, b]) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((w.cx - a[0]) * dx + (w.cz - a[1]) * dz) / L2));
  return Math.hypot(w.cx - a[0] - dx * t, w.cz - a[1] - dz * t) < 0.03;
});
