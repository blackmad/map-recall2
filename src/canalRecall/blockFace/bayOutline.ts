/**
 * Bay outline in the BAG footprint (Nassaukade 146, pand 0363100012160704): BAG draws a pand from above, so an erker that
 * overhangs the street is part of its outline, and 3DBAG extrudes that outline to the roof (146's 1.6 m wide, 0.84 m deep
 * canted bay stands to 13 m in LoD2.2 although the real erker is one storey). Frontage discovery then takes the bay's front
 * face for the house front (its sides stand ~51 degrees off the facade), so the strip, the fit and the gates see a 1.6 m
 * house.
 *
 * `chordOverBay` rebuilds such a pand's facts on the facade line: the frontage runs from the last facade vertex before the
 * bay to the first one after it, footprint rings and roof surfaces are clipped to the house side of that chord (heights
 * interpolated along clipped roof edges), and the front's top profile is resampled on the chord. The erker itself is then
 * the kit's job (`bayWindows.bays`). Pure and deterministic; the block-face intake applies it to the pands named by
 * `--bay-outline`.
 */
import {roofHeightAt, type BuildingFacts, type FrontFacts, type RD} from '../buildingRecipe/facts.ts';

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const round = (v: number, d = 4) => +v.toFixed(d);

/** Keep the part of a closed ring with signed distance <= tol from the line (point on it `p`, unit normal `n` pointing to the street). */
export function clipRing<P extends number[]>(ring: P[], p: number[], n: number[], tol = 0.02): P[] {
  const closed = ring.length > 1 && dist(ring[0], ring.at(-1)!) < 1e-9, pts = closed ? ring.slice(0, -1) : ring;
  const d = (q: number[]) => (q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1];
  const out: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], da = d(a), db = d(b);
    if (da <= tol) out.push(a);
    if ((da <= tol) !== (db <= tol)) {
      // Cross the line itself (d = 0) where the edge leaves or enters the kept side.
      const t = da / (da - db), q = a.map((v, k) => v + (b[k] - v) * Math.min(1, Math.max(0, t))) as P;
      out.push(q);
    }
  }
  const dedup = out.filter((q, i) => dist(q, out[(i + 1) % out.length]) > 1e-6);
  return closed && dedup.length ? [...dedup, dedup[0]] : dedup;
}

const areaOf = (ring: number[][]) => { let s = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };

/**
 * The facade chord around a bay: from the bay front (the discovered front), walk the footprint ring outward on both sides
 * while the edges are bay sides (more than 35 degrees off the bay front's direction, or standing in front of the facade
 * line); the first vertex after them on each side, then along the facade edge to its far end, gives the chord ends.
 */
export function bayChord(facts: BuildingFacts): {a: RD; b: RD} {
  const front = facts.fronts[0], ring = facts.bagFootprintRD[0];
  const pts = dist(ring[0], ring.at(-1)!) < 1e-9 ? ring.slice(0, -1) : ring, n = pts.length;
  const idx = (q: number[]) => pts.findIndex(v => dist(v, q) < 1e-4);
  const [fa, fb] = front.endpointsRD, ia = idx(fa), ib = idx(fb);
  if (ia < 0 || ib < 0) throw Error(`${facts.pandId}: bay front endpoints are not BAG footprint vertices`);
  const u = [(fb[0] - fa[0]) / dist(fa, fb), (fb[1] - fa[1]) / dist(fa, fb)];
  // Ring direction from fa that does not run through fb first.
  const step = (ia + 1) % n === ib ? -1 : 1;
  const walk = (start: number, dir: number, sign: number): RD => {
    let i = start;
    for (let k = 0; k < 6; k++) {
      const j = (i + dir + n) % n, e = [pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]], len = Math.hypot(e[0], e[1]);
      const along = sign * (e[0] * u[0] + e[1] * u[1]) / len;
      // A facade edge runs along the front direction (within 35 degrees); the bay sides do not.
      if (along >= Math.cos(35 * Math.PI / 180)) return pts[j] as RD;
      i = j;
    }
    throw Error(`${facts.pandId}: no facade edge beside the bay within 6 ring edges`);
  };
  return {a: walk(ia, step, -1), b: walk(ib, -step, 1)};
}

/** Facts rebuilt on the chord a-b (left to right seen from the street): see the module comment. */
export function chordOverBay(facts: BuildingFacts, chord = bayChord(facts)): BuildingFacts {
  const {a, b} = chord, w = dist(a, b), u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
  const old = facts.fronts[0], n0 = old.outwardNormalRD;
  // Unit normal of the chord, on the street side (the side the discovered front faced).
  let n = [u[1], -u[0]];
  if (n[0] * n0[0] + n[1] * n0[1] < 0) n = [-n[0], -n[1]];
  const clipPoly = (poly: RD[][]) => poly.map(r => clipRing(r, a, n)).filter(r => r.length >= 3);
  const bagFootprintRD = clipPoly(facts.bagFootprintRD);
  const surveyFootprintPolygonsRD = facts.surveyFootprintPolygonsRD.map(clipPoly).filter(p => p.length && areaOf(p[0]) > 0.01);
  const roofsRD = facts.roofsRD.map(r => {
    const ringsRD = r.ringsRD.map(ring => clipRing(ring, a, n)).filter(ring => ring.length >= 3);
    if (!ringsRD.length || areaOf(ringsRD[0]) < 0.01) return null;
    const vertices = clipRing(r.vertices, a, n);
    return {...r, vertices, ringsRD, areaM2: round(r.areaM2 * areaOf(ringsRD[0]) / Math.max(1e-6, areaOf(r.ringsRD[0])), 2)};
  }).filter((r): r is BuildingFacts['roofsRD'][number] => r !== null);
  // The chain: every clipped survey vertex on the chord, in order along it.
  const onChord = surveyFootprintPolygonsRD.flatMap(p => p[0]).filter(q => Math.abs((q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]) < 0.03)
    .map(q => ({q: [q[0], q[1]] as RD, t: (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1]})).filter(x => x.t > -0.01 && x.t < w + 0.01).sort((x, y) => x.t - y.t);
  const chainRD = onChord.filter((x, i) => i === 0 || x.t - onChord[i - 1].t > 1e-4).map(x => x.q);
  if (!chainRD.length || dist(chainRD[0], a) > 1e-3 || dist(chainRD.at(-1)!, b) > 1e-3) throw Error(`${facts.pandId}: chord ends are not survey footprint vertices`);
  const topProfile: FrontFacts['topProfile'] = [];
  for (let k = 0; k <= 40; k++) {
    const t = w * (0.01 + 0.98 * k / 40), on = [a[0] + u[0] * t, a[1] + u[1] * t], h = roofHeightAt(roofsRD, [on[0] - n[0] * 0.08, on[1] - n[1] * 0.08], facts.heights.groundNAP);
    if (h !== null) topProfile.push({alongM: round(t, 3), heightM: h});
  }
  const hs = topProfile.map(p => p.heightM).sort((x, y) => x - y);
  const front: FrontFacts = {...old, endpointsRD: [a, b], chainRD, widthM: w, outwardNormalRD: [n[0], n[1]], topProfile, eavesM: hs[Math.floor(hs.length * 0.1)] ?? NaN, topM: hs.at(-1) ?? NaN,
    uncertainty: [...old.uncertainty, `Frontage rebuilt as the facade chord over a BAG bay outline (was the ${round(old.widthM, 2)} m bay front; blockFace/bayOutline.ts).`]};
  const roofZ = roofsRD.flatMap(r => r.vertices.map(v => v[2] - facts.heights.groundNAP));
  return {...facts, bagFootprintRD, surveyFootprintPolygonsRD, roofsRD, fronts: [front, ...facts.fronts.slice(1)],
    heights: {...facts.heights, roofMinM: round(Math.min(...roofZ), 2), roofMaxM: round(Math.max(...roofZ), 2)}};
}

/** A bay standing in front of a discovered front whose ends already sit on the facade line. */
export interface FrontBump {
  fromM: number; toM: number; depthM: number; centre: number;
  /**
   * Only when one endpoint stands on the bay (Eemsstraat 30, pand 111889: the erker runs into the party wall, so discovery
   * ends the front on the bay's side): two chain vertices on the facade line, the rear supporting line of the chain.
   * `fromM`/`toM`/`centre` are then measured along that line, between the endpoints' projections onto it.
   */
  lineRD?: [RD, RD];
}
/** Least outward depth (m) of a chain vertex that makes it a bay, not a jog of the brickwork. */
export const BUMP_MIN_DEPTH_M = 0.25;

/**
 * The bay in a front's chain (Rivierenbuurt 1934 rows, Boterdiepstraat 36-66: BAG outlines carry the canted brick erker,
 * 0.8 m deep and 2.7 m along a 6.1 m front, and discovery keeps the whole 6.1 m front "across a native jog"): the chain
 * vertices standing more than `BUMP_MIN_DEPTH_M` in front of the line through the front's two endpoints, as metres along
 * the front from its first endpoint (left seen from the street), their deepest offset and the centre as a share of the
 * width. Null when the chain is straight, or when an endpoint itself is off the facade line (a bay-front discovery:
 * `chordOverBay` with `bayChord`).
 */
export function frontBump(front: Pick<FrontFacts, 'endpointsRD' | 'chainRD' | 'outwardNormalRD'>): FrontBump | null {
  const along = (a: RD, b: RD) => {
    const w = dist(a, b), u = [(b[0] - a[0]) / w, (b[1] - a[1]) / w];
    let n = [u[1], -u[0]];
    if (n[0] * front.outwardNormalRD[0] + n[1] * front.outwardNormalRD[1] < 0) n = [-n[0], -n[1]];
    return (q: number[]) => ({t: (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], d: (q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1]});
  };
  const [a, b] = front.endpointsRD;
  let at = along(a, b), lineRD: [RD, RD] | undefined;
  // An endpoint on the bay puts facade vertices behind the endpoint line: take the chain's rear supporting line instead
  // (through two chain vertices at least 1.5 m apart with no vertex more than 3 cm behind it), the longest such.
  if (front.chainRD.some(q => at(q).d < -0.05)) {
    let best: {i: number; j: number; span: number} | null = null;
    const c = front.chainRD;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      const span = dist(c[i], c[j]);
      if (span < 1.5 || (best && span <= best.span)) continue;
      const f = along(c[i], c[j]);
      if (c.every(q => f(q).d > -0.03)) best = {i, j, span};
    }
    if (!best) return null;
    lineRD = [c[best.i], c[best.j]];
    at = along(...lineRD);
  }
  const t0 = at(a).t, t1 = at(b).t, w = t1 - t0;
  const out = front.chainRD.map(at).filter(x => x.d > BUMP_MIN_DEPTH_M);
  if (!out.length || w <= 0) return null;
  const fromM = Math.min(...out.map(x => x.t)) - t0, toM = Math.max(...out.map(x => x.t)) - t0;
  return {fromM: round(fromM, 2), toM: round(toM, 2), depthM: round(Math.max(...out.map(x => x.d)), 2), centre: round((fromM + toM) / 2 / w, 3), ...(lineRD ? {lineRD} : {})};
}

/**
 * `chordOverBay` on the front's own endpoints when its chain carries a bay (`frontBump`): the footprint, survey polygons
 * and roofs are clipped to the facade line, so the kit draws the erker (`bayWindows`) and the chunk front is one straight
 * surveyed wall. Null when there is no bump.
 */
export function chordOverFrontBump(facts: BuildingFacts): BuildingFacts | null {
  const f = facts.fronts[0], bump = frontBump(f);
  if (!bump) return null;
  let chord = {a: f.endpointsRD[0], b: f.endpointsRD[1]};
  if (bump.lineRD) {
    // The chord ends: the footprint vertices on the facade line nearest the discovered endpoints (Eemsstraat 30: the
    // party corner the neighbour's front starts from, beside the bay's side).
    const [p, q] = bump.lineRD, w = dist(p, q), n = [(q[1] - p[1]) / w, -(q[0] - p[0]) / w];
    const ring = facts.bagFootprintRD[0], onLine = ring.filter(v => Math.abs((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]) < 0.03);
    const nearest = (e: RD) => onLine.reduce((m, v) => dist(v, e) < dist(m, e) ? v : m, onLine[0]);
    if (onLine.length < 2) return null;
    chord = {a: [nearest(chord.a)[0], nearest(chord.a)[1]], b: [nearest(chord.b)[0], nearest(chord.b)[1]]};
    if (dist(chord.a, chord.b) < 1) return null;
  }
  const next = chordOverBay(facts, chord);
  // Where the facade line runs through an outline vertex (BAG draws the erker's foot on it), clipping adds the cut point
  // beside that vertex; the near-duplicate (Boterdiepstraat 40: 0.2 mm) folds the roof prism. Every vertex within 1 cm
  // of one already seen (survey footprint first, then BAG, then the roofs) takes that one's plan position, so all rings
  // share it, and repeats in a ring are dropped (the explicit `--bay-outline=<pand6>` path stays as it was).
  const seen: number[][] = [];
  const canon = <T extends number[]>(v: T): T => {
    const k = seen.find(q => Math.hypot(q[0] - v[0], q[1] - v[1]) < 0.01);
    if (!k) { seen.push(v); return v; }
    return (v.length > 2 ? [k[0], k[1], ...v.slice(2)] : [k[0], k[1]]) as T;
  };
  const ring = <T extends number[]>(r: T[]): T[] => {
    const c = r.map(canon);
    let out = c.filter((v, i) => { const q = c[(i + c.length - 1) % c.length]; return q[0] !== v[0] || q[1] !== v[1]; });
    // A spike along the facade line (Eemsstraat 30: the bay side ends 0.2 m past the party corner, so the clipped ring
    // runs out along the line and back): drop a vertex whose two edges turn back on each other with no area between.
    for (let again = true; again && out.length > 3;) {
      again = false;
      for (let i = 0; i < out.length; i++) {
        const p = out[(i + out.length - 1) % out.length], v = out[i], q = out[(i + 1) % out.length];
        const e1 = [v[0] - p[0], v[1] - p[1]], e2 = [q[0] - v[0], q[1] - v[1]];
        if (Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) < 1e-3 && e1[0] * e2[0] + e1[1] * e2[1] < 0) { out = out.filter((_, k) => k !== i); again = true; break; }
      }
    }
    return out.length >= 3 ? out : c;
  };
  const surveyFootprintPolygonsRD = next.surveyFootprintPolygonsRD.map(p => p.map(ring)), bagFootprintRD = next.bagFootprintRD.map(ring);
  return {...next, bagFootprintRD, surveyFootprintPolygonsRD, roofsRD: next.roofsRD.map(r => ({...r, vertices: ring(r.vertices), ringsRD: r.ringsRD.map(ring)}))};
}

/** A recessed stretch of street wall beside a discovered front (`frontStep`), within these bounds (m). */
export const FRONT_STEP = {minDepthM: 0.35, maxDepthM: 2.5, minWidthM: 0.8, maxWidthM: 3, levelM: 0.3} as const;
export interface FrontStep { side: 'left' | 'right'; depthM: number; widthM: number; corner: RD; inner: RD; far: RD; filled: RD }

/**
 * Stepped fronts (hartplein-13-21, Roelof Hartplein 15-21, 1899: "what's with the grey bars?"): each house's street wall
 * is a 4.0 m stretch carrying the balcony stack and, beside it, a 1.85 m stretch of brick piers stepped 1.8 m back.
 * Frontage discovery keeps the straight 4.0 m face (a jog over 1 m ends the front), so the strip never rectified the
 * recessed stretch (grey columns between the spans) and the kit drew the pier strip as blank side wall. `frontStep` finds,
 * at either end of the front, the ring path: front end -> step edge inward (FRONT_STEP depth, square to the front) ->
 * a stretch parallel to the front (FRONT_STEP width, level within `levelM`) -> the party edge running inward.
 */
export function frontSteps(facts: Pick<BuildingFacts, 'bagFootprintRD' | 'fronts'>): FrontStep[] {
  const f = facts.fronts[0], [fa, fb] = f.endpointsRD, ring0 = facts.bagFootprintRD[0];
  const pts = dist(ring0[0], ring0.at(-1)!) < 1e-9 ? ring0.slice(0, -1) : ring0, n = pts.length;
  const idx = (q: number[]) => pts.findIndex(v => dist(v, q) < 1e-3), ia = idx(fa), ib = idx(fb);
  if (ia < 0 || ib < 0 || n < 5) return [];
  const w = dist(fa, fb), u = [(fb[0] - fa[0]) / w, (fb[1] - fa[1]) / w], nn = f.outwardNormalRD;
  const d = (q: number[]) => (q[0] - fa[0]) * nn[0] + (q[1] - fa[1]) * nn[1], t = (q: number[]) => (q[0] - fa[0]) * u[0] + (q[1] - fa[1]) * u[1];
  // Walk away from the other endpoint: the ring neighbour of the end that is not on the front chain.
  const away = (i: number, other: number) => ((i + 1) % n === other || f.chainRD.some(c => dist(c, pts[(i + 1) % n]) < 1e-3) ? -1 : 1);
  const out: FrontStep[] = [];
  for (const [side, i, other, sign] of [['left', ia, ib, -1], ['right', ib, ia, 1]] as const) {
    const s = away(i, other), p = (k: number) => pts[((i + s * k) % n + n) % n];
    const e = p(0), s1 = p(1), s2 = p(2), s3 = p(3), depth = -d(s1);
    if (depth < FRONT_STEP.minDepthM || depth > FRONT_STEP.maxDepthM || Math.abs(t(s1) - t(e)) > 0.3) continue;
    const width = sign * (t(s2) - t(s1));
    if (width < FRONT_STEP.minWidthM || width > FRONT_STEP.maxWidthM || Math.abs(d(s2) - d(s1)) > FRONT_STEP.levelM) continue;
    if (!(d(s3) < d(s2) - FRONT_STEP.levelM)) continue;
    const filled: RD = [s2[0] - d(s2) * nn[0], s2[1] - d(s2) * nn[1]];
    out.push({side, depthM: round(depth, 2), widthM: round(width, 2), corner: e as RD, inner: s1 as RD, far: s2 as RD, filled});
  }
  return out;
}

/**
 * The front rebuilt over its steps (`frontSteps`): each recessed stretch is filled out to the front's plane (the far
 * corner moves onto it, the step and the old end vertex go), in the BAG and survey footprints, a flat roof at the front
 * eaves covers the fill, and the front runs over the whole street wall. The kit has one plane per front: the recess is
 * drawn flush (lean intents say so in `schemaLimits`). Null when the front has no step.
 */
export function chordOverFrontStep(facts: BuildingFacts): BuildingFacts | null {
  const steps = frontSteps(facts);
  if (!steps.length) return null;
  const old = facts.fronts[0];
  const near = (a: number[], b: number[]) => dist(a, b) < 0.03;
  const fix = <P extends number[]>(ring: P[]): P[] => {
    const closed = ring.length > 1 && dist(ring[0], ring.at(-1)!) < 1e-9, pts = closed ? ring.slice(0, -1) : ring;
    let o = pts.filter(v => !steps.some(st => near(v, st.inner) || near(v, st.corner)));
    o = o.map(v => { const st = steps.find(x => near(v, x.far)); return st ? [st.filled[0], st.filled[1], ...v.slice(2)] as unknown as P : v; });
    return closed ? [...o, o[0]] : o;
  };
  const bagFootprintRD = facts.bagFootprintRD.map(fix);
  const surveyFootprintPolygonsRD = facts.surveyFootprintPolygonsRD.map(p => [fix(p[0]), ...p.slice(1)]);
  const z = facts.heights.groundNAP + old.eavesM;
  const fills = steps.map((st, k) => {
    const quad: RD[] = [st.corner, st.inner, st.far, st.filled];
    const ring = quad.map(q => [q[0], q[1], z]);
    return {surfaceId: `${facts.pandId}:front-step:${st.side}:${k}`, vertices: ring, ringsRD: [ring], slopeDeg: 0, areaM2: round(st.depthM * st.widthM, 2)};
  });
  const roofsRD = [...facts.roofsRD, ...fills] as BuildingFacts['roofsRD'];
  const a = steps.find(s => s.side === 'left')?.filled ?? old.endpointsRD[0], b = steps.find(s => s.side === 'right')?.filled ?? old.endpointsRD[1];
  const chainRD = [...(steps.some(s => s.side === 'left') ? [a] : []), ...old.chainRD.filter(c => !steps.some(st => near(c, st.corner))), ...(steps.some(s => s.side === 'right') ? [b] : [])];
  const w = dist(a, b), shift = steps.find(s => s.side === 'left')?.widthM ?? 0;
  const front: FrontFacts = {...old, endpointsRD: [a, b], chainRD, widthM: w, topProfile: old.topProfile.map(p => ({...p, alongM: round(p.alongM + shift, 3)})),
    uncertainty: [...old.uncertainty, `Frontage rebuilt over a stepped street wall: ${steps.map(s => `${s.side} ${s.widthM} m stretch ${s.depthM} m back filled to the front plane`).join('; ')} (was ${round(old.widthM, 2)} m; blockFace/bayOutline.ts chordOverFrontStep).`]};
  return {...facts, bagFootprintRD, surveyFootprintPolygonsRD, roofsRD, fronts: [front, ...facts.fronts.slice(1)]};
}

/** A rounded corner at a front's end (`frontCurves`), within these bounds (m). */
export const FRONT_CURVE = {planeTolM: 0.05, minDepthM: 0.3, maxDepthM: 1.2, minWidthM: 0.8, maxWidthM: 3.5, monotonicTolM: 0.02} as const;
export interface FrontCurve { side: 'left' | 'right'; depthM: number; widthM: number; end: RD; filled: RD; dropped: RD[]; joins: RD }

/**
 * Rounded and cut corners (koninginneweg-5-13, Koninginneweg 5-9, 1896: "why failed?"). Pand 162397, the corner house:
 * the street wall runs straight for 7.4 m and then curves round the corner; frontage discovery ended the front 2.6 m into
 * the curve, so the front's chord stood 0.57 m inside the wall at the curve and 3.7 degrees off the straight wall, and the
 * kit refused it ("Grouped frontage is not a straight surveyed wall": an outset over its 0.5 m cap). Pand 159961: the
 * survey footprint cuts its corner by the recessed entrance of no. 11 (a 1.85 m chamfer to a point on the party wall
 * 1.03 m back) where BAG draws it square, and the kit refused it the same way. `frontCurves` finds, at either end of the
 * front chain, a run of chain vertices off the front plane (the plane of the chain's
 * longest segment), every one behind it, each nearer the plane than the last, the end `minDepthM`-`maxDepthM` behind
 * and the run `minWidthM`-`maxWidthM` along the front (centimetre chain jitter is not a curve). A front with a step (`frontSteps`) is left to that rule.
 */
export function frontCurves(facts: Pick<BuildingFacts, 'bagFootprintRD' | 'fronts'>): FrontCurve[] {
  if (frontSteps(facts).length) return [];
  const f = facts.fronts[0], chain = f.chainRD, nn = f.outwardNormalRD;
  if (chain.length < 3) return [];
  const a = chain[0], d = (q: number[]) => (q[0] - a[0]) * nn[0] + (q[1] - a[1]) * nn[1];
  const u = [-nn[1], nn[0]], t = (q: number[]) => (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1];
  let best = 0;
  for (let i = 1; i < chain.length - 1; i++) if (dist(chain[i], chain[i + 1]) > dist(chain[best], chain[best + 1])) best = i;
  const c = (d(chain[best]) + d(chain[best + 1])) / 2, off = (q: number[]) => d(q) - c;
  const out: FrontCurve[] = [];
  for (const [side, order] of [['left', chain], ['right', [...chain].reverse()]] as const) {
    let k = 0;
    while (k < order.length && Math.abs(off(order[k])) > FRONT_CURVE.planeTolM) k++;
    if (k < 1 || k >= order.length - 1) continue;
    const run = order.slice(0, k);
    if (run.some(q => off(q) > 0) || -off(run[0]) > FRONT_CURVE.maxDepthM || -off(run[0]) < FRONT_CURVE.minDepthM) continue;
    if (run.some((q, i) => i > 0 && Math.abs(off(q)) > Math.abs(off(run[i - 1])) + FRONT_CURVE.monotonicTolM)) continue;
    const width = Math.abs(t(order[k]) - t(order[0]));
    if (width > FRONT_CURVE.maxWidthM || width < FRONT_CURVE.minWidthM) continue;
    const e = order[0], filled: RD = [e[0] - off(e) * nn[0], e[1] - off(e) * nn[1]];
    out.push({side, depthM: round(-off(e), 2), widthM: round(width, 2), end: e as RD, filled, dropped: run.slice(1) as RD[], joins: order[k] as RD});
  }
  return out;
}

/**
 * The front squared over its rounded corners (`frontCurves`): the end vertex moves out to the front plane (the curve's
 * vertices between it and the straight wall go), in the BAG and survey footprints; a flat roof at the front eaves covers
 * the fill; the front's width is unchanged along the plane, so the strip keeps its spans. The kit draws the corner square
 * (lean intents say so in `schemaLimits`: `front.curve`). Null when the front has no rounded end.
 */
export function chordOverFrontCurve(facts: BuildingFacts): BuildingFacts | null {
  const curves = frontCurves(facts);
  if (!curves.length) return null;
  const old = facts.fronts[0];
  const near = (a: number[], b: number[]) => dist(a, b) < 0.03;
  // The end vertex stays (it is the party wall's corner); the filled corner goes between it and the straight wall.
  const fix = <P extends number[]>(ring: P[]): P[] => {
    const closed = ring.length > 1 && dist(ring[0], ring.at(-1)!) < 1e-9, pts = closed ? ring.slice(0, -1) : ring;
    const o = pts.filter(v => !curves.some(cv => cv.dropped.some(q => near(v, q))));
    for (const cv of curves) {
      const i = o.findIndex(v => near(v, cv.end)), j = o.findIndex(v => near(v, cv.joins)), m = o.length;
      if (i < 0 || j < 0) continue;
      const z = o[i].slice(2), q = [cv.filled[0], cv.filled[1], ...z] as unknown as P;
      if ((i + 1) % m === j) o.splice(i + 1, 0, q); else if ((j + 1) % m === i) o.splice(i, 0, q);
    }
    return closed ? [...o, o[0]] : o;
  };
  const bagFootprintRD = facts.bagFootprintRD.map(fix);
  const surveyFootprintPolygonsRD = facts.surveyFootprintPolygonsRD.map(p => [fix(p[0]), ...p.slice(1)]);
  // The fill's flat roof at the lowest of the front eaves and the 3DBAG roof minimum, so it never stands over the crown.
  const z = facts.heights.groundNAP + Math.min(old.eavesM, facts.heights.roofMinM ?? old.eavesM);
  const fills = curves.map((cv, k) => {
    const ring = [cv.filled, cv.joins, ...[...cv.dropped].reverse(), cv.end].map(q => [q[0], q[1], z]);
    return {surfaceId: `${facts.pandId}:front-curve:${cv.side}:${k}`, vertices: ring, ringsRD: [ring], slopeDeg: 0, areaM2: round(cv.depthM * cv.widthM / 2, 2)};
  });
  const roofsRD = [...facts.roofsRD, ...fills] as BuildingFacts['roofsRD'];
  const L = curves.find(c => c.side === 'left'), R = curves.find(c => c.side === 'right');
  const a = L?.filled ?? old.endpointsRD[0], b = R?.filled ?? old.endpointsRD[1];
  const chainRD = [a, ...old.chainRD.filter(q => !curves.some(cv => near(q, cv.end) || cv.dropped.some(x => near(q, x)))), b].filter((q, i, arr) => i === 0 || !near(q, arr[i - 1]));
  const front: FrontFacts = {...old, endpointsRD: [a, b], chainRD, widthM: dist(a, b),
    uncertainty: [...old.uncertainty, `Frontage squared over a rounded corner: ${curves.map(c => `${c.side} ${c.widthM} m curve up to ${c.depthM} m behind the front plane filled to it`).join('; ')} (was ${round(old.widthM, 2)} m; blockFace/bayOutline.ts chordOverFrontCurve).`]};
  return {...facts, bagFootprintRD, surveyFootprintPolygonsRD, roofsRD, fronts: [front, ...facts.fronts.slice(1)]};
}
