import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, longBand, type Front, type P2, type Seg, type Src, type Win} from './hand-block-kit';
import source from './hoofdweg-kramer-footprints.json';

/**
 * P.L. Kramer's 1923 housing on the west side of the Hoofdweg, De Baarsjes: Hoofdweg 143-241, fifty BAG panden from the
 * Postjesweg to the Willem Schoutenstraat (gemeentelijk monument 200725, "Hoofdweg tussen Postjesweg en Willem
 * Schoutenstraat", with Kramer's matching east-side blocks; ordekaart object 15155, orde 1). Lane blocks-west-20261206.
 *
 * One model with two fronts, one per leg of the street wall (the Hoofdweg kinks at the Davisstraat): 'zuid' (Hoofdweg
 * 143-191, the six-storey Postjesweg corner and 22 houses) and 'noord' (Hoofdweg 193-241, 21 houses and the five-storey
 * Willem Schoutenstraat corner). Shell: the 3DBAG LoD2.2 of every pand merged by block-pands-prepare.ts (party walls
 * dropped, heights on one datum).
 *
 * The street front, read from one rectified elevation of the whole face (block-face intake strip, Gemeente Amsterdam
 * panoramas of 2024-12-06, CC BY 4.0; b_20241206_0806_Track35/Track57 spheres), 40 px/m:
 *  - grey-brown brick, four storeys under a flat roof behind a brick parapet (12.85 m);
 *  - one continuous horizontal band per storey: a light rendered strip (0.98-2.6, 3.85-5.73, 6.98-8.85, 9.98-11.85 m) with
 *    the windows in it at a 2.0 m pitch, three per 6 m house; brick courses between the bands ("schier eindeloze
 *    vensterreeksen" in the monument text). Cream panels south of Hoofdweg 213, grey panels from there north (the monument
 *    notes the north part's different infill);
 *  - every sixth house boundary a staircase strip (risaliet) of plain brick, 4.8 m wide, with paired stair windows and a
 *    portiek entrance under a white canopy, its edges standing proud (the "opkrullende" corners), its top over the parapet;
 *  - between them, four front doors coupled under one white canopy (luifel) between brick piers, twice per strip;
 *  - the Postjesweg corner: six storeys of dark brown brick (19 m), the bands run on, a blank corner strip, shops with a
 *    dark fascia and a set-back top storey;
 *  - the Willem Schoutenstraat corner (Hoofdweg 233-241): no bands, white-framed windows punched into brick on every
 *    storey, a fifth storey of plain brick with small windows, a round end, two storeys of white glazed loggias, and
 *    shopfronts between brick piers under a thin dark canopy.
 * Garden fronts take the inferred window grid (no panorama).
 */
type Part = 'zuid' | 'noord';
type Shell = Src & {anchorRD: number[]; bagId: string; extraBagIds: string[]; nativeRings: number[][][]};

/** The street wall in RD (EPSG:28992): the south end at the Postjesweg, the kink at the Davisstraat, the north end. */
const RD_S: P2 = [118607.339, 486416.19], RD_K: P2 = [118605.593, 486566.111], RD_N: P2 = [118565.98, 486710.249];

const BRICK: Col = 'brick', DARK: Col = 'red', CREAM: Col = 'stone', GREY: Col = 'concrete', WHITE: Col = 'sandstone';
const FRAME: Col = 'frame', BACK: Col = 'dark';

/** The window bands (m over the pavement), ground floor first. */
const BANDS: [number, number][] = [[0.98, 2.6], [3.85, 5.73], [6.98, 8.85], [9.98, 11.85]];
const PARAPET = 12.85;
/** Strip numbers (1 = Hoofdweg 143 at the Postjesweg ... 50 = Hoofdweg 241), as in the elevation. A boundary number k is
 * the wall between houses k and k+1. */
const STAIRS = [8, 14, 20, 29, 35, 41];
const DOORS4 = [4, 6, 10, 12, 16, 18, 22, 24, 27, 31, 33, 37, 39, 43, 45];
/** Hoofdweg 193 ends in a pair of doors under a short canopy, 1.0 m short of the next house. */
const DOORS2: [number, number][] = [[26, -1.0]];
const GREY_FROM = 36, CORNER_S = 3, CORNER_N = [47, 49];
/** The Postjesweg corner's own bands, first to third floor (its fourth, 12.97-14.85, runs 4.25-16.75 m only). */
const CORNER_BANDS: [number, number][] = [[3.9, 5.7], [6.85, 8.85], [9.97, 11.85]];

const WIN: OpenOpts = {depth: 0.16, frame: FRAME, edge: 0.06, cols: 2};
/** A band window: two lights under a transom (the "hoge bovenlichten"). */
const bandWin = (s: number, w: number, y: [number, number]): Win => ({s, w, y: [y[0] + 0.08, y[1] - 0.08], o: {...WIN, bars: [(y[1] - y[0] - 0.16) * 0.66]}});

/** The stair strip's proud brick edge (lane gap-hoofdweg-20261208, from the 2024-12-06 Track57 panorama at Hoofdweg 181-183):
 * it starts at the first-floor sills on a console that curls out of the wall (a quarter-ellipse, 0.45 m tall), and runs to the
 * strip's top with its outer corners rounded. Below the console the wall is flush, round the canopy. */
export const STAIR_EDGE = {w: 0.4, d: 0.22, curl: 0.45, foot: 4.5, r: 0.1};
function stairEdge(b: BuildingTools, f: Frame, s: number, top: number) {
  const {w, d, curl, foot, r} = STAIR_EDGE, n = 4;
  // the console: profile in (out, up), extruded along the front; (X, Y, Z) -> (-Z, Y, X) keeps the winding (det +1)
  const prof = new T.Shape([new T.Vector2(0, 0), ...Array.from({length: n + 1}, (_, k) => { const t = (k / n) * Math.PI / 2; return new T.Vector2(d * Math.sin(t), curl * (1 - Math.cos(t))); }), new T.Vector2(0, curl)]);
  const con = new T.ExtrudeGeometry(prof, {depth: w, bevelEnabled: false, curveSegments: 1}).applyMatrix4(new T.Matrix4().set(0, 0, -1, w / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  put(b, f, con, s, foot - curl, 0, 'brick');
  // the edge itself: its plan (along, out) with the two outer corners rounded, extruded up; (X, Y, Z) -> (X, Z, -Y)
  const plan = new T.Shape();
  plan.moveTo(-w / 2, 0); plan.lineTo(w / 2, 0); plan.lineTo(w / 2, -(d - r));
  plan.absarc(w / 2 - r, -(d - r), r, 0, -Math.PI / 2, true); plan.lineTo(-w / 2 + r, -d);
  plan.absarc(-w / 2 + r, -(d - r), r, -Math.PI / 2, -Math.PI, true); plan.lineTo(-w / 2, 0);
  const edge = new T.ExtrudeGeometry(plan, {depth: top - foot, bevelEnabled: false, curveSegments: 3}).applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1));
  put(b, f, edge, s, foot, 0, 'brick');
}

export function frontOf(a: P2, b: P2, src: Shell): {a: P2; b: P2; n: P2; L: number} {
  const toN = (p: P2): P2 => [p[0] - src.anchorRD[0], -(p[1] - src.anchorRD[1])];
  const A = toN(a), B = toN(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  // the street is east: the outward normal is the tangent turned right (x east, z south)
  return {a: A, b: B, n: [-u[1], u[0]].map(v => (Math.abs(v) < 1e-12 ? 0 : v)) as P2, L};
}

/** Each house's span [s0, s1] along the front: its ring vertices within 1 m of the front line. */
export function spans(src: Shell, F: {a: P2; b: P2; n: P2; L: number}): ([number, number] | null)[] {
  const u: P2 = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L];
  return src.nativeRings.map(r => {
    const on = r.filter(p => Math.abs((p[0] - F.a[0]) * F.n[0] + (p[1] - F.a[1]) * F.n[1]) < 1.0).map(p => (p[0] - F.a[0]) * u[0] + (p[1] - F.a[1]) * u[1]);
    const s0 = Math.min(...on), s1 = Math.max(...on);
    return on.length >= 2 && s1 - s0 > 1 && s0 > -1 && s1 < F.L + 1 ? [s0, s1] : null;
  });
}

type Zone = {s0: number; s1: number; kind: 'stair' | 'doors' | 'plain'; B: number};

export function streetFront(part: Part, src: Shell): Front & {span: Map<number, [number, number]>} {
  const F = part === 'zuid' ? frontOf(RD_S, RD_K, src) : frontOf(RD_K, RD_N, src);
  const sp = spans(src, F), num = (k: number) => k + 1;
  const span = new Map<number, [number, number]>();
  sp.forEach((s, k) => { if (s) span.set(num(k), s); });
  const end = (k: number) => span.get(k)?.[1];
  const zones: Zone[] = [];
  for (const k of STAIRS) { const B = end(k); if (B !== undefined && span.has(k + 1)) zones.push({s0: B - 2.25, s1: B + 2.25, kind: 'stair', B}); }
  for (const k of DOORS4) { const B = end(k); if (B !== undefined && span.has(k + 1)) zones.push({s0: B - 2.0, s1: B + 2.0, kind: 'doors', B}); }
  for (const [k, off] of DOORS2) { const B = end(k); if (B !== undefined) zones.push({s0: B + off - 1.1, s1: B + off + 1.1, kind: 'doors', B: B + off}); }
  const inZone = (s: number, kinds: Zone['kind'][]) => zones.find(z => kinds.includes(z.kind) && s > z.s0 - 0.5 && s < z.s1 + 0.5);
  const wins: Win[] = [];
  const panel = (k: number) => (k >= GREY_FROM && k < 50 ? GREY : CREAM);
  const segs: Seg[] = [{s: [-2, -1], bands: [[99, BRICK]], wins: []}];
  const rowBands = (P: Col, ground = true): [number, Col][] => [...(ground ? [[BANDS[0][0], BRICK], [BANDS[0][1], P]] as [number, Col][] : []), [BANDS[1][0], BRICK], [BANDS[1][1], P],
    [BANDS[2][0], BRICK], [BANDS[2][1], P], [BANDS[3][0], BRICK], [BANDS[3][1], P], [99, BRICK]];

  for (const [k, [s0, s1]] of [...span.entries()].sort((p, q) => p[0] - q[0])) {
    if (part === 'zuid' && k <= CORNER_S) continue;
    const w = s1 - s0, n = Math.max(1, Math.round(w / 2));
    const corner = k >= CORNER_N[0] && k <= CORNER_N[1];
    for (let j = 0; j < n; j++) {
      const s = s0 + w * (j + 0.5) / n;
      if (inZone(s, ['stair'])) continue;
      // behind Hoofdweg 239's glazed loggias (second and third floors) the windows are the loggias' own glazing
      const loggia = k === CORNER_N[1] && s - s0 > 1.6;
      BANDS.forEach((y, r) => {
        if (r === 0 && (corner || inZone(s, ['doors']))) return;
        if (loggia && (r === 2 || r === 3)) return;
        wins.push(bandWin(s, k >= GREY_FROM && k < 50 ? 1.3 : 1.25, y));
      });
      if (corner) wins.push({s, w: 1.6, y: [0.3, 2.5], o: {depth: 0.3, frame: BACK, edge: 0.08, cols: 2}});
    }
  }
  // the staircase strips: paired stair windows in plain brick, the portiek below
  for (const z of zones.filter(z => z.kind === 'stair')) {
    // (each opening on its own house's wall: the party wall at B runs through the pier between them)
    for (const y of BANDS.slice(1)) for (const d of [-0.68, 0.68]) wins.push({s: z.B + d, w: 1.05, y: [y[0] + 0.1, y[1] - 0.1], o: {...WIN, rows: 2}});
    for (const d of [-0.68, 0.68]) wins.push({s: z.B + d, w: 1.0, y: [0.05, 2.6], o: {depth: 1.2, frame: FRAME, edge: 0.08, back: BACK, bars: [2.0]}});
  }
  // coupled front doors
  for (const z of zones.filter(z => z.kind === 'doors')) {
    const four = z.s1 - z.s0 > 3;
    for (const d of four ? [-1.5, -0.55, 0.55, 1.5] : [-0.55, 0.55]) wins.push({s: z.B + d, w: 0.82, y: [0.05, 2.3], o: {depth: 0.25, frame: WHITE, edge: 0.07, back: BACK}});
  }

  // segments: the corner blocks, then every zone and the plain stretches between them
  const cuts: {s0: number; s1: number; bands: [number, Col][]}[] = [];
  let s = part === 'zuid' ? (span.get(CORNER_S)?.[1] ?? 0) : 0;
  if (part === 'zuid') {
    // the Postjesweg corner: blank dark corner strip, then the bands over the shops; the fifth band stops short of the
    // six-storey block's north end, the top storey is dark brick
    cuts.push({s0: 0, s1: 4.25, bands: [[3.2, BRICK], [99, DARK]]});
    const cornerBands: [number, Col][] = [[3.2, BRICK], [3.9, BRICK], [5.7, CREAM], [6.85, BRICK], [8.85, CREAM], [9.97, BRICK], [11.85, CREAM], [12.97, BRICK]];
    cuts.push({s0: 4.25, s1: 16.75, bands: [...cornerBands, [14.85, CREAM], [99, DARK]]});
    cuts.push({s0: 16.75, s1: s, bands: [...cornerBands, [99, DARK]]});
  }
  const sorted = [...zones].sort((p, q) => p.s0 - q.s0);
  const plainTo = (t: number) => {
    if (t - s < 0.05) return;
    // split where the panel colour changes (house GREY_FROM)
    const g = span.get(GREY_FROM)?.[0];
    if (g !== undefined && g > s && g < t) { cuts.push({s0: s, s1: g, bands: rowBands(CREAM)}); cuts.push({s0: g, s1: t, bands: rowBands(GREY)}); }
    else { const k = [...span.entries()].find(([, [a, b]]) => (s + t) / 2 >= a && (s + t) / 2 < b)?.[0] ?? 1; cuts.push({s0: s, s1: t, bands: rowBands(panel(k))}); }
  };
  for (const z of sorted) {
    plainTo(z.s0);
    const k = [...span.entries()].find(([, [a, b]]) => z.B >= a - 0.01 && z.B < b + 0.01)?.[0] ?? 1;
    cuts.push({s0: Math.max(s, z.s0), s1: z.s1, bands: z.kind === 'stair' ? [[99, BRICK]] : rowBands(panel(k), false)});
    s = z.s1;
  }
  const cn0 = span.get(CORNER_N[0])?.[0];
  if (part === 'noord' && cn0 !== undefined) {
    plainTo(cn0);
    // the Willem Schoutenstraat corner: windows punched into plain brick, shopfronts between brick piers
    const c1 = span.get(CORNER_N[1])![1];
    // (on to the street front's end: the corner's last bay, Hoofdweg 241, is brick with punched windows too)
    cuts.push({s0: cn0, s1: F.L, bands: [[99, BRICK]]});
    s = F.L;
  }
  plainTo(F.L);
  for (const c of cuts) segs.push({s: [c.s0, c.s1], bands: c.bands, wins: wins.filter(w => w.s >= c.s0 && w.s < c.s1)});

  return {
    tag: part === 'zuid' ? 'hoofdweg-89' : 'hoofdweg-75', a: F.a, b: F.b, n: F.n, segs, span,
    extra: (b: BuildingTools, R: FR) => {
      const f = R.f;
      for (const z of zones) {
        if (z.kind === 'stair') {
          // proud brick edges, the strip's top over the parapet, the portiek canopy
          for (const e of [z.s0 + 0.2, z.s1 - 0.2]) stairEdge(b, f, e, PARAPET + 0.45);
          boxBand(b, R, z.s0, z.s1, PARAPET - 0.3, PARAPET + 0.45, 0.12, BRICK);
          slab(b, f, z.B, 2.68, 3.3, 0.22, 0.65, WHITE);
          // the canopy's ends turn up (the "opkrullende" luifel)
          for (const sg of [-1, 1]) slab(b, f, z.B + sg * 1.58, 2.9, 0.14, 0.24, 0.65, WHITE);
        } else {
          // the luifel between brick piers
          // the canopy runs 0.75 m past the door strip each side, onto the brick piers that carry it
          const four = z.s1 - z.s0 > 3, w = z.s1 - z.s0 + (four ? 1.5 : 0.4);
          slab(b, f, z.B, 2.38, w, 0.24, 0.75, WHITE);
          if (four) for (const e of [z.s0 - 0.55, z.s1 + 0.55]) slab(b, f, e, 0, 0.3, 2.38, 0.3, BRICK);
        }
      }
      if (part === 'zuid') {
        // Postjesweg corner: shop fascia, top-storey windows framed white, the set-back loggia's canopy
        longBand(b, R, 4.25, span.get(CORNER_S)![1], 2.85, 3.25, 0.15, DARK);
        for (const [t, w] of [[5.45, 1.8], [7.5, 1.8], [15.3, 2.3]] as [number, number][]) boxBand(b, R, t - w / 2 - 0.08, t + w / 2 + 0.08, 17.35, 17.5, 0.25, WHITE);
      } else if (cn0 !== undefined) {
        const c49 = span.get(CORNER_N[1])!;
        // the two storeys of white glazed loggias over house 49 and the round end of the fifth storey
        for (const y of [6.55, 9.55]) {
          slab(b, f, c49[0] + 4.3, y - 0.2, 5.0, 0.2, 0.95, WHITE);
          boxBand(b, R, c49[0] + 1.8, c49[0] + 6.8, y, y + 0.55, 0.9, WHITE);
          boxBand(b, R, c49[0] + 1.8, c49[0] + 6.8, y + 1.45, y + 1.75, 0.9, WHITE);
        }
        // (a drum, 1.25 m across in the strip, standing 0.45 m out of the wall)
        put(b, f, new T.CylinderGeometry(0.6, 0.6, 2.75, 14).translate(0, 1.375, -0.15), c49[1] + 0.3, PARAPET, 0, BRICK);
        // the shops' thin canopy
        longBand(b, R, cn0, c49[1], 2.62, 2.74, 0.6, BACK);
      }
    },
  };
}

/** The corner blocks' windows above the row and their shops. */
function cornerWindows(part: Part, F: Front & {span: Map<number, [number, number]>}) {
  const extra: Win[] = [];
  if (part === 'zuid') {
    for (let k = 0; k < 6; k++) extra.push(bandWin(5.55 + 2 * k, 1.25, [12.97, 14.85]));
    for (let k = 0; k < 7; k++) for (const y of CORNER_BANDS) extra.push(bandWin(5.55 + 2 * k, 1.25, y));
    extra.push({s: 5.45, w: 1.8, y: [16.2, 17.35], o: {...WIN, cols: 3}}, {s: 7.5, w: 1.8, y: [16.2, 17.35], o: {...WIN, cols: 3}}, {s: 15.3, w: 2.3, y: [16.2, 17.35], o: {...WIN, cols: 3}});
    // shop glass; the corner bay (0-4.25 m) keeps its 3DBAG ground-floor piece plain: the upper wall over it is set back
    // 0.37 m and the openings gate reads that as the host
    for (const [s0, s1] of [[5.0, 10.6], [11.4, 17.8]]) extra.push({s: (s0 + s1) / 2, w: s1 - s0, y: [0.3, 2.75], o: {depth: 0.3, frame: BACK, edge: 0.08, cols: Math.round((s1 - s0) / 1.4)}});
  } else {
    const c48 = F.span.get(48);
    if (c48) for (const d of [0.95, 2.95, 4.9, 6.9]) extra.push({s: c48[0] + d, w: 1.25, y: [13.35, 14.35], o: {...WIN}});
  }
  for (const w of extra) F.segs.find(g => w.s >= g.s[0] && w.s < g.s[1])?.wins.push(w);
}

export function buildHoofdwegKramer(b: BuildingTools) {
  const src = source as unknown as Shell;
  const fronts = (['zuid', 'noord'] as Part[]).map(part => { const F = streetFront(part, src); cornerWindows(part, F); return F; });
  buildHandBlock(b, {
    src, fronts, wall: BRICK, roof: 'slate', ledge: BRICK, setbackAbove: 13.5, setbackColour: DARK,
    storey: 3.1, firstSill: 3.95, gridWin: 1.2, gridDefaults: {depth: 0.15, edge: 0, frame: FRAME},
    // the deep garden wall of the Willem Schoutenstraat corner (Hoofdweg 239-241) stands behind the shallower back of 237:
    // the openings gate finds no clear host for a grid there, so it stays plain brick
    plain: w => w.cx < -34 && w.n[0] < -0.9,
  });
}
