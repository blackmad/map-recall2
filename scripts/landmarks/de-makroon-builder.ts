/**
 * De Makroon, Nieuwe Passeerdersstraat / Marnixstraat / Singelgracht (BAG 0363100012242951, 2015-16; de Architekten Cie. with Pi de Bruijn).
 *
 * A U-shaped block of five storeys over shops: brown brick for four storeys, pale yellow brick piers above, a set-back zinc top storey under a
 * thin roof, taller yellow corner pieces, two zinc slices (the entrance with "de MAKROON" and one on the canal) that step out per storey pair,
 * and an open re-entrant corner by the bridge. French windows stand in pairs in full-height slots, with ribbed steel panels, bowed bar railings
 * and pale yellow drop-arm awnings. The pairs draw together upward (centres 4.5, 3.9 and 3.2 m apart).
 *
 * Plan: BAG ring for the two street fronts; the canal front and the re-entrant corner from the 3DBAG LoD2.2 roof edge (the ring's quay arc is the
 * garage deck under the garden, not a wall). Every window, door and band below is measured on wall-plane rectifications of Gemeente Amsterdam
 * panoramas (CC BY 4.0): recording_2025-07-03_10-58-37_00169.._00180 (Nieuwe Passeerdersstraat), recording_2025-07-03_08-35-58_01832.._01840 and
 * _10-31-52_00305.._00310 (Marnixstraat), TMX7316010203-001968_pano_0000_000076.._000083 (canal, from the boat), recording_2025-07-31_08-46-40_01488.
 * INFERRED: the courtyard fronts and the canal wing's north end (no panorama).
 *
 * Native metres from the anchor, x east, z south.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {raisedLettering} from './ornament-kit';

const BRICK: Col = 'brick', YELLOW: Col = 'ochre', ZINC: Col = 'concrete', STEEL: Col = 'greyBrick', RAIL: Col = 'bronze', CLOTH: Col = 'gold', ROOF: Col = 'slate';
/** Levels above the pavement. */
const SHOP = 3.7, W1: P2 = [4.65, 7.5], B1: P2 = [7.7, 8.1], W2: P2 = [8.12, 10.85], W3: P2 = [11.4, 14.15], B2: P2 = [14.45, 14.9], W4: P2 = [14.92, 17.65], F5 = 18.15, W5: P2 = [18.25, 20.3];
const PIER = 19.7, EAVE = 20.6, TOP = 20.9, TOWER = 22.7, SET = 1.3, REVEAL = 0.18;

/** One window column: its centres at storey 1, storeys 2-3 and storeys 4-5, the storeys (1-5) whose awning is down, what stands at street level. */
interface Column {t: [number, number, number]; w: number; awn: number[]; ground: 'shop' | 'none' | Col}
type Range = [number, number];
/** A pair of columns about a door axis. */
const pair = (m: number, awnL: number[], awnR: number[], ground: Column['ground'] = 'shop'): Column[] => [-1, 1].map(s => ({t: [m + s * 2.27, m + s * 1.95, m + s * 1.62], w: 2.12, awn: s < 0 ? awnL : awnR, ground}));

export function buildDeMakroon(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  // ---- pieces --------------------------------------------------------------------------------------------------------------------------------
  /** French window at the back of its slot: two leaves between side lights (wide ones: more leaves), all in white frames. */
  const french = (f: Front, t: number, w: number, y: P2, o: number, frame: Col = 'frame') => f.glaze({t, w, y0: y[0], y1: y[1]}, {frame, lights: Math.max(2, Math.round(w / 0.55)), bar: 0.09, depth: REVEAL}, o);
  /** A bar seen from the front, above and below only. */
  const bar = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { f.quad([t0, y0, o1], [t1, y0, o1], [t1, y1, o1], [t0, y1, o1], c); f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c); };
  /** A box whose back is seen too, or that is long enough to matter as an open shell. */
  const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { f.box(t0, t1, y0, y1, o0, o1, c); if (o0 <= 0) f.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c); };
  /** Bar railing, its bars bowed out at the foot. */
  const railing = (f: Front, t: number, w: number, y: number, o: number, h = 1.0) => {
    bar(f, t - w / 2, t + w / 2, y + h - 0.05, y + h, o + 0.04, o + 0.1, RAIL); bar(f, t - w / 2, t + w / 2, y + 0.02, y + 0.07, o + 0.04, o + 0.12, RAIL);
    const n = Math.round(w / 0.35);
    for (let i = 0; i <= n; i++) {
      const x = t - w / 2 + 0.02 + i * (w - 0.04) / n, p: P2[] = [[y + 0.05, 0.1], [y + h * 0.42, 0.18], [y + h - 0.02, 0.07]];
      for (let k = 0; k < 2; k++) f.quad([x - 0.015, p[k][0], o + p[k][1]], [x + 0.015, p[k][0], o + p[k][1]], [x + 0.015, p[k + 1][0], o + p[k + 1][1]], [x - 0.015, p[k + 1][0], o + p[k + 1][1]], RAIL);
    }
  };
  /** Ribbed steel panel between two windows of a slot. */
  const ribs = (f: Front, t: number, w: number, y: P2, o: number) => {
    bar(f, t - w / 2, t + w / 2, y[0], y[1], o - REVEAL, o + 0.02, STEEL);
    const n = Math.round(w / 0.4); for (let i = 0; i <= n; i++) { const x = t - w / 2 + 0.03 + i * (w - 0.06) / n; f.face(rect(x - 0.02, x + 0.02, y[0] + 0.05, y[1] - 0.03), [], o + 0.05, RAIL); }
    bar(f, t - w / 2, t + w / 2, y[1] - 0.05, y[1], o + 0.02, o + 0.1, STEEL);
  };
  /** Drop-arm awning over the upper part of a window. */
  const awning = (f: Front, t: number, w: number, y: number, o: number) => {
    const a = t - w / 2 + 0.04, c = t + w / 2 - 0.04, y1 = y - 0.05, y0 = y - 1.05, d = o + 0.62;
    f.quad([a, y0, d], [c, y0, d], [c, y1, o + 0.05], [a, y1, o + 0.05], CLOTH); f.quad([c, y0 - 0.01, d], [a, y0 - 0.01, d], [a, y1 - 0.02, o + 0.04], [c, y1 - 0.02, o + 0.04], CLOTH);
    bar(f, a, c, y0 - 0.12, y0, d - 0.02, d + 0.02, CLOTH); bar(f, a, c, y1, y1 + 0.1, o - 0.05, o + 0.1, 'frame');
  };
  const bay = (f: Front, t: number, w: number, y: P2, o: number, awn: boolean) => { french(f, t, w, y, o); railing(f, t, w, y[0], o); if (awn) awning(f, t, w, y[1], o); };
  /** Lintel panel closing a slot over its top window. */
  const head = (f: Front, t: number, w: number, y0: number, y1: number, o: number) => f.face(rect(t - w / 2, t + w / 2, y0, y1), [], o - REVEAL + 0.06, STEEL);
  /** Dark steel string course, a deep shadow line with a lip. */
  const course = (f: Front, r: Range, y: P2, o = 0) => { f.box(r[0], r[1], y[0], y[1], o, o + 0.14, STEEL); f.box(r[0], r[1], y[1] - 0.1, y[1], o + 0.14, o + 0.22, STEEL); };
  /** Shop window in a grey steel frame on a stone sill. */
  const shop = (f: Front, t: number, w: number, o: number, back: Col = 'glass') => {
    f.box(t - w / 2, t + w / 2, 0, 0.42, o - REVEAL, o + 0.07, 'stone');
    f.glaze({t, w, y0: 0.42, y1: SHOP}, {frame: STEEL, glass: back, lights: w > 4 ? 3 : w > 2.6 ? 2 : 1, bar: 0.1, depth: REVEAL}, o);
  };
  /** Door between two shops under its zinc box. */
  const door = (f: Front, t: number, o = 0, w = 2.3) => {
    f.box(t - w / 2, t + w / 2, 2.85, 4.66, o - 0.1, o + 0.6, ZINC);
    for (const y of [3.45, 4.05]) f.face(rect(t - w / 2, t + w / 2, y, y + 0.03), [], o + 0.63, STEEL);
    f.face(rect(t - w / 2, t + w / 2, 0, 2.85), [rect(t - 0.6, t + 0.6, 0.02, 2.6)], o + 0.05, 'stone'); f.rim(rect(t - 0.6, t + 0.6, 0.02, 2.6), o, o + 0.05, 'stone', true);
    f.glaze({t, w: 1.2, y0: 0.02, y1: 2.6}, {frame: STEEL, lights: 1, transoms: [2.15], bar: 0.16, depth: REVEAL}, o);
  };
  const slot = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
  /** Horizontal seams of the zinc cladding on the panels between openings. */
  const seams = (f: Front, spans: Range[], y0: number, y1: number, o: number) => { for (const [a, c] of spans) for (let y = y0 + 0.48; y < y1 - 0.1; y += 0.48) f.face(rect(a, c, y, y + 0.035), [], o + 0.036, STEEL); };
  const gaps = (r: Range, cols: Range[]): Range[] => { const out: Range[] = []; let a = r[0]; for (const [p, q] of [...cols].sort((u, v) => u[0] - v[0])) { if (p - a > 0.06) out.push([a, p]); a = q; } if (r[1] - a > 0.06) out.push([a, r[1]]); return out; };

  /** The brick storeys (0 to the upper course) and the yellow fourth storey on range r; `towers`: ranges where the yellow goes up as a corner piece. */
  const front = (f: Front, r: Range, cols: Column[], doors: number[], towers: Range[] = [], wide: {r: Range; y1: number}[] = []) => {
    const inR = (t: number, q: Range) => t > q[0] && t < q[1], lower = cols.map(c => slot(c.t[0], c.w, c.ground === 'none' ? SHOP : 0.02, W1[1] + 0.1)), upper = cols.map(c => slot(c.t[1], c.w, W2[0], W3[1] + 0.12));
    const dh = doors.map(t => slot(t, 1.2, 0.02, 2.6)), wh = wide.map(h => slot((h.r[0] + h.r[1]) / 2, h.r[1] - h.r[0], 0.02, h.y1));
    f.wall(rect(r[0], r[1], 0, B2[0] + 0.05), [...lower, ...upper, ...dh, ...wh], BRICK, 0, REVEAL);
    for (const c of cols) {
      const [a, m, z] = c.t, w = c.w;
      if (c.ground !== 'none') shop(f, a, w, 0, c.ground === 'shop' ? 'glass' : c.ground);
      ribs(f, a, w, [SHOP, W1[0]], 0); bay(f, a, w, W1, 0, c.awn.includes(1)); head(f, a, w, W1[1], W1[1] + 0.1, 0);
      bay(f, m, w, W2, 0, c.awn.includes(2)); ribs(f, m, w, [W2[1], W3[0]], 0); bay(f, m, w, W3, 0, c.awn.includes(3)); head(f, m, w, W3[1], W3[1] + 0.12, 0);
      bay(f, z, w, W4, 0, c.awn.includes(4)); ribs(f, z, w, [W4[1], F5], 0);
    }
    for (const t of doors) door(f, t);
    for (const h of wide) bar(f, h.r[0], h.r[1], 0, 0.06, -REVEAL, 0.01, 'stone');
    course(f, r, B1); course(f, r, B2);
    const low = gaps(r, towers), at = (q: Range) => cols.filter(c => inR(c.t[2], q));
    for (const q of low) {
      f.wall(rect(q[0], q[1], B2[0], F5), at(q).map(c => slot(c.t[2], c.w, W4[0], F5 - 0.02)), YELLOW, 0, REVEAL);
      for (const [a, c] of gaps(q, at(q).map(k => [k.t[2] - k.w / 2, k.t[2] + k.w / 2]))) { solid(f, a, c, F5, PIER, -0.45, 0, YELLOW); f.box(a, c, PIER, PIER + 0.07, -0.47, 0.03, STEEL); }
      for (const k of at(q)) railing(f, k.t[2], k.w, F5, -0.08, 1.05);
      // the set-back top storey, its terrace and the thin roof over it
      const back = -SET, own = at(q).sort((u, v) => u.t[2] - v.t[2]), half = own.length >> 1, mid = half ? (own[half - 1].t[2] + own[half].t[2]) / 2 : q[1];
      for (const [a, c] of half ? [[q[0], mid], [mid, q[1]]] : [q]) f.wall(rect(a, c, F5 - 0.05, EAVE), own.filter(k => inR(k.t[2], [a, c])).map(k => slot(k.t[2], k.w, W5[0], W5[1])), ZINC, back, REVEAL);
      for (const k of at(q)) { french(f, k.t[2], k.w, W5, back); if (k.awn.includes(5)) awning(f, k.t[2], k.w, W5[1], back); }
      f.quad([q[0], F5 - 0.02, -0.24], [q[1], F5 - 0.02, -0.24], [q[1], F5 - 0.02, back], [q[0], F5 - 0.02, back], ROOF);
      solid(f, q[0], q[1], EAVE, TOP, back - 0.3, -0.3, ZINC); bar(f, q[0], q[1], TOP - 0.1, TOP, -0.3, -0.18, STEEL);
    }
    for (const q of towers) {
      const own = at(q), k = own[0], n0 = k.t[2] - k.w / 2, n1 = k.t[2] + k.w / 2;
      f.wall([[q[0], B2[0]], [q[1], B2[0]], [q[1], TOWER], [n1, TOWER], [n1, 21.5], [n0, 21.5], [n0, TOWER], [q[0], TOWER]], [slot(k.t[2], k.w, W4[0], 21.05)], YELLOW, 0, REVEAL);
      const w5: P2 = [F5, 20.95]; bay(f, k.t[2], k.w, w5, 0, k.awn.includes(5)); head(f, k.t[2], k.w, 20.95, 21.05, 0);
      f.box(n0, n1, 21.05, 21.5, 0, 0.12, STEEL); railing(f, k.t[2], k.w, 21.5, -0.1, 1.15);
      for (const [a, c] of [[q[0], n0], [n1, q[1]]]) f.box(a, c, TOWER, TOWER + 0.07, -0.35, 0.04, STEEL);
      const i = new Front(b, f.at(q[1], -0.3), f.at(q[0], -0.3)), L = q[1] - q[0];
      for (const [a, c] of [[q[0], n0], [n1, q[1]]]) i.face(rect(L - (c - q[0]), L - (a - q[0]), 21.4, TOWER), [], 0, YELLOW);
      f.quad([n0, 21.5, 0], [n1, 21.5, 0], [n1, 21.5, -0.3], [n0, 21.5, -0.3], STEEL);
      for (const [x, s] of [[n0, 1], [n1, -1]] as const) { const p: [number, number, number][] = [[x, 21.5, 0], [x, 21.5, -0.3], [x, TOWER, -0.3], [x, TOWER, 0]]; if (s > 0) p.reverse(); f.quad(p[3], p[2], p[1], p[0], YELLOW); }
    }
    // rainwater pipes
    for (let i = 1; i < doors.length; i += 2) f.box((doors[i - 1] + doors[i]) / 2 - 0.05, (doors[i - 1] + doors[i]) / 2 + 0.05, 0.1, F5, 0.22, 0.32, ZINC);
  };

  /** Solid of a corner piece above the roofs: the two walls turned to the block, and its deck. */
  const towerBack = (c: P2, p: P2, q: P2, far: P2) => { // corner, its two neighbours along the fronts (viewer's left p, right q), the inner corner
    for (const [u, v] of [[q, far], [far, p]]) { const f = new Front(b, u, v); f.face(rect(0, f.len, B2[1], TOWER), [], 0, YELLOW); f.box(0, f.len, TOWER, TOWER + 0.07, -0.3, 0.03, STEEL); const i = new Front(b, v, u); i.face(rect(0, i.len, 21.4, TOWER), [], 0.3, YELLOW); }
    roof(b, [c, p, far, q].map(([x, z]) => [x, 21.45, z] as [number, number, number]), ROOF);
  };

  /** A zinc slice of the block: three tiers, each standing further out, two window columns, and its raised roof. */
  const slice = (f: Front, r: Range, base: Range, cs: number[], awn: number[][], entrance: boolean) => {
    const w = 2.15, tiers = [{y: [0, 7.72] as P2, o: 0.08, r: base}, {y: [7.72, 14.72] as P2, o: 0.42, r: [r[0] - 0.05, r[1] + 0.05] as Range}, {y: [14.72, 22.45] as P2, o: 0.95, r: [r[0] - 0.35, r[1] + 0.35] as Range}];
    const rows: P2[][] = [[[4.5, 7.35]], [[8.2, 10.95], [11.5, 14.2]], [[15.2, 17.9], [18.5, 21.2]]];
    tiers.forEach((T, i) => {
      const x = (k: number) => cs[k] + (i === 2 ? (k ? -0.12 : 0.12) : i === 0 ? (k ? 0.2 : -0.2) : 0), holes: Hole[] = [], mid = (cs[0] + cs[1]) / 2;
      if (i === 0) { if (entrance) holes.push(slot(mid, 6.7, 0.02, 3.65)); else for (const [t, v] of [[x(0), 2.3], [mid, 0.95], [x(1), 2.3]]) holes.push(slot(t, v, 0.3, 3.75), slot(t, v === 0.95 ? 0.95 : w, 4.5, 7.35)); }
      if (i === 0 && entrance) holes.push(slot(mid, 7.6, 5.0, 7.1));
      if (i) for (const k of [0, 1]) holes.push(slot(x(k), w, rows[i][0][0], rows[i][1][1]));
      f.wall(rect(T.r[0], T.r[1], T.y[0], T.y[1]), holes, ZINC, T.o, REVEAL);
      const spans = (y0: number, y1: number, hs: Hole[]) => seams(f, gaps(T.r, hs.filter(h => h.y0 < y1 && h.y1 > y0).map(h => [h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02])), y0, y1, T.o);
      if (i) spans(T.y[0] + 0.3, T.y[1] - 0.1, holes); else { spans(0.1, 3.6, holes); if (!entrance) spans(4.3, 7.5, holes); }
      if (i) for (const k of [0, 1]) { const [p, q] = rows[i]; bay(f, x(k), w, p, T.o, awn[k].includes(2 * i)); ribs(f, x(k), w, [p[1], q[0]], T.o); bay(f, x(k), w, q, T.o, awn[k].includes(2 * i + 1)); }
      if (i === 0) {
        if (entrance) f.glaze({t: mid, w: 7.6, y0: 5.0, y1: 7.1}, {frame: STEEL, lights: 6, bar: 0.1, depth: REVEAL}, T.o);
        else for (const h of holes) if (h.y0 < 1) { f.box(h.t - h.w / 2, h.t + h.w / 2, 0, 0.35, T.o - REVEAL, T.o + 0.07, 'stone'); f.glaze(h, {frame: STEEL, lights: h.w > 1 ? 3 : 1, transoms: [2.9], bar: 0.1, depth: REVEAL}, T.o); }
        else { french(f, h.t, h.w, [h.y0, h.y1], T.o); if (h.w > 1) railing(f, h.t, h.w, h.y0, T.o); }
      }
      // steel lip and mid-tone soffit under the tier that stands out
      if (i) { const p = tiers[i - 1]; f.quad([T.r[1], T.y[0], p.o - 0.1], [T.r[0], T.y[0], p.o - 0.1], [T.r[0], T.y[0], T.o], [T.r[1], T.y[0], T.o], ZINC); f.box(T.r[0], T.r[1], T.y[0], T.y[0] + 0.3, T.o, T.o + 0.12, STEEL); }
      // cheeks
      const deep = i === 2 ? -SET - 2.2 : -0.1, l = new Front(b, f.at(T.r[0], deep), f.at(T.r[0], T.o)), R = new Front(b, f.at(T.r[1], T.o), f.at(T.r[1], deep));
      for (const c of [l, R]) { c.face(rect(0, c.len, T.y[0], T.y[1]), [], 0, ZINC); if (i === 2) seams(c, [[0, c.len]], T.y[0], T.y[1], 0); }
      if (i === 2) {
        const k = new Front(b, f.at(T.r[1], deep), f.at(T.r[0], deep)); k.face(rect(0, k.len, TOP - 0.3, T.y[1]), [], 0, ZINC);
        f.box(T.r[0] - 0.12, T.r[1] + 0.12, T.y[1], T.y[1] + 0.28, deep, T.o + 0.14, STEEL);
      }
    });
    if (entrance) {
      const mid = (cs[0] + cs[1]) / 2, o = tiers[0].o;
      f.face(rect(mid - 3.35, mid + 3.35, 0, 3.65), [], o - REVEAL, 'glass');
      for (const t of [-3.3, -2.0, -0.85, 0.85, 2.0, 3.3]) f.box(mid + t - 0.05, mid + t + 0.05, 0, 3.65, o - REVEAL, o - 0.08, STEEL);
      f.box(mid - 3.35, mid + 3.35, 2.55, 2.67, o - REVEAL, o - 0.06, STEEL); f.box(mid - 0.05, mid + 0.05, 0, 2.55, o - REVEAL, o - 0.08, STEEL);
      const c0 = r[0] + 0.1, c1 = r[1] - 0.9, D = 3.0;
      f.box(c0, c1, 3.65, 4.85, o, D, ZINC); seams(f, [[c0, c1]], 3.65, 4.85, D);
      f.quad([c1 - 0.3, 3.62, o], [c0 + 0.3, 3.62, o], [c0 + 0.3, 3.62, D - 0.3], [c1 - 0.3, 3.62, D - 0.3], 'frame');
      for (const t of [c0 + 0.25, c1 - 0.25]) f.box(t - 0.25, t + 0.25, 0, 3.65, o, 0.75, ZINC);
      f.box(c0 + 1.1, c1 - 0.8, 4.35, 4.95, D, D + 0.1, 'pink'); f.box(c0 + 1.9, c1 - 1.6, 4.62, 4.72, D + 0.1, D + 0.15, 'dark');
      const txt = raisedLettering({text: 'MAKROON', heightM: 1.1, maxWidthM: 5.4, depthM: 0.16});
      f.put(txt.geometry.translate((c0 + c1) / 2 + 0.85, 4.98, D + 0.03), 'red');
      const de = raisedLettering({text: 'DE', heightM: 0.75, maxWidthM: 1.3, depthM: 0.16}); f.put(de.geometry.translate((c0 + c1) / 2 + 0.75 - txt.widthM / 2 - de.widthM / 2 - 0.55, 4.98, D + 0.03), 'red');
    }
  };

  // ---- plan -----------------------------------------------------------------------------------------------------------------------------------
  const S0: P2 = [26.5, 33.6], SW: P2 = [26.95, 33.39], E: P2 = [86.037, 5.608], N: P2 = [65.05, -44.497], NW: P2 = [45.1, -36.1], CN: P2 = [-19.93, -34.38], CS: P2 = [9.2, 27.2], CR: P2 = [1.5, -44.5], YW: P2 = [23.9, 12.8], YE: P2 = [60, -6.1];
  const se = new Front(b, S0, E), ne = new Front(b, E, N), canal = new Front(b, CN, CS), T0 = 0.5;

  // Nieuwe Passeerdersstraat: corner piece, three pairs, the entrance slice, three pairs, corner piece
  const corner = (t: [number, number, number], w: number, awn: number[], ground: Column['ground'] = 'shop'): Column => ({t, w, awn, ground});
  front(se, [T0, 28.98], [corner([3.85, 3.5, 3.2], 3.3, [2, 3, 4, 5]), ...pair(9.9, [1, 2, 3, 4, 5], [1, 3, 4, 5]), ...pair(17.7, [1, 2, 5], [2, 3]), ...pair(25.5, [1, 4], [])], [9.9, 17.7, 25.5], [[T0, 7.1]]);
  slice(se, [28.6, 38.1], [28.95, 37.7], [31.5, 35.15], [[2, 5], [2, 5]], true);
  front(se, [37.67, se.len], [...pair(41.1, [5], [1]), ...pair(48.9, [1, 2, 3], [1, 2, 3]), ...pair(56.7, [3, 4], []), corner([62.6, 62.9, 63.2], 3.3, [1, 2, 4])], [41.1, 48.9, 56.7], [[59.45, se.len]]);
  // Marnixstraat: goods entrance at the fourth pair, garage at the last
  front(ne, [0, ne.len], [corner([4.75, 4.5, 4.4], 4.8, [1, 2, 3, 4]), ...pair(11.7, [1, 2, 4], [1, 2, 5]), ...pair(19.5, [1, 3], [1, 3]), ...pair(27.2, [2, 3, 4], [2, 3, 4]), ...pair(34.9, [1, 2], [1, 2], 'none'), ...pair(42.7, [1, 2, 3], [1, 3]), ...pair(50.5, [2, 3], [1, 2, 3], 'none')],
    [11.7, 19.5, 27.2, 42.7], [[0, 8.8]], [{r: [31.8, 38.0], y1: 3.45}, {r: [47.35, 53.65], y1: 3.45}]);
  ne.face(rect(31.8, 38.0, 0, 3.45), [], -REVEAL, STEEL); ne.box(33.2, 36.6, 0, 3.3, -REVEAL, -0.08, 'stone'); ne.box(35.2, 36.1, 0.1, 2.1, -0.08, 0.02, ZINC);
  for (const [a, c] of [[31.9, 33.1], [36.7, 37.9], [47.45, 48.7]]) for (let y = 0.25; y < 3.3; y += 0.3) ne.box(a, c, y, y + 0.1, -REVEAL, -0.08, RAIL);
  ne.face(rect(47.35, 53.65, 0, 3.45), [], -REVEAL, 'dark'); ne.box(48.75, 48.9, 0, 3.45, -REVEAL, -0.02, STEEL);
  for (let i = 1; i < 12; i++) ne.face(rect(48.9 + i * 0.39, 48.93 + i * 0.39, 0, 3.4), [], -0.1, ZINC);
  for (let y = 0.4; y < 3.4; y += 0.4) ne.face(rect(48.95, 53.6, y, y + 0.03), [], -0.07, ZINC);
  for (const t of [35.0, 50.5]) ne.box(t - 1.15, t + 1.15, 4.0, 4.65, -0.1, 0.6, ZINC);
  // Singelgracht
  const cl = canal.len;
  front(canal, [0, 23.43], [corner([1.8, 2.25, 2.55], 2.12, []), corner([6.4, 6.15, 5.9], 2.12, [4]), ...pair(12.05, [], [2]), ...pair(20.0, [2], [])], [4.1, 12.05, 20.0], [[0, 4.65]]);
  slice(canal, [22.95, 32.85], [23.4, 32.35], [26.1, 29.7], [[], []], false);
  front(canal, [32.32, cl], [...pair(35.75, [2, 4], [2]), ...pair(43.6, [4], [1]), ...pair(51.4, [], [3, 4]), {...pair(59.15, [4], [])[0], ground: 'green'}, {...pair(59.15, [], [])[1], ground: 'white'}, corner([65.05, 65.25, 65.5], 2.7, [], 'white')], [35.75, 43.6, 51.4, 59.15], [[62.0, cl]]);

  // ---- the open corner by the Koekjesbrug: two brick ends, each turning into zinc, meeting in a canted zinc face -------------------------------------
  const ux: P2 = [(E[0] - S0[0]) / se.len, (E[1] - S0[1]) / se.len], LA = (SW[0] - CS[0]) * ux[0] + (SW[1] - CS[1]) * ux[1], LB = -(SW[0] - CS[0]) * ux[1] + (SW[1] - CS[1]) * ux[0];
  const IN: P2 = [CS[0] + ux[0] * LA, CS[1] + ux[1] * LA], A = new Front(b, CS, IN), B = new Front(b, IN, SW), CUT = 1.3, EDGE = 7.4;
  const sides = [{f: A, L: LA, x: (e: number) => e, awn: [[], [3], [4]], film: 'blue' as Col}, {f: B, L: LB, x: (e: number) => LB - e, awn: [[1, 2, 4], [1, 2, 3, 4], [1, 2, 4]], film: 'glass' as Col}];
  for (const {f, L, x, awn, film} of sides) {
    const r = (a: number, c: number): Range => [Math.min(x(a), x(c)), Math.max(x(a), x(c))], cs = [corner([x(2.25), x(2.0), x(1.9)], 2.12, awn[0], film), corner([x(5.75), x(6.0), x(6.15)], 2.12, awn[1], film)];
    front(f, r(0, EDGE), f === A ? cs : [...cs].reverse(), [], [r(0, 4.75)]);
    const tiers = [{y: [0, 7.72] as P2, o: 0.05, e: 6.95}, {y: [7.72, 14.72] as P2, o: 0.35, e: 7.2}, {y: [14.72, 21.5] as P2, o: 0.85, e: 7.3}];
    tiers.forEach((T, i) => {
      const end = L - CUT - T.o * 0.414, c = x(9.95), w = 2.12, q = r(T.e, end), rows: P2[] = i === 0 ? [[4.65, 7.4]] : i === 1 ? [[8.2, 10.9], [11.45, 14.15]] : [[15.15, 17.8], [18.35, 21.0]], holes = i === 0 ? [slot(c, w, 0.3, 7.4), slot(x(7.87), 0.75, 4.8, 7.4), slot(x(7.87), 1.2, 0.02, 2.6)] : [slot(c, w, rows[0][0], rows[1][1])];
      f.wall(rect(q[0], q[1], T.y[0], T.y[1]), holes, ZINC, T.o, REVEAL);
      for (const [y0, y1] of i === 0 ? [[0.1, 4.5], [4.7, 7.5]] : [[T.y[0] + 0.3, T.y[1] - 0.1]]) seams(f, gaps(q, holes.filter(h => h.y0 < y1 && h.y1 > y0).map(h => [h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02])), y0, y1, T.o);
      rows.forEach((y, k) => bay(f, c, w, y, T.o, awn[2].includes(i * 2 + k + (i ? 0 : 1)))); if (i) ribs(f, c, w, [rows[0][1], rows[1][0]], T.o); else { shop(f, c, w, T.o); ribs(f, c, w, [SHOP, 4.65], T.o); french(f, x(7.87), 0.75, [4.8, 7.4], T.o); door(f, x(7.87), T.o, 2.0); }
      // the side of the tier over the brick, its soffit and steel lip
      const s = x(T.e), cheek = f === A ? new Front(b, f.at(s, -SET), f.at(s, T.o)) : new Front(b, f.at(s, T.o), f.at(s, -SET)); cheek.face(rect(0, cheek.len, T.y[0], T.y[1]), [], 0, ZINC);
      if (i) { const o0 = tiers[i - 1].o - 0.1; f.quad([q[1], T.y[0], o0], [q[0], T.y[0], o0], [q[0], T.y[0], T.o], [q[1], T.y[0], T.o], ZINC); f.box(q[0], q[1], T.y[0], T.y[0] + 0.3, T.o, T.o + 0.12, STEEL); }
      if (i === 2) f.box(q[0], q[1], T.y[1], T.y[1] + 0.28, -SET - 0.5, T.o + 0.14, STEEL);
      if (f === A) { // the canted face, shared
        const g = new Front(b, A.at(end, T.o), B.at(LB - (LB - CUT - T.o * 0.414), T.o)); g.face(rect(0, g.len, T.y[0], T.y[1]), [], 0, ZINC); seams(g, [[0, g.len]], T.y[0] + 0.3, T.y[1], 0);
        if (i) g.box(0, g.len, T.y[0], T.y[0] + 0.3, 0, 0.12, STEEL);
        if (i) { const o0 = tiers[i - 1].o - 0.1 - T.o; g.quad([g.len, T.y[0], o0], [0, T.y[0], o0], [0, T.y[0], 0], [g.len, T.y[0], 0], ZINC); }
        if (i === 2) g.box(-0.3, g.len + 0.3, T.y[1], T.y[1] + 0.28, -2, 0.14, STEEL);
      }
    });
  }
  // the studio's lettering across its corner windows
  const word = (f: Front, t: number, y: number, h: number, s: string, c: Col, max: number) => { const g = raisedLettering({text: s, heightM: h, maxWidthM: max, depthM: 0.03, sides: false}); f.put(g.geometry.translate(t, y, -REVEAL + 0.04), c); };
  for (const [f, t0, t1, c] of [[canal, 59.15 + 2.27, 65.05, 'bronze'], [A, 2.25, 5.75, 'red']] as const) { word(f, t0, 2.35, 1.0, 'ROC', c, 1.7); word(f, t0, 1.05, 1.0, 'STU', c, 1.7); word(f, t1, 2.35, 1.0, 'YCLE', c, 1.8); word(f, t1, 1.05, 1.0, 'DIOS', c, 1.8); }

  // ---- north ends and the courtyard --------------------------------------------------------------------------------------------------------------
  const slits = (f: Front, ts: number[]) => ts.flatMap(t => [[0, 4.4] as P2, W2, W3, W4].map(y => slot(t, 1.5, y[1] - 0.75, y[1] - 0.35)));
  const nEnd = new Front(b, N, NW), cEnd = new Front(b, CR, CN);
  for (const [f, m, far] of [[nEnd, 2.75, 19.3], [cEnd, cEnd.len - 2.0, 2.2]] as const) {
    const L = f.len, w = f === nEnd ? 3.0 : 2.12, main = [W1, W2, W3].flatMap(y => [slot(m, w, y[0], y[1]), slot(far, 1.7, y[0], y[1])]), top = [slot(far, 1.7, W4[0], W4[1]), slot(m, w, W4[0], W4[1])], sl = slits(f, f === nEnd ? [8, 13.5] : [L - 8, L - 13.5]);
    f.wall(rect(0, L, 0, B2[0]), [...main, ...sl.filter(h => h.y0 < B2[0])], BRICK, 0, REVEAL); course(f, [0, L], B1); course(f, [0, L], B2);
    f.wall(f === nEnd ? [[0, B2[0]], [L, B2[0]], [L, EAVE], [5.0, EAVE], [5.0, F5], [0, F5]] : [[0, B2[0]], [L, B2[0]], [L, TOWER], [L - 4.6, TOWER], [L - 4.6, EAVE], [0, EAVE]], [...top, ...sl.filter(h => h.y0 > B2[0]), ...(f === cEnd ? [slot(m, w, 18.2, 20.9)] : [])], YELLOW, 0, REVEAL);
    for (const h of [...main, ...top]) bay(f, h.t, h.w, [h.y0, h.y1], 0, false);
    if (f === cEnd) bay(f, m, w, [18.2, 20.9], 0, false); else { railing(f, 2.5, 4.9, F5, -0.08, 1.05); ribs(f, 2.5, 4.9, [W4[1] + 0.05, F5], 0.06); const s = new Front(b, f.at(0.2, -SET), f.at(5.0, -SET)); s.face(rect(0, s.len, F5, EAVE), [], 0, ZINC); s.glaze(slot(2.4, 3.4, 18.25, 20.3), {frame: 'frame', lights: 5, bar: 0.09, depth: -0.05}); }
    for (const h of sl) f.glaze(h, {frame: STEEL, lights: 1, bar: 0.06, depth: REVEAL});
    solid(f, f === nEnd ? 5 : 0, f === nEnd ? L : L - 4.6, EAVE, TOP, -0.4, 0.1, STEEL);
  }
  const DECK = 4.7;
  for (const [p, q] of [[NW, YE], [YE, YW], [YW, CR]] as [P2, P2][]) {
    const f = new Front(b, p, q), n = Math.floor((f.len - 2) / 3.9), c = Array.from({length: n}, (_, k) => f.len / 2 + (k - (n - 1) / 2) * 3.9), lo = [W1, W2, W3].flatMap(y => c.map(t => slot(t, 2, y[0] + 0.3, y[1]))), hi = [W4, W5].flatMap(y => c.map(t => slot(t, 2, y[0] + 0.2, y[1])));
    f.wall(rect(0, f.len, 0, B2[0]), lo, BRICK, 0, REVEAL); f.wall(rect(0, f.len, B2[0], EAVE), hi, YELLOW, 0, REVEAL); course(f, [0, f.len], B2); solid(f, 0, f.len, EAVE, TOP, -0.4, 0.15, STEEL);
    for (const h of [...lo, ...hi]) f.glaze(h, {frame: 'frame', lights: 3, bar: 0.09, depth: REVEAL});
  }

  // ---- roofs --------------------------------------------------------------------------------------------------------------------------------------
  const at = (p: P2, y: number): [number, number, number] => [p[0], y, p[1]], y = TOP - 0.12, k = -0.32;
  const cn = canal.at(-k, k), cs = canal.at(cl + k, k), seA: P2 = se.at(T0 - k, k), ec: P2 = se.at(se.len + k, k), nn = ne.at(ne.len + k, k), cut0 = A.at(LA - CUT, k), cut1 = B.at(CUT, k);
  roof(b, [at(cn, y), at(cs, y), at(YW, y), at(CR, y)], ROOF);
  roof(b, [at(YW, y), at(cs, y), at(cut0, y), at(cut1, y)], ROOF); roof(b, [at(cut1, y), at(seA, y), at(YW, y)], ROOF);
  roof(b, [at(seA, y), at(ec, y), at(YE, y), at(YW, y)], ROOF); roof(b, [at(ec, y), at(nn, y), at(NW, y), at(YE, y)], ROOF);
  // corner pieces: [corner, along the front on the viewer's left of the corner's inner side, ...]
  towerBack(CS, canal.at(62.0), A.at(4.75), [canal.at(62.0)[0] + A.at(4.75)[0] - CS[0], canal.at(62.0)[1] + A.at(4.75)[1] - CS[1]]);
  towerBack(SW, B.at(LB - 4.75), se.at(7.1), [B.at(LB - 4.75)[0] + se.at(7.1)[0] - SW[0], B.at(LB - 4.75)[1] + se.at(7.1)[1] - SW[1]]);
  towerBack(E, se.at(59.45), ne.at(8.8), [se.at(59.45)[0] + ne.at(8.8)[0] - E[0], se.at(59.45)[1] + ne.at(8.8)[1] - E[1]]);
  towerBack(CN, cEnd.at(cEnd.len - 4.6), canal.at(4.65), [cEnd.at(cEnd.len - 4.6)[0] + canal.at(4.65)[0] - CN[0], cEnd.at(cEnd.len - 4.6)[1] + canal.at(4.65)[1] - CN[1]]);
  // plant rooms on the roof (3DBAG)
  const plant = (f: Front, t0: number, t1: number, o0: number, o1: number, h: number) => { f.box(t0, t1, TOP - 0.1, h, o0, o1, ZINC); new Front(b, f.at(t1, o0), f.at(t0, o0)).face(rect(0, t1 - t0, TOP - 0.1, h), [], 0, ZINC); };
  plant(canal, 38, 48, -12.5, -9.5, 23.4); plant(canal, 13, 19, -12, -9, 23.2); plant(se, 25, 35, -13, -10, 23.8); plant(se, 45, 51, -13, -10, 23.4); plant(ne, 17, 27, -12, -9, 23.4);
  // the courtyard deck over the garage, shops and hotel
  const edge: P2[] = [CR, [6.4, -45], [19.1, -16], [29.2, 1.7], [48.9, -7.3], [39.2, -32.4], NW, YE, YW];
  for (const p of [[CR, edge[1], edge[2], YW], [edge[2], edge[3], YW], [edge[3], edge[4], YE, YW], [edge[4], edge[5], NW, YE]] as P2[][]) roof(b, p.map(q => at(q, DECK)), ROOF);
  for (let i = 0; i < 6; i++) { const f = new Front(b, edge[i + 1], edge[i]), n = Math.floor((f.len - 1.5) / 4), hs = Array.from({length: Math.max(0, n)}, (_, j) => slot(f.len / 2 + (j - (n - 1) / 2) * 4, 2.6, 0.5, 3.4)); f.wall(rect(0, f.len, 0, DECK + 0.3), hs, BRICK, 0, REVEAL); for (const h of hs) f.glaze(h, {frame: STEEL, lights: 2, depth: REVEAL}); solid(f, 0, f.len, DECK + 0.3, DECK + 0.38, -0.25, 0.03, STEEL); }
}
