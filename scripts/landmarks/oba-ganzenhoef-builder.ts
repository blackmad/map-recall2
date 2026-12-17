import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-ganzenhoef-footprints.json';
import {Acc, inside} from './tier-kit';
import {bar, buildBlocks, cutWall, faceOf, type Block, type Face, type Op} from './block-massing-kit';
import {raisedLettering} from './ornament-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Ganzenhoef / Ganzenhoef Educatief Centrum, Bijlmerdreef 1289 (BAG 0363100012131914, 2003). Rebuilt 2026-12-17
 * (lane lowpoly-libs-b) from the Gemeente Amsterdam panoramas in scripts/landmarks/oba-ganzenhoef-inventory.json.
 *
 * What the photos show (w01-331 .. w07-152):
 *  - a 12 m slab clad in small pale beige tiles, curved on its south-east side, on a glazed ground floor between pale
 *    concrete piers (one bay ~5.4 m; on the curve one BAG edge is one bay);
 *  - three tile storeys whose windows are thin horizontal strips that start and stop at random thirds of a bay, single
 *    or stacked two high, each under a slim aluminium light shelf; silver aluminium pilasters at every bay line;
 *  - on the south-west front a double-height undercroft on square columns (48 m, from the NW corner to the first BAG
 *    vertex), glazed at the back, with ROC|A / Oba Hotspot / Levvel5 / Orion College lettering over it, and grey
 *    louvres on the strips above;
 *  - a pale blue-grey metal attic along the NW street (12 -> 15.1 m, 3DBAG part) with punched square windows;
 *  - on the SW wing a metal box (14.5 -> 17.9 m) that hovers over a recessed glazed storey with a railing, square
 *    windows along its long side, a loggia cut into its south end (w05-133);
 *  - sloped glazed atrium roofs between the attic and the box (3DBAG parts 12.2 -> 15.3 m);
 *  - Basic-Fit's full-height glazing on the curve (w06-147): a retail bay, handled by the live-retail plan.
 *
 * Frame: native east/south metres from the catalogue anchor, y above 3DBAG ground (-2.85 m NAP).
 */
type V = PlanPoint;
const GF = 3.3, TOP = 12.0, UNDER = 6.3; // first floor 3.3 m, second 6.3 m (the undercroft slab 6.05 -> 6.3 m)
const FLOORS = [GF, UNDER, UNDER + 2.85];
const BOX_BASE = 14.5, BOX_TOP = 17.9, ATTIC_TOP = 15.1;
const BAY = 5.4, NOTCH = 5.0, SLAB = 6.05;

const dedupe = (raw: number[][]): V[] => {
  const r: V[] = [];
  for (const p of raw) { const q = r[r.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.15) r.push([p[0], p[1]]); }
  if (r.length > 2 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < 0.15) r.pop();
  return r;
};
const near = (p: V, q: V, tol = 0.6) => Math.hypot(p[0] - q[0], p[1] - q[1]) < tol;
const add2 = (p: V, d: V, s: number): V => [p[0] + d[0] * s, p[1] + d[1] * s];
const unit = (a: V, b: V): V => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** Compass bearing of a face's outward normal (x east, z south). */
const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const mid = (f: Face): V => [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2];
/** Integer hash in [0, 1). */
const hash = (...k: number[]) => {
  let h = 2166136261;
  for (const v of k) { h ^= Math.round(v * 97) & 0xffff; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return ((h >>> 0) % 10007) / 10007;
};

export function buildObaGanzenhoef(_w: number, _d: number, b: BuildingTools) {
  const ring = dedupe(source.nativeRing);
  const P: V = [-66.5, -12.7], Vx: V = [-43.1, 29.6];
  const iP = ring.findIndex(p => near(p, P)), iV = ring.findIndex(p => near(p, Vx));
  const pP = ring[iP], pV = ring[iV];
  // The undercroft notch: 5.6 m deep behind the SW front, from the NW corner to the first SW vertex (w02-241).
  const into = unit(pP, ring[(iP - 1 + ring.length) % ring.length]); // along the NW front, away from the corner
  const A = add2(pP, into, NOTCH), B = add2(pV, into, NOTCH);
  const lowerRing = [...ring.slice(0, iP), A, B, ...ring.slice(iP + 1)];

  const attic = dedupe([[-23.5, -20.4], [-6.9, -29.5], [15.8, -42.0], [24.9, -47.1], [25.6, -45.8], [30.8, -47.9], [23.0, -62.1], [-52.7, -20.3], [-50.1, -15.7], [-45.8, -8.2]]);
  const boxRing: V[] = [[-66.3, -12.6], [-35.2, 43.7], [-22.9, 29.7], [-29.8, 28.6], [-34.6, 18.7], [-46.1, -5.0], [-52.6, -20.2]];
  const sw = unit(boxRing[0], boxRing[1]), swIn: V = [-sw[1], sw[0]];
  const inward = (swIn[0] * (into[0]) + swIn[1] * into[1]) > 0 ? swIn : [-swIn[0], -swIn[1]] as V;
  const recessRing: V[] = [add2(boxRing[0], inward, 2.5), add2(boxRing[1], inward, 3.2), [-24.6, 29.2], boxRing[3], boxRing[4], boxRing[5], boxRing[6]];

  const blocks: Block[] = [
    {id: 'gf', ring: lowerRing, base: 0, top: GF, roof: false},
    {id: 'st1', ring: lowerRing, base: GF, top: UNDER, roof: false},
    {id: 'upper', ring, base: UNDER, top: TOP},
    {id: 'attic', ring: attic, base: TOP, top: ATTIC_TOP},
    {id: 'recess', ring: recessRing, base: TOP, top: BOX_BASE, roof: false},
    {id: 'box', ring: boxRing, base: BOX_BASE, top: BOX_TOP},
  ];

  const isNotch = (f: Face) => [A, B].some(p => near(f.a, p, 0.2) || near(f.b, p, 0.2)) && !near(f.a, ring[(iP - 1 + ring.length) % ring.length], 0.2) && !near(f.b, ring[(iP - 1 + ring.length) % ring.length], 0.2);
  const onSWFront = (f: Face) => Math.abs(bearing(f) - 241) < 8 && near(f.b, pP, 0.3) || Math.abs(bearing(f) - 241) < 8 && near(f.a, pP, 0.3);
  const basicFit = (f: Face) => { const m = mid(f); return m[0] > 6 && m[0] < 28 && m[1] > -12 && m[1] < 6; };

  /** Strip windows: per bay three pane cells; per storey a low and a high strip, each a run of cells or nothing. */
  const strips = (f: Face, floors: number[], seed: number): Op[] => {
    const n = Math.max(1, Math.round(f.L / BAY)), bay = f.L / n, inner = bay - 0.6, cell = inner / 3, out: Op[] = [];
    floors.forEach((fl, s) => {
      const levels: [number, number][] = s === 2 ? [[fl + 1.45, fl + 2.05], [fl + 0.75, fl + 1.35]] : [[fl + 0.75, fl + 1.35], [fl + 1.45, fl + 2.05]];
      levels.forEach(([y0, y1], lv) => {
        for (let i = 0; i < n; i++) {
          const r = hash(seed, Math.round(mid(f)[0] * 3), Math.round(mid(f)[1] * 3), i, s, lv);
          // top storey mostly one strip; lower storeys one or two
          const pNone = lv === 1 ? (s === 2 ? 0.7 : 0.35) : 0.1;
          if (r < pNone) continue;
          const q = (r - pNone) / (1 - pNone);
          const [c0, c1] = q < 0.68 ? [0, 3] : q < 0.82 ? [0, 2] : q < 0.95 ? [1, 3] : [1, 2];
          const t0 = i * bay + 0.3 + c0 * cell, t1 = i * bay + 0.3 + c1 * cell;
          out.push({t0, t1, y0, y1, depth: 0.22, back: 'glass', rev: 'frame'});
        }
      });
    });
    return out;
  };
  /** Ground floor: glazing recessed between concrete piers at the bay lines. */
  const groundFloor = (f: Face, pier: number): Op[] => {
    const n = Math.max(1, Math.round(f.L / BAY)), bay = f.L / n, out: Op[] = [];
    for (let i = 0; i < n; i++) out.push({t0: i * bay + pier / 2, t1: (i + 1) * bay - pier / 2, y0: 0.05, y1: GF - 0.25, depth: 0.45, back: 'glass', rev: 'concrete'});
    return out;
  };

  const acc = new Acc(b);
  /** Panes of about `pane` m across [t0, t1], split by 0.1 m solid mullions (the block's wall colour). */
  const panes = (t0: number, t1: number, y0: number, y1: number, pane: number, depth: number, back: Op['back'] = 'glass'): Op[] => {
    const m = Math.max(1, Math.round((t1 - t0) / pane)), w = (t1 - t0 - (m - 1) * 0.1) / m;
    return Array.from({length: m}, (_, j) => ({t0: t0 + j * (w + 0.1), t1: t0 + j * (w + 0.1) + w, y0, y1, depth, back, rev: 'frame' as const}));
  };
  buildBlocks(b, acc, blocks, (bl, f) => {
    if (bl.id === 'gf' || bl.id === 'st1' || bl.id === 'upper') {
      if (bl.id !== 'upper' && isNotch(f)) {
        // glazed back wall of the undercroft (w02-241): two-storey curtain wall, its transom at the first floor; the
        // entrance doors stand in the middle of the long back wall (dark-framed glass doors)
        const o = bl.id === 'gf' ? panes(0.3, f.L - 0.3, 0.05, GF - 0.15, 1.8, 0.25) : panes(0.3, f.L - 0.3, GF + 0.15, UNDER - 0.45, 1.8, 0.25);
        return {wall: 'concrete', ops: o, extra: (a, ff, kept) => {
          if (bl.id === 'gf' && ff.L > 20) for (const k of kept) if (Math.abs((k.t0 + k.t1) / 2 - ff.L * 0.55) < 1.9) bar(a, 'dark', ff, k.t0, k.t1, 2.2, 2.3, -k.depth, -k.depth + 0.06);
        }};
      }
      const pier = basicFit(f) ? 0.2 : 0.7;
      const n = Math.max(1, Math.round(f.L / BAY)), bay = f.L / n;
      const o: Op[] = [];
      if (bl.id === 'gf') {
        // ground floor: glazing recessed between pale concrete piers, mullions every ~1.8 m, a solid head band
        for (let i = 0; i < n; i++) o.push(...panes(i * bay + pier / 2, (i + 1) * bay - pier / 2, 0.05, GF - 0.35, 1.8, 0.45));
        return {wall: 'concrete', ops: o, extra: (a, ff) => {
          if (!basicFit(ff)) for (let i = 0; i <= n; i++) {
            const t = i * bay, t0 = Math.max(0, t - pier / 2), t1 = Math.min(ff.L, t + pier / 2);
            bar(a, 'concrete', ff, t0, t1, 0, GF - 0.35, 0, 0.18, {top: false, bottom: false});
          }
          bar(a, 'concrete', ff, 0, ff.L, GF - 0.35, GF, 0, 0.2);
        }};
      }
      o.push(...strips(f, FLOORS, 7).filter(k => k.y0 >= bl.base && k.y1 <= bl.top));
      const swUpper = bl.id === 'upper' && onSWFront(f);
      return {wall: 'stone', ops: o, extra: (a, ff, kept) => {
        for (const k of kept) {
          // pane mullions, the aluminium light shelf above every strip, louvres on the SW front
          const m = Math.max(1, Math.round((k.t1 - k.t0) / ((bay - 0.6) / 3)));
          for (let j = 1; j < m; j++) { const t = k.t0 + j * (k.t1 - k.t0) / m; bar(a, 'frame', ff, t - 0.03, t + 0.03, k.y0, k.y1, -k.depth, -k.depth + 0.06); }
          bar(a, 'frame', ff, k.t0 - 0.08, k.t1 + 0.08, k.y1 + 0.01, k.y1 + 0.06, 0, 0.32);
          if (swUpper) for (const y of [0.2, 0.4]) bar(a, 'concrete', ff, k.t0, k.t1, k.y0 + y - 0.04, k.y0 + y + 0.04, -0.05, 0.12);
        }
        // silver pilasters at the bay lines over the tile, from the ground-floor head to the coping
        for (let i = 1; i < n; i++) bar(a, 'frame', ff, i * bay - 0.11, i * bay + 0.11, bl.base, bl.top, 0, 0.14, {top: bl.id === 'upper', bottom: bl.id === 'st1'});
        bar(a, 'frame', ff, 0, 0.12, bl.base, bl.top, 0, 0.14, {top: bl.id === 'upper', bottom: bl.id === 'st1'});
        bar(a, 'frame', ff, ff.L - 0.12, ff.L, bl.base, bl.top, 0, 0.14, {top: bl.id === 'upper', bottom: bl.id === 'st1'});
        if (bl.id === 'upper') bar(a, 'frame', ff, 0, ff.L, TOP - 0.25, TOP, 0, 0.12, {top: true, bottom: true}); // coping
      }};
    }
    if (bl.id === 'attic') {
      // punched square windows at ~2.7 m pitch (w01-331), a loggia on the north end of the NE front (w03-61)
      const brg = bearing(f), o: Op[] = [];
      const n = Math.max(1, Math.round((f.L - 1) / 2.7)), p = (f.L - 1) / n;
      for (let i = 0; i < n; i++) { const t0 = 0.5 + i * p + (p - 1.1) / 2; o.push({t0, t1: t0 + 1.1, y0: 12.75, y1: 14.25, depth: 0.25, back: 'glass', rev: 'blue'}); }
      if (Math.abs(brg - 61) < 15 && f.L > 8 && f.L < 18) { o.length = 0; o.push({t0: 1.5, t1: f.L - 2.5, y0: 12.9, y1: 14.5, depth: 1.6, back: 'dark', rev: 'blue'}); }
      return {wall: 'blue', ops: o, extra: (a, ff, kept) => { for (const k of kept) bar(a, 'frame', ff, k.t0 - 0.05, k.t1 + 0.05, k.y0 - 0.06, k.y0, 0, 0.1); bar(a, 'frame', ff, 0, ff.L, ATTIC_TOP - 0.15, ATTIC_TOP, 0, 0.12); }};
    }
    if (bl.id === 'recess') {
      // fully glazed storey behind the box's overhang (w02-241, w05-133)
      const n = Math.max(1, Math.round(f.L / 2.7)), p = f.L / n, o: Op[] = [];
      for (let i = 0; i < n; i++) o.push({t0: i * p + 0.08, t1: (i + 1) * p - 0.08, y0: TOP + 0.1, y1: BOX_BASE - 0.15, depth: 0.12, back: 'glass', rev: 'frame'});
      return {wall: 'frame', ops: o};
    }
    // the box: square windows on its long sides, the loggia and window pairs on the south end (w05-133)
    const brg = bearing(f), o: Op[] = [];
    if (Math.abs(brg - 241) < 10 || Math.abs(brg - 331) < 10 || Math.abs(brg - 61) < 15) {
      const n = Math.max(1, Math.round((f.L - 1) / 2.8)), p = (f.L - 1) / n;
      for (let i = 0; i < n; i++) { const t0 = 0.5 + i * p + (p - 1.0) / 2; o.push({t0, t1: t0 + 1.0, y0: 15.5, y1: 16.8, depth: 0.3, back: 'glass', rev: 'blue'}); }
    } else if (f.L > 10) {
      o.push({t0: f.L * 0.25, t1: f.L * 0.25 + 5.6, y0: 15.9, y1: 17.4, depth: 1.8, back: 'dark', rev: 'blue'});
      for (const y of [[14.9, 15.8], [16.3, 17.2]] as [number, number][]) o.push({t0: f.L * 0.25 + 6.6, t1: f.L * 0.25 + 8.6, y0: y[0], y1: y[1], depth: 0.25, back: 'glass', rev: 'blue'});
    } else if (f.L > 3) {
      const t0 = f.L / 2 - 1; o.push({t0, t1: t0 + 2, y0: 15.6, y1: 16.6, depth: 0.25, back: 'glass', rev: 'blue'});
    }
    return {wall: 'blue', ops: o, extra: (a, ff) => bar(a, 'frame', ff, 0, ff.L, BOX_TOP - 0.15, BOX_TOP, 0, 0.12)};
  }, 'slate', 'stone');

  // ---- undercroft: the slab over it (lipped 0.4 m past the fronts, soffit 6.05 m), square columns on the SW line
  const swLen = Math.hypot(pV[0] - pP[0], pV[1] - pP[1]), swU = unit(pP, pV);
  {
    // `into` is the SW front's inward normal, -swU the NW front's outward normal
    const lip = 0.4, slab: V[] = [add2(add2(pP, into, -lip), swU, -lip), add2(add2(A, swU, -lip), into, -0.02), add2(B, into, -0.02), add2(pV, into, -lip)];
    const shape = new T.Shape(slab.map(p => new T.Vector2(p[0], -p[1])));
    const g = new T.ExtrudeGeometry(shape, {depth: UNDER - SLAB, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, SLAB, 0);
    b.add(g.toNonIndexed(), 'concrete');
  }
  for (let k = 0; k <= 9; k++) {
    const c = add2(add2(pP, swU, 0.6 + k * (swLen - 1.2) / 9), into, 0.6);
    b.box(c[0], 0, c[1], 0.6, SLAB, 0.6, 'concrete', Math.atan2(swU[0], swU[1]));
  }
  { const c = add2(add2(pP, swU, 0.6), into, NOTCH - 2.2); b.box(c[0], 0, c[1], 0.6, SLAB, 0.6, 'concrete', Math.atan2(swU[0], swU[1])); }
  // ---- box soffit over the recessed storey, its slender columns and the terrace railing
  {
    const s = new T.Shape(boxRing.map(([x, z]) => new T.Vector2(x, z)));
    const g = new T.ShapeGeometry(s); g.rotateX(Math.PI / 2); g.translate(0, BOX_BASE, 0);
    // rotateX(+90deg) maps shape y to +z and its normal to -y (facing down)
    const pos = g.getAttribute('position');
    const tri = g.index ? Array.from(g.index.array) : [...Array(pos.count).keys()];
    const out: number[] = [];
    for (let i = 0; i < tri.length; i += 3) for (const j of [tri[i], tri[i + 1], tri[i + 2]]) out.push(pos.getX(j), pos.getY(j), pos.getZ(j));
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(out, 3)); gg.computeVertexNormals();
    const ny = gg.getAttribute('normal').getY(0);
    if (ny > 0) { const p = gg.getAttribute('position'); for (let i = 0; i < p.count; i += 3) { const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, t[0], t[1], t[2]); } gg.computeVertexNormals(); }
    b.add(gg, 'blue');
    const L = Math.hypot(boxRing[1][0] - boxRing[0][0], boxRing[1][1] - boxRing[0][1]);
    for (let k = 1; k < 12; k++) { const c = add2(add2(boxRing[0], sw, k * L / 12), inward, 1.0); b.add(new T.CylinderGeometry(0.16, 0.16, BOX_BASE - TOP, 8), 'frame', c[0], (TOP + BOX_BASE) / 2, c[1]); }
    const r0 = add2(add2(boxRing[0], sw, 1), inward, 0.35), r1 = add2(add2(boxRing[0], sw, L - 1), inward, 0.35), rm: V = [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2];
    b.box(rm[0], TOP + 1.0, rm[1], 0.08, 0.08, L - 2, 'frame', Math.atan2(sw[0], sw[1]));
    b.box(rm[0], TOP + 0.05, rm[1], 0.03, 0.95, L - 2, 'canopyGlass', Math.atan2(sw[0], sw[1]));
  }

  // ---- lettering: SW over the undercroft (w02-241), NW over the ground floor (w01-331)
  const letter = (text: string, a: V, dir: V, n: V, t: number, y: number, h: number, maxW: number) => {
    const Lg = raisedLettering({text, heightM: h, maxWidthM: maxW, depthM: 0.05});
    const p = add2(add2(a, dir, t), n, 0.02);
    b.add(Lg.geometry, 'white', p[0], y, p[1], Math.atan2(n[0], n[1]));
  };
  const swOut: V = [-inward[0], -inward[1]];
  [['ROC|A', 7.3], ['Oba Hotspot', 12.8], ['Levvel5', 18.3], ['Orion College', 23.9]].forEach(([t, s]) => letter(t as string, pP, swU, swOut, s as number, UNDER + 0.55, 0.42, 4.6));
  {
    // NW front: t from its viewer's left end (the north-east corner) toward P
    const ne: V = [23.1, -62.1], d = unit(ne, pP), nOut: V = [Math.sin(331 * Math.PI / 180), -Math.cos(331 * Math.PI / 180)];
    letter('Smeltkroes 2.0', ne, d, nOut, 23.5, GF + 0.32, 0.38, 4.2);
    letter('CEC MEETS', ne, d, nOut, 83.6, GF + 0.32, 0.38, 3.6);
  }

  // ---- atrium: a glazed gable hall between the attic and the box (3DBAG LoD2.2: ridge ~15.1 m running SW-NE through
  // (-27, 1) and (-13, -8), eaves ~12.3 m). Two planar halves split on the ridge, glazed upstands down to the 12 m roof.
  {
    const R: V[] = [[-45.3, -7.6], [-23.5, -19.8], [-6.8, -27.0], [0.2, -10.9], [-4.8, -7.0], [-10.7, -2.7], [-30.2, 14.9], [-33.4, 17.3], [-45.0, -5.4]];
    const r0: V = [-27.0, 1.0], r1: V = [-13.0, -8.3], ru = unit(r0, r1), rn: V = [-ru[1], ru[0]];
    const dist = (p: V) => (p[0] - r0[0]) * rn[0] + (p[1] - r0[1]) * rn[1];
    const RIDGE = 15.1, EAVE = 12.35;
    const half = (sgn: number) => {
      const out: V[] = [];
      for (let i = 0; i < R.length; i++) {
        const p = R[i], q = R[(i + 1) % R.length], dp = dist(p) * sgn, dq = dist(q) * sgn;
        if (dp >= 0) out.push(p);
        if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      return out;
    };
    const hs = [half(1), half(-1)];
    const slope = [1, -1].map((sg, i) => (RIDGE - EAVE) / Math.max(...hs[i].map(p => Math.abs(dist(p)))));
    const h = (p: V, i: number) => RIDGE - slope[i] * Math.abs(dist(p));
    const glass: number[] = [], walls: number[] = [];
    hs.forEach((poly, i) => {
      const tris = T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), []);
      for (const [x, y, z] of tris) {
        const a = [poly[x][0], h(poly[x], i), poly[x][1]], c = [poly[y][0], h(poly[y], i), poly[y][1]], d = [poly[z][0], h(poly[z], i), poly[z][1]];
        const ny = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
        if (ny >= 0) glass.push(...a, ...c, ...d); else glass.push(...a, ...d, ...c);
      }
      for (let k = 0; k < poly.length; k++) {
        const p = poly[k], q = poly[(k + 1) % poly.length];
        if (Math.abs(dist(p)) < 1e-6 && Math.abs(dist(q)) < 1e-6) continue; // the ridge cut
        const u = unit(p, q), nn: V = [u[1], -u[0]], m: V = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const outN = inside(add2(m, nn, 0.05), poly) ? [-nn[0], -nn[1]] : nn;
        // a framed glass wall up to the lower eave end (cut panes), the sloping strip above it in glass
        let f = faceOf(p, q);
        if (f.n[0] * outN[0] + f.n[1] * outN[1] < 0) f = faceOf(q, p);
        const hl = Math.min(h(p, i), h(q, i));
        if (hl - TOP > 0.6) cutWall(acc, f, TOP, hl, 'frame', panes(0.1, f.L - 0.1, TOP + 0.1, hl - 0.1, 1.8, 0.08));
        const lo = Math.max(hl, TOP), A3 = [p[0], lo, p[1]], C3 = [q[0], lo, q[1]], At = [p[0], h(p, i), p[1]], Ct = [q[0], h(q, i), q[1]];
        if (Math.abs(h(p, i) - h(q, i)) > 0.05) {
          const tri = (x: number[], y: number[], z: number[]) => { if (Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 1e-3 && Math.hypot(y[0] - z[0], y[1] - z[1], y[2] - z[2]) > 1e-3 && Math.hypot(x[0] - z[0], x[1] - z[1], x[2] - z[2]) > 1e-3) walls.push(...x, ...y, ...z); };
          if (nn[0] * outN[0] + nn[1] * outN[1] > 0) { tri(A3, At, Ct); tri(A3, Ct, C3); } else { tri(A3, C3, Ct); tri(A3, Ct, At); }
        }
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(glass, 3)); g.computeVertexNormals(); b.add(g, 'canopyGlass');
    const gw = new T.BufferGeometry(); gw.setAttribute('position', new T.Float32BufferAttribute(walls, 3)); gw.computeVertexNormals(); b.add(gw, 'glass');
  }
  acc.flush();
}
