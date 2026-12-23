/**
 * Oude Turfmarkt 125 and the range along the Grimburgwal (the former Binnengasthuis surgical clinic and nurses' wing, dated MDCCCLXXV on
 * its middle gable; BAG 0363100012165686), kept in the game under the id `allard-pierson`. The bank front of the museum itself is in
 * `oude-turfmarkt-139`.
 *
 * Two separate brick buildings with an open passage between them. Outline and heights: BAG and 3DBAG LoD2.2 (ground +0.793 m NAP, eaves
 * 18.8 m, ridges 22-22.9 m, the low south annex 4.2 m). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * recording_2025-06-30_05-16-46_01343/_01346 and TMX7316010203-001662_pano_0000_000841 (east building, canal side), _000007/_000008/
 * _000004 (Binnengasthuisstraat), TMX7316010203-000224_pano_0000_000766 (south side), recording_2025-06-30_05-16-46_01339 and
 * TMX7316010203-002930_pano_0003_000074 (west building, canal side), TMX7316010203-001660_pano_0000_000879 and
 * TMX7316010203-001051_pano_0002_001876 (Oude Turfmarkt). The courtyard walls of the west building are in no panorama: plain bays.
 *
 * Plan points are [metres east, metres north] of the anchor.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

const EAVE = 18.85, WALL = 18.3, APEX = 22.75;
/** Window sill and crown per storey, and the two string courses between them. */
const G: P2 = [1.2, 4.5], F1: P2 = [6.05, 9.5], F2: P2 = [11.8, 15.1], B1 = 5.25, B2 = 10.75;
const HEADING = 158.9 * Math.PI / 180, SIN = Math.sin(HEADING), COS = Math.cos(HEADING);
type Sash = 'dark' | 'frame';

export function buildAllardPierson(b: BuildingTools) {
  const P = ([e, n]: P2): P2 => [e * SIN + n * COS, e * COS - n * SIN];
  const front = (a: P2, e: P2) => new Front(b, P(a), P(e));
  const seg = (t: number, w: number, [y0, y1]: P2): Hole => ({t, w, y0, y1, rise: w * 0.19, seg: 4});

  const round = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w / 2, seg: w > 1.4 ? 12 : 6});

  // --- pieces ---------------------------------------------------------------------------------------------------------------------------
  /** White lining, then the sash: two lights, a heavy transom under the arched top, two thin bars below. */
  const sash = (f: Front, h: Hole, c: Sash = 'dark', o = 0, transoms = 2) => {
    const z = o - 0.24, k = 0.09, i: Hole = {t: h.t, w: h.w - 2 * k, y0: h.y0 + 0.04, y1: h.y1 - k, rise: h.rise, seg: h.seg};
    f.face(outline(h), [outline(i)], z + 0.08, 'frame');
    const top = h.y0 + (h.y1 - h.y0) * 0.7, bars = Array.from({length: transoms}, (_, n) => h.y0 + (top - h.y0) * (n + 1) / (transoms + 1));
    f.glaze(i, {frame: c, lights: 2, transoms: bars, bar: 0.06}, o);
    f.box(h.t - h.w / 2 + k, h.t + h.w / 2 - k, top, top + 0.13, z, z + 0.13, 'frame');
    f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.16, h.y0, o, o + 0.12, 'stone');
  };
  /** The brick arch over an opening with its short drops. */
  const hood = (f: Front, h: Hole, o = 0, w = 0.3) => {
    const spring = h.y1 - (h.rise ?? 0);
    f.hood(h, 'red', w, 0.07, 0.02, o);
    for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.02 + w / 2); f.box(t - w / 2, t + w / 2, spring - 0.45, spring, o, o + 0.07, 'red'); }
  };
  /** Row of small attic lights in one frame. */
  const attic = (f: Front, h: Hole, n: number, o = 0) => { f.glaze(h, {frame: 'frame', lights: n, bar: 0.09, depth: 0.2}, o); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, o, o + 0.09, 'stone'); };
  const plinth = (f: Front, t0: number, t1: number, o = 0) => f.band(t0, t1, 0, 0.6, 0.1, 'stone', o);
  const string = (f: Front, t0: number, t1: number, y: number, o = 0) => f.run([[o, y - 0.2], [o + 0.08, y - 0.2], [o + 0.22, y], [o + 0.22, y + 0.12], [o, y + 0.24]], t0, t1, 'stone');
  /** The upper string course over a brick dentil row. */
  const belt = (f: Front, t0: number, t1: number, o = 0, teeth = true) => { if (teeth) f.dentils(t0, t1, B2 - 0.48, B2 - 0.22, 0.95, 0.5, 0.09, 'red', o); string(f, t0, t1, B2, o); };
  /** Thin stone band at the springing of the arches, broken by the openings. */
  const impost = (f: Front, t0: number, t1: number, y: number, holes: Hole[], o = 0) => {
    let t = t0; const cut = holes.map(h => [h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02]).sort((p, q) => p[0] - q[0]);
    for (const [p, q] of [...cut, [t1, t1]]) { if (p - t > 0.12) f.band(t, p, y - 0.2, y, 0.1, 'stone', o); t = q; }
  };
  const cornice = (f: Front, t0: number, t1: number, o = 0) => f.run([[o, WALL - 0.35], [o + 0.12, WALL - 0.35], [o + 0.12, WALL - 0.1], [o + 0.42, WALL + 0.2], [o + 0.42, WALL + 0.35], [o + 0.52, WALL + 0.4], [o + 0.52, EAVE], [o, EAVE]], t0, t1, 'ochre');
  const pipe = (f: Front, t: number, o = 0) => f.column(t, o + 0.14, 0.2, WALL - 0.3, 0.07, 'frame', 6);
  /** Corner pier: rusticated below, corbelled out over the second course, stone cap and brick stack above the cornice. */
  const pier = (f: Front, t: number, w: number, o = 0) => {
    for (let k = 0; k < 7; k++) f.box(t - w / 2, t + w / 2, 0.62 + k * 0.64, 1.18 + k * 0.64, o, o + 0.1, 'red');
    for (let k = 0; k < 5; k++) f.box(t - w / 2, t + w / 2, 5.75 + k * 0.75, 6.4 + k * 0.75, o, o + 0.1, 'red');
    f.box(t - w / 2 + 0.1, t + w / 2 - 0.1, 9.6, 10.1, o, o + 0.2, 'stone'); f.box(t - w / 2, t + w / 2, 10.1, WALL - 0.35, o, o + 0.3, 'brick');
    f.run([[o, WALL - 0.4], [o + 0.4, WALL - 0.4], [o + 0.4, WALL - 0.1], [o + 0.72, WALL + 0.2], [o + 0.72, EAVE + 0.05], [o, EAVE + 0.05], [o, WALL - 0.4]], t - w / 2 - 0.12, t + w / 2 + 0.12, 'ochre');
    stack(f, t, w * 0.8, o + 0.3 - w * 0.4, EAVE - 0.3, 20.4);
  };
  /** Free-standing brick stack on a front's line, closed all round. */
  const stack = (f: Front, t: number, w: number, o: number, y0: number, y1: number) => {
    for (const [r, lo, hi, c] of [[w / 2, y0, y1, 'brick'], [w / 2 + 0.1, y1, y1 + 0.2, 'stone']] as [number, number, number, Col][]) {
      f.box(t - r, t + r, lo, hi, o - r, o + r, c); new Front(b, f.at(t + r, o - r), f.at(t - r, o - r)).face(rect(0, 2 * r, lo, hi), [], 0, c);
    }
  };
  /** Coping on the two slopes of a gable with its peak at tm. */
  const coping = (f: Front, t0: number, tm: number, t1: number, y: number, top: number, o = 0, c: Col = 'stone') => {
    f.slab([[tm, top], [t0, y], [t0, y + 0.32], [tm, top + 0.34]].reverse() as P2[], o - 0.4, o + 0.22, c); f.slab([[tm, top], [t1, y], [t1, y + 0.32], [tm, top + 0.34]], o - 0.4, o + 0.22, c);
  };
  /** A round light: a ring standing on its ground at `o`, glass just behind its face. */
  const rose = (f: Front, t: number, y: number, r0: number, r1: number, o: number, c: Col) => {
    const ring = (q: number) => Array.from({length: 12}, (_, k) => [t + q * Math.cos(k * Math.PI / 6), y + q * Math.sin(k * Math.PI / 6)] as P2);
    f.slab(ring(r1), o, o + 0.1, c, [ring(r0)]); f.face(ring(r0), [], o + 0.04, 'glass');
  };
  const bayRow = (n: number, len: number, m = 0) => Array.from({length: n}, (_, i) => m + (len - 2 * m) * (i + 0.5) / n);

  /** A plain run of bays: windows on three floors, attic lights, bands and cornice. */
  const range = (f: Front, ts: number[], o: {w?: number; sash?: Sash; lights?: number; y0?: number; hoods?: boolean; teeth?: boolean; plain?: boolean; imposts?: boolean; from?: number; to?: number; ends?: [number, number]} = {}) => {
    const {w = 1.35, sash: c = 'dark', lights = 1, y0 = 0, hoods = true, teeth = false, imposts = false} = o, a = o.from ?? 0, z = o.to ?? f.len;
    const floors = (y0 > 4 ? [[y0 + 0.12, 5.02] as P2, F1, F2] : [G, F1, F2]), holes = floors.map(y => ts.map(t => ({...seg(t, w, y), ...(o.plain ? {seg: 3} : {})}))), top: Hole[] = ts.map(t => ({t, w: 1.3, y0: 16.75, y1: 17.4}));
    f.wall(rect(a, z, y0, EAVE), [...holes.flat(), ...top], 'brick');
    holes.forEach((row, k) => { row.forEach(h => { if (o.plain) { f.glaze({...h, seg: 3}, {frame: 'frame', transoms: [h.y0 + 2.3], bar: 0.1}); f.box(h.t - w / 2 - 0.1, h.t + w / 2 + 0.1, h.y0 - 0.16, h.y0, 0, 0.12, 'stone'); } else sash(f, h, c, 0, k || y0 < 4 ? 2 : 0); if (hoods) hood(f, h); }); if (imposts) impost(f, a, z, row[0].y1 - (row[0].rise ?? 0) - 0.45, row.map(h => ({...h, w: h.w + 0.64}))); });
    top.forEach(h => attic(f, h, lights));
    if (y0 < 4) { plinth(f, a, z); string(f, a, z, B1); }
    belt(f, a, z, 0, teeth); f.band(a, z, 16.2, 16.36, 0.08, 'stone'); cornice(f, a - (o.ends?.[0] ?? 0), z + (o.ends?.[1] ?? 0));
  };
  /** Gable front with paired windows and three arched lights in the gable. */
  const gable = (f: Front, o: {imposts?: boolean; piers?: number}) => {
    const m = f.len / 2, rows = [G, F1, F2].map(y => [-0.95, 0.95].map(k => seg(m + k, 1.45, y))), top = [round(m - 1.3, 0.8, 16.75, 19.2), round(m, 0.9, 16.75, 20.1), round(m + 1.3, 0.8, 16.75, 19.2)];
    const y = (t: number) => APEX - Math.abs(t - m) * (APEX - EAVE - 0.35) / m;
    f.wall([[0, 0], [f.len, 0], [f.len, y(f.len)], [m, APEX], [0, y(0)]], [...rows.flat(), ...top], 'brick');
    rows.forEach(row => { row.forEach(h => { sash(f, h); hood(f, h, 0, 0.22); }); if (o.imposts) impost(f, 0.3, f.len - 0.3, row[0].y1 - (row[0].rise ?? 0) - 0.1, row.map(h => ({...h, w: h.w + 0.46}))); });
    for (const h of top) { f.glaze(h, {lights: 2, transoms: [17.6, 18.45], bar: 0.06}); f.hood(h, 'red', 0.2, 0.09, 0.03); }
    f.band(m - 2.1, m + 2.1, 16.5, 16.68, 0.14, 'stone'); plinth(f, 0, f.len); string(f, 0, f.len, B1); belt(f, 0, f.len); f.band(0, f.len, 16.1, 16.24, 0.07, 'stone');
    coping(f, -0.25, m, f.len + 0.25, y(0) - 0.12, APEX);
    if (o.piers) for (const t of [o.piers / 2, f.len - o.piers / 2]) pier(f, t, o.piers);
  };

  // --- east building: canal side ----------------------------------------------------------------------------------------------------------
  const E0 = 11, E1 = 59.6, S = -2, PN = 12.4, RN = 9.8, CN = 13.6, C0 = 28.3, C1 = 42.6;
  gable(front([E1, PN], [52.6, PN]), {imposts: true});
  gable(front([18.1, PN], [E0, PN]), {imposts: true});
  /** Three bays back between the pavilions, the door in the middle one under a stone porch gable. */
  const recess = (e1: number, e0: number, portal: Col) => {
    const f = front([e1, RN], [e0, RN]), L = f.len, m = L / 2, ts = [m - 3.15, m, m + 3.15], mid = [F1, F2].map(y => seg(m, 1.35, y)), side = [G, F1, F2].map(y => [ts[0], ts[2]].map(t => seg(t, 1.35, y)));
    const door = round(m, 1.6, 0.35, 4.1), top: Hole[] = ts.map(t => ({t, w: 1.5, y0: 16.7, y1: 17.35}));
    f.wall(rect(0, L, 0, EAVE), [...side.flat(), ...mid, ...top, door], 'brick');
    side.forEach((row, k) => { row.forEach(h => { sash(f, h); hood(f, h); }); impost(f, 0, L, row[0].y1 - (row[0].rise ?? 0) - 0.45, [...row.map(h => ({...h, w: h.w + 0.64})), {t: m, w: k ? 1.95 : 3.1, y0: 0, y1: 0}]); });
    for (const h of mid) {
      sash(f, h); f.surround(h, 'stone', 0.28, 0.1); f.keystone(h, 'stone', 0.4, -0.02, 0.5, 0.2);
      // balcony slab and its pierced stone parapet
      const y = h.y0 - 0.75; f.box(m - 1.45, m + 1.45, y - 0.18, y, 0, 0.55, 'stone'); f.box(m - 1.3, m + 1.3, y + 0.62, y + 0.76, 0.32, 0.5, 'stone');
      for (let i = 0; i < 5; i++) f.box(m - 1.3 + i * 0.6, m - 1.1 + i * 0.6, y, y + 0.62, 0.34, 0.48, 'stone');
      for (const s of [-1, 1]) { f.box(m + s * 1.38 - 0.13, m + s * 1.38 + 0.13, y, y + 0.95, 0.2, 0.55, 'stone'); f.box(m + s * 1.1 - 0.12, m + s * 1.1 + 0.12, y - 0.6, y - 0.18, 0, 0.4, 'stone'); }
    }
    top.forEach(h => attic(f, h, 4));
    f.band(0, m - 1.45, 0, 0.6, 0.1, 'stone'); f.band(m + 1.45, L, 0, 0.6, 0.1, 'stone'); string(f, 0, m - 1.5, B1); string(f, m + 1.5, L, B1);
    belt(f, 0, m - 1.5); belt(f, m + 1.5, L); f.band(0, L, 16.2, 16.34, 0.08, 'stone'); cornice(f, 0, L); pipe(f, 0.35);
    // porch: jambs, round arch, gable
    f.slab([[m - 1.35, 0], [m + 1.35, 0], [m + 1.35, 3.95], [m, 5.05], [m - 1.35, 3.95]], 0, 0.32, portal, [outline(door)]);
    coping(f, m - 1.6, m, m + 1.6, 3.8, 5.08, 0.4, portal); f.hood(door, portal, 0.22, 0.08, 0.05, 0.32);
    for (const s of [-1, 1]) { f.box(m + s * 1.42 - 0.22, m + s * 1.42 + 0.22, 3.35, 3.75, 0, 0.5, portal); f.box(m + s * 1.42 - 0.18, m + s * 1.42 + 0.18, 0, 0.8, 0, 0.45, portal); }
    f.face(outline(door), [], -0.24, 'dark'); rose(f, m, 3.2, 0.54, 0.64, -0.24, 'frame');
    for (let k = 0; k < 4; k++) { const a = Math.PI * k / 4, x = 0.54 * Math.cos(a), y = 0.54 * Math.sin(a), n = 0.025; f.face([[m - x + n * Math.sin(a), 3.2 - y - n * Math.cos(a)], [m + x + n * Math.sin(a), 3.2 + y - n * Math.cos(a)], [m + x - n * Math.sin(a), 3.2 + y + n * Math.cos(a)], [m - x - n * Math.sin(a), 3.2 - y + n * Math.cos(a)]], [], -0.13, 'dark'); }
    for (const s of [-1, 1]) { f.box(m + s * 0.37 - 0.2, m + s * 0.37 + 0.2, 1.45, 2.35, -0.24, -0.18, 'glass'); f.box(m + s * 0.37 - 0.27, m + s * 0.37 + 0.27, 0.55, 1.2, -0.24, -0.17, 'slate'); }
    f.box(m - 0.03, m + 0.03, 0.35, 2.55, -0.24, -0.14, 'slate'); f.box(m - 1.2, m + 1.2, 0, 0.18, 0, 0.95, 'stone'); f.box(m - 1.0, m + 1.0, 0.18, 0.3, 0, 0.6, 'stone');
    f.box(m - 1.88, m - 1.62, 2.87, 3.13, 0, 0.24, 'ochre');
  };
  recess(52.6, C1, 'stone'); recess(C0, 18.1, 'ochre');

  // middle pavilion: a bay each side of the tall gabled centre
  const c = front([C1, CN], [C0, CN]), L = c.len, m = L / 2, a0 = m - 2.65, a1 = m + 2.65, CO = 0.4, MT = 23.3;
  for (const s of [-1, 1]) {
    const t = s < 0 ? a0 / 2 + 0.2 : L - a0 / 2 - 0.2, lo = s < 0 ? 0 : a1, hi = s < 0 ? a0 : L, rows = [G, F1, F2].map(y => seg(t, 1.45, y)), top: Hole = {t, w: 1.7, y0: 16.7, y1: 17.35};
    c.wall(rect(lo, hi, 0, EAVE), [...rows, top], 'brick');
    for (const h of rows) { sash(c, h); hood(c, h); impost(c, lo, hi, h.y1 - (h.rise ?? 0) - 0.45, [{...h, w: h.w + 0.64}]); }
    attic(c, top, 4); plinth(c, lo, hi); string(c, lo, hi, B1); belt(c, lo, hi); c.band(lo, hi, 16.2, 16.34, 0.08, 'stone'); cornice(c, lo, hi);
    // the parapet stub on the outer corner, on a stone corbel
    const p = s < 0 ? 0.32 : L - 0.32; c.box(p - 0.32, p + 0.32, 15.9, 16.6, 0, 0.45, 'stone'); c.box(p - 0.32, p + 0.32, 16.6, 19.35, 0, 0.62, 'brick'); c.box(p - 0.4, p + 0.4, 19.35, 19.6, -0.6, 0.72, 'stone');
    new Front(b, c.at(p + 0.32, -0.55), c.at(p - 0.32, -0.55)).face(rect(0, 0.64, EAVE - 0.2, 19.35), [], 0, 'brick'); c.box(p - 0.32, p + 0.32, EAVE - 0.2, 19.35, -0.55, 0, 'brick');
  }
  {
    const entry = round(m, 2.3, 0.35, 4.5), arch = round(m, 1.9, 5.85, 9.0), upper = seg(m, 1.5, [11.75, 14.55]), pair = [-0.4, 0.4].map(k => round(m + k, 0.6, 16.3, 18.15)), niche = round(m, 2.0, 16.1, 19.95);
    const eave = 21.3, side = (t: number, r: boolean) => { const g = r ? new Front(b, c.at(t, CO), c.at(t, -4)) : new Front(b, c.at(t, -4), c.at(t, CO)); g.face(rect(0, g.len, 0, eave), [], 0, 'brick'); };
    side(a1, true); side(a0, false);
    c.wall([[a0, 0], [a1, 0], [a1, eave], [m, MT], [a0, eave]], [entry, arch, upper, niche], 'brick', CO);
    coping(c, a0 - 0.1, m, a1 + 0.1, eave - 0.05, MT, CO); const back = new Front(b, c.at(a1, -4), c.at(a0, -4)); back.face([[0, EAVE], [a1 - a0, EAVE], [a1 - a0, eave], [(a1 - a0) / 2, MT], [0, eave]], [], 0, 'brick');
    for (const s of [-1, 1]) { const x = s < 0 ? a0 : a1, q = (c.at(m, CO - 0.4)), r = (c.at(m, -4)), u = (c.at(x, CO - 0.4)), v = (c.at(x, -4)); roof(b, [[q[0], MT + 0.1, q[1]], [r[0], MT + 0.1, r[1]], [v[0], eave + 0.1, v[1]], [u[0], eave + 0.1, u[1]]], 'slate'); }
    // entrance arch in three stone rings, glazed doors under a fan
    c.surround(entry, 'stone', 0.32, 0.1, CO); c.hood(entry, 'red', 0.3, 0.07, 0.34, CO); c.glaze({...entry, y0: 3.1}, {lights: 4, transoms: [], bar: 0.09}, CO); c.box(m - 1.15, m + 1.15, 3.0, 3.18, CO - 0.24, CO - 0.08, 'frame');
    c.glaze({t: m, w: 2.3, y0: 0.35, y1: 3.0}, {lights: 4, transoms: [1.1, 2.2], bar: 0.1}, CO); c.box(m - 0.04, m + 0.04, 0.35, 3.0, CO - 0.2, CO - 0.1, 'dark');
    for (const s of [-1, 1]) c.box(m + s * 1.75 - 0.32, m + s * 1.75 + 0.32, 0, 1.35, CO, CO + 0.35, 'stone');
    c.box(m - 1.35, m + 1.35, 0, 0.35, CO, CO + 0.7, 'stone'); c.band(a0, m - 2.1, 0, 0.6, 0.1, 'stone', CO); c.band(m + 2.1, a1, 0, 0.6, 0.1, 'stone', CO);
    for (const [t0, t1] of [[a0, a0 + 0.75], [a1 - 0.75, a1]]) for (let k = 0; k < 9; k++) c.box(t0, t1, 0.75 + k * 0.45, 1.13 + k * 0.45, CO, CO + 0.08, 'red');
    string(c, a0, a1, B1, CO); c.box(m - 1.55, m + 1.55, B1 + 0.24, 5.85, CO, CO + 0.2, 'stone');
    for (const k of [-1.35, 0, 1.35]) c.box(m + k - 0.16, m + k + 0.16, 4.9, 5.85, CO, CO + 0.36, 'stone');
    // the great arched window: stone jambs on brackets under a steep stone gable
    c.glaze(arch, {lights: 4, transoms: [6.8, 7.75, 8.05], bar: 0.07}, CO); c.surround(arch, 'stone', 0.32, 0.14, CO);
    for (const s of [-1, 1]) { c.box(m + s * 1.42 - 0.16, m + s * 1.42 + 0.16, 5.85, 8.0, CO, CO + 0.3, 'stone'); c.box(m + s * 1.42 - 0.24, m + s * 1.42 + 0.24, 8.0, 8.8, CO, CO + 0.42, 'stone'); }
    c.slab([[m + 1.8, 8.8], [m + 1.8, 9.1], [m, 10.75], [m - 1.8, 9.1], [m - 1.8, 8.8], [m - 1.4, 8.8], [m, 10.1], [m + 1.4, 8.8]], CO, CO + 0.42, 'stone');
    c.box(m - 0.2, m + 0.2, 10.1, 11.3, CO, CO + 0.6, 'stone');
    belt(c, a0, m - 1.8, CO); belt(c, m + 1.8, a1, CO);
    c.box(m - 1.75, m + 1.75, 10.75, 10.95, CO, CO + 0.55, 'stone'); c.box(m - 1.7, m + 1.7, 11.45, 11.6, CO + 0.32, CO + 0.52, 'stone');
    for (let i = 0; i < 8; i++) c.box(m - 1.7 + i * 0.46, m - 1.52 + i * 0.46, 10.95, 11.45, CO + 0.34, CO + 0.5, 'stone');
    sash(c, upper, 'dark', CO); c.hood(upper, 'stone', 0.3, 0.13, 0.03, CO); c.keystone(upper, 'stone', 0.4, 0, 0.6, 0.22, CO);
    for (const s of [-1, 1]) c.box(m + s * 0.95 - 0.17, m + s * 0.95 + 0.17, 13.4, 14.2, CO, CO + 0.13, 'stone');
    // date panel MDCCCLXXV
    c.box(m - 1.0, m + 1.0, 15.45, 15.95, CO, CO + 0.12, 'ochre'); for (let i = 0; i < 9; i++) c.face(rect(m - 0.78 + i * 0.19, m - 0.72 + i * 0.19, 15.57, 15.83), [], CO + 0.15, 'slate');
    // niche: two lancets under a round light, in a stepped brick arch
    c.face(outline(niche), pair.map(h => outline(h)), CO - 0.24, 'brick');
    for (const h of pair) { c.rim(outline(h), CO - 0.44, CO - 0.24, 'brick', true); c.glaze(h, {lights: 2, transoms: [17.0], bar: 0.05, depth: 0.2}, CO - 0.24); }
    rose(c, m, 18.85, 0.58, 0.74, CO - 0.24, 'stone'); for (const [w, h] of [[0.03, 0.55], [0.55, 0.03]]) c.box(m - w, m + w, 18.85 - h, 18.85 + h, CO - 0.2, CO - 0.14, 'dark');
    c.hood(niche, 'red', 0.22, 0.1, 0.05, CO); c.hood(niche, 'red', 0.28, 0.2, 0.45, CO);
    for (const s of [-1, 1]) { c.box(m + s * 1.62 - 0.24, m + s * 1.62 + 0.24, 18.55, 18.95, CO, CO + 0.26, 'stone'); const p = s < 0 ? a0 + 0.4 : a1 - 0.4; c.box(p - 0.36, p + 0.36, 16.2, 17.1, CO, CO + 0.32, 'stone'); c.box(p - 0.4, p + 0.4, 17.1, 21.4, CO, CO + 0.22, 'brick'); c.box(p - 0.48, p + 0.48, 21.4, 21.75, CO - 0.4, CO + 0.32, 'stone'); }
  }
  // returns of the pavilions towards the recesses, and of the centre block
  const ret = (a: P2, e: P2, win: boolean, w = 0.9, x0 = 0, x1 = 0) => {
    const f = front(a, e), t = f.len / 2, rows = win ? [G, F1, F2].map(y => seg(t, w, y)) : [];
    f.wall(rect(0, f.len, 0, EAVE), rows, 'brick'); rows.forEach(h => { sash(f, h); hood(f, h, 0, 0.2); });
    plinth(f, 0, f.len); string(f, 0, f.len, B1); belt(f, 0, f.len); f.band(0, f.len, 16.2, 16.34, 0.08, 'stone'); cornice(f, -x0, f.len + x1);
  };
  ret([C1, RN], [C1, CN], true, 1.1, 0, 0.52); ret([C0, CN], [C0, RN], true, 1.1, 0.52, 0); ret([52.6, PN], [52.6, RN], false); ret([18.1, RN], [18.1, PN], false);

  // --- east building: the ends, triple arches in sunk panels ---------------------------------------------------------------------------------
  const triple = (f: Front, groups: {t: number; pitch: number; w: number; door?: boolean}[], drains: number[]) => {
    const holes: Hole[] = [], lows: {h: Hole; door: boolean}[] = [], ups: Hole[] = [], tops: Hole[] = [];
    for (const g of groups) for (const k of [-1, 0, 1]) {
      const t = g.t + k * g.pitch; lows.push({h: seg(t, g.w, [0.95, 4.5]), door: !!g.door && k === 0}); for (const y of [F1, F2]) ups.push(seg(t, g.w, y));
    }
    for (const g of groups) tops.push({t: g.t, w: 1.7, y0: 16.75, y1: 17.35});
    holes.push(...lows.map(l => (l.door ? {...l.h, y0: 0.2} : l.h)), ...ups, ...tops); f.wall(rect(0, f.len, 0, EAVE), holes, 'brick');
    for (const {h, door} of lows) {
      if (door) { const lite = round(h.t, h.w - 0.4, 0.95, 2.95); f.slab(rect(h.t - h.w / 2, h.t + h.w / 2, 0.2, 3.2), -0.24, -0.14, 'dark', [outline(lite)]); f.face(outline(lite), [], -0.23, 'glass'); for (const y of [1.4, 2.4]) rose(f, h.t, y, 0.16, 0.21, -0.23, 'dark'); for (const [a, z] of [[0.95, 1.2], [1.6, 2.2], [2.6, 2.95]]) f.box(h.t - 0.02, h.t + 0.02, a, z, -0.23, -0.15, 'dark'); f.glaze({...h, y0: 3.3}, {frame: 'frame', lights: 2, bar: 0.09}); f.box(h.t - h.w / 2, h.t + h.w / 2, 3.2, 3.32, -0.24, -0.08, 'frame'); f.box(h.t - h.w / 2, h.t + h.w / 2, 0, 0.2, 0, 0.4, 'stone'); }
      else sash(f, h, 'frame');
      hood(f, h, 0, 0.18);
    }
    // the hospital windows are bricked up below, a low light left under each arch
    for (const h of ups) { f.face(outline({...h, rise: 0, y1: h.y1 - 1.2}), [], -0.14, 'brick'); f.glaze({...h, y0: h.y1 - 1.05}, {frame: 'frame', lights: 2, bar: 0.08}); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y1 - 1.2, h.y1 - 1.05, -0.24, -0.02, 'stone'); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.16, h.y0, 0, 0.12, 'stone'); f.hood(h, 'red', 0.2, 0.06, 0.02); }
    tops.forEach(h => attic(f, h, 4));
    for (const g of groups) {
      const r = g.pitch + g.w / 2 + 0.45, a = g.t - r, z = g.t + r; string(f, a, z, B1); belt(f, a, z, 0, false); f.band(a, z, 16.2, 16.34, 0.1, 'stone');
      for (const k of [-1.5, -0.5, 0.5, 1.5]) { const w = (g.pitch - g.w) / 2 + 0.04; f.box(g.t + k * g.pitch - w, g.t + k * g.pitch + w, 3.35, 3.62, 0, 0.14, 'stone'); }
    }
    plinth(f, 0, f.len); cornice(f, 0, f.len); drains.forEach(t => pipe(f, t));
  };
  triple(front([E1, S], [E1, PN]), [{t: 3.4, pitch: 1.45, w: 1.0}, {t: 10.3, pitch: 1.75, w: 1.2, door: true}], [6.6]);
  triple(front([E0, PN], [E0, S]), [{t: 4.1, pitch: 1.75, w: 1.2}, {t: 11.0, pitch: 1.45, w: 1.0}], [7.8]);

  // --- east building: south side over the low annex ---------------------------------------------------------------------------------------------
  const X0 = 31.5, X1 = 39.6, XS = -4.3, AS = -6.5, AH = 4.2, sR = front([X1, S], [E1, S]), sL = front([E0, S], [X0, S]);
  range(sR, [2.3, 5.6, 8.9, 12.2, 15.5, 18.4].map(t => t - 0.6), {w: 1.5, sash: 'frame', lights: 3, y0: 4.05, ends: [0, 0.5]});
  range(sL, [2.6, 5.9, 9.2, 12.5, 15.8, 18.9].map(t => t - 0.2), {w: 1.5, sash: 'frame', lights: 3, y0: 4.05, ends: [0.5, 0]}); pipe(sR, 0.3); pipe(sR, 12.9);
  {
    // stair block, its windows half a storey lower
    const f = front([X0, XS], [X1, XS]), wins = [1.9, 5.9].flatMap(t => [seg(t, 1.45, [4.7, 8.1]), seg(t, 1.45, [10.2, 13.6])]), low: Hole[] = [{t: 1.7, w: 1.5, y0: 1.0, y1: 3.3}], doors: Hole[] = [{t: 4.0, w: 1.2, y0: 0.15, y1: 3.2}, {t: 6.6, w: 1.2, y0: 0.15, y1: 3.2}], top: Hole[] = [1.9, 5.9].map(t => ({t, w: 1.3, y0: 15.9, y1: 17.2}));
    f.wall(rect(0, f.len, 0, EAVE), [...wins, ...low, ...doors, ...top], 'brick'); wins.forEach(h => { sash(f, h, 'frame'); hood(f, h); }); low.forEach(h => sash(f, {...h, rise: 0}, 'frame')); top.forEach(h => attic(f, h, 2));
    for (const h of doors) { f.face(outline(h), [], -0.24, 'dark'); f.box(h.t - 0.45, h.t + 0.45, 1.3, 2.4, -0.24, -0.18, 'glass'); f.glaze({...h, y0: 2.55}, {frame: 'frame', lights: 1, depth: 0.16}); }
    plinth(f, 0, f.len); cornice(f, -0.5, f.len + 0.5); f.band(0, f.len, 9.3, 9.45, 0.08, 'stone');
    for (const [a, e] of [[[X0, S], [X0, XS]], [[X1, XS], [X1, S]]] as [P2, P2][]) { const g = front(a, e); g.face(rect(0, g.len, 0, EAVE), [], 0, 'brick'); cornice(g, 0, g.len); }
  }
  const flat = (pts: P2[], y: number, col: Col) => { roof(b, pts.map(p => { const [x, z] = P(p); return [x, y, z] as [number, number, number]; }), col); };
  const low = (pts: P2[], bays: (len: number, k: number) => {t: number; door?: boolean}[]) => {
    for (let k = 0; k + 1 < pts.length; k++) {
      const f = front(pts[k], pts[k + 1]), list = bays(f.len, k), hs: Hole[] = list.map(x => (x.door ? {t: x.t, w: 1.05, y0: 0.15, y1: 3.0} : {t: x.t, w: 1.55, y0: 0.9, y1: 3.2}));
      f.wall(rect(0, f.len, 0, AH), hs, 'brick');
      hs.forEach((h, i) => { if (list[i].door) { f.face(outline(h), [], -0.24, 'dark'); f.box(h.t - 0.32, h.t + 0.32, 1.1, 2.7, -0.24, -0.18, 'glass'); } else { f.glaze(h, {frame: 'frame', lights: 2, transoms: [2.5, 1.7], bar: 0.09}); f.box(h.t - 0.9, h.t + 0.9, h.y0 - 0.14, h.y0, 0, 0.1, 'stone'); } });
      f.run([[0, AH - 0.5], [0.1, AH - 0.5], [0.14, AH - 0.12], [0.34, AH], [0.34, AH + 0.12], [0, AH + 0.12]], 0, f.len, 'ochre');
    }
    flat([...pts], AH + 0.08, 'concrete');
  };
  low([[X1, XS], [X1, AS], [58.2, AS], [E1, AS + 1.4], [E1, S]], (len, k) => (k === 1 ? [{t: 2.2}, {t: 5.6, door: true}, {t: 9.0}, {t: 12.3}, {t: 15.8}] : k === 3 ? [{t: len - 1.3, door: true}] : []));
  low([[E0, S], [E0, AS + 1.4], [12.4, AS], [X0, AS], [X0, XS]], (_len, k) => (k === 2 ? [{t: 2.2}, {t: 5.6}, {t: 9.0, door: true}, {t: 12.3}, {t: 16.0}] : []));

  // --- west building: canal side -------------------------------------------------------------------------------------------------------------------
  // The range runs 7.3 degrees off the east building; corners from the BAG ring.
  gable(front([5.2, 13.75], [-4.1, 12.75]), {piers: 1.25});
  const five = {w: 1.35, lights: 1, hoods: false} as const, nE = front([-3.55, 10.3], [-18.2, 8.45]), nW = front([-36.6, 6.2], [-51.1, 4.3]);
  range(nE, bayRow(5, nE.len, 0.2), five); range(nW, bayRow(5, nW.len, 0.2), five); pipe(nE, 0.3); pipe(nW, 0.3);
  for (const f of [front([-4.1, 12.75], [-3.55, 10.3]), front([-18.2, 8.45], [-18.6, 13.2]), front([-37.2, 10.85], [-36.6, 6.2])]) range(f, f.len > 4 ? [f.len / 2] : [], {w: 1.2, hoods: false});
  {
    const f = front([-18.6, 13.2], [-37.2, 10.85]), Lm = f.len, w = 6.2;
    const rows = [3.1, Lm / 2 - 1.7, Lm / 2 + 1.7, Lm - 3.1]; range(f, rows, five);
    for (const [lo, hi] of [[0, w], [Lm - w, Lm]]) for (const t of [lo + 0.65, hi - 0.65]) pier(f, t, 1.3);
  }
  // north end of the Oude Turfmarkt block
  { const f = front([-51.6, 6.75], [-60.5, 5.65]); range(f, [f.len / 2 - 1.3, f.len / 2 + 1.3], five); for (const t of [0.65, f.len - 0.65]) pier(f, t, 1.3); range(front([-51.1, 4.3], [-51.6, 6.75]), [], {}); }
  // the wall on the passage: bare brick over a white-plastered ground floor with two grey doors
  {
    const f = front([6.3, 3], [5.2, 13.75]), W = f.len; f.face(rect(0, W, 0, EAVE), [], 0, 'brick'); cornice(f, -0.52, W); f.box(0.1, W - 0.1, 0, 3.6, 0, 0.08, 'ochre');
    for (const [t, w] of [[2.2, 1.9], [7.4, 1.5]]) { f.box(t - w / 2, t + w / 2, 0.1, 2.5, 0.08, 0.14, 'concrete'); f.box(t - 0.02, t + 0.02, 0.1, 2.5, 0.14, 0.18, 'dark'); }
    string(f, 0, W, B2); f.band(0, W, 16.2, 16.36, 0.08, 'stone');
    for (const y of [6.8, 12.6]) for (const t of [2.4, 5.2, 8]) f.box(t - 0.04, t + 0.04, y, y + 0.8, 0, 0.09, 'dark');
  }

  // --- west building: Oude Turfmarkt ---------------------------------------------------------------------------------------------------------------
  {
    const f = front([-60.5, 5.65], [-52.4, -16.05]), W = f.len, q = W / 2 + 0.35, h0 = q - 2.45, h1 = q + 2.45, O = 0.25;
    range(f, [3.65, 6.85], {...five, to: h0}); range(f, [q + 5.1, q + 8.0], {...five, from: h1});
    const pairs = [F1, F2].map(y => [-0.98, 0.98].map(k => seg(q + k, 1.4, y))), door = round(q, 2.5, 0.2, 4.35), top = [round(q - 1.2, 0.75, 16.7, 18.9), round(q, 0.85, 16.7, 19.8), round(q + 1.2, 0.75, 16.7, 18.9)], y = 19.6;
    f.wall([[h0, 0], [h1, 0], [h1, y], [q, APEX + 0.3], [h0, y]], [door, ...pairs.flat(), ...top], 'brick', O); f.box(h0, h0 + 0.01, 0, y, 0, O, 'brick'); f.box(h1 - 0.01, h1, 0, y, 0, O, 'brick');
    pairs.flat().forEach(h => { sash(f, h, 'dark', O); f.hood(h, 'red', 0.24, 0.07, 0.02, O); });
    for (const p of pairs) f.column(q, O + 0.1, p[0].y0, p[0].y1 - 0.4, 0.14, 'stone', 8);
    for (const h of top) { f.glaze(h, {lights: 2, transoms: [17.6, 18.4], bar: 0.06}, O); f.hood(h, 'red', 0.2, 0.09, 0.03, O); }
    f.band(h0, h1, 16.4, 16.56, 0.14, 'stone', O); coping(f, h0 - 0.2, q, h1 + 0.2, y - 0.15, APEX + 0.3, O);
    stack(f, q, 0.7, O - 0.1, 22.7, 23.9); f.column(q, O - 0.1, 24.1, 25.6, 0.05, 'dark', 6); f.box(q - 0.35, q + 0.35, 24.9, 24.98, O - 0.14, O - 0.06, 'dark');
    // door 125: stone round arch, white lintel under a fanlight, two black leaves
    f.surround(door, 'stone', 0.38, 0.14, O); f.hood(door, 'red', 0.28, 0.07, 0.42, O); f.keystone(door, 'stone', 0.5, -0.05, 0.75, 0.3, O);
    f.glaze({...door, y0: 3.05}, {lights: 3, transoms: [], bar: 0.12}, O); f.face(outline({...door, y0: 3.05}), [outline({...door, w: door.w - 0.2, y0: 3.05, y1: door.y1 - 0.1, rise: door.w / 2 - 0.1})], O - 0.1, 'frame'); rose(f, q, 3.62, 0.34, 0.43, O - 0.24, 'dark');
    f.box(q - 1.25, q + 1.25, 2.9, 3.08, O - 0.24, O - 0.04, 'frame'); f.face(rect(q - 1.25, q + 1.25, 0.2, 2.9), [], O - 0.22, 'dark'); f.box(q - 0.06, q + 0.06, 0.2, 2.9, O - 0.22, O - 0.12, 'slate');
    for (const s of [-1, 1]) { for (const [a, z] of [[0.35, 0.8], [0.9, 1.15], [1.25, 2.7]]) f.box(q + s * 0.62 - 0.45, q + s * 0.62 + 0.45, a, z, O - 0.22, O - 0.16, 'slate'); f.box(q + s * 0.62 - 0.2, q + s * 0.62 + 0.2, 1.45, 2.5, O - 0.16, O - 0.11, 'glass'); }
    f.box(q - 1.5, q + 1.5, 0, 0.18, O, O + 0.6, 'stone');
    string(f, h0, h1, B1, O); belt(f, h0, h1, O);
    for (const s of [-1, 1]) { f.box(q + s * 1.0 - 0.72, q + s * 1.0 + 0.72, 5.5, 5.88, O, O + 0.1, 'stone'); }
    f.box(q - 0.24, q + 0.24, 5.0, 5.9, O, O + 0.34, 'stone');
    // buttresses either side of the centre, stepped at each course
    for (const s of [-1, 1]) {
      const t = s < 0 ? h0 : h1; f.box(t - 0.42, t + 0.42, 0, 11.4, 0, O + 0.5, 'brick'); for (const yb of [4.4, B1, B2 - 0.1]) f.box(t - 0.5, t + 0.5, yb - 0.12, yb + 0.14, 0, O + 0.62, 'stone');
      f.slab([[t - 0.42, 11.4], [t + 0.42, 11.4], [t, 12.2]], 0, O + 0.5, 'stone');
      const p = t - s * 0.02; f.box(p - 0.3, p + 0.3, 16.3, 17.0, 0, O + 0.42, 'stone'); f.box(p - 0.38, p + 0.38, 17.0, 20.2, 0, O + 0.32, 'brick'); f.box(p - 0.46, p + 0.46, 20.2, 20.5, -0.5, O + 0.42, 'stone'); f.box(p - 0.38, p + 0.38, EAVE, 20.2, -0.45, 0, 'brick'); new Front(b, f.at(p + 0.38, -0.45), f.at(p - 0.38, -0.45)).face(rect(0, 0.76, EAVE, 20.2), [], 0, 'brick');
    }
    for (const t of [0.7, W - 0.7]) pier(f, t, 1.4);
  }

  // --- west building: south ends and courtyard, plain bays ------------------------------------------------------------------------------------------
  const yard: [P2, P2, number][] = [[[-52.4, -16.05], [-44.7, -13], 2], [[-44.7, -13], [-46, -9.2], 1], [[-46, -9.2], [-30, -7.1], 5], [[-30, -7.1], [-28.4, -9.7], 0], [[-28.4, -9.7], [-23.2, -9.0], 1], [[-23.2, -9.0], [-22.2, -6.1], 0], [[-22.2, -6.1], [-11, -4.6], 3],
    [[-11, -4.6], [-9.5, -15.4], 3], [[-9.5, -15.4], [5.0, -13.6], 4], [[5.0, -13.6], [3.8, -3.2], 3], [[3.8, -3.2], [-1.4, -3.9], 1], [[-1.4, -3.9], [-2.1, 2.1], 2], [[-2.1, 2.1], [6.3, 3], 2]];
  yard.forEach(([a, e, n], i) => {
    // the cornice laps round outer corners only
    const outer = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > 0.05, last = i === yard.length - 1;
    const f = front(a, e); range(f, bayRow(n, f.len, n > 2 ? 0.3 : 0), {w: 1.35, hoods: false, plain: true, ends: [i && outer(yard[i - 1][0], a, e) ? 0.52 : 0, last || outer(a, e, yard[i + 1][1]) ? 0.52 : 0]});
  });

  // --- roofs ----------------------------------------------------------------------------------------------------------------------------------------
  let level = 0;
  /** Pitched roof over a wing whose ridge runs p -> q, `w` to either eave; each end hipped back by `h0`/`h1` or left upright (0). */
  const wing = (p: P2, q: P2, w: number | P2, ridge: number, hp: number, hq: number) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n: P2 = [-d[1], d[0]], [wl, wr] = typeof w === 'number' ? [w, w] : w, y = EAVE - 0.03 - 0.012 * level++;
    const at = (s: number, o: number, h: number): [number, number, number] => { const [x, z] = P([p[0] + d[0] * s + n[0] * o, p[1] + d[1] * s + n[1] * o]); return [x, h, z]; };
    const [A, B, C, D] = [at(0, wl, y), at(len, wl, y), at(len, -wr, y), at(0, -wr, y)], r0 = at(hp, 0, ridge), r1 = at(len - hq, 0, ridge);
    roof(b, [A, B, r1, r0], 'slate'); roof(b, [D, C, r1, r0], 'slate'); roof(b, [A, B, C, D], 'concrete');
    if (hp) roof(b, [A, D, r0], 'slate'); if (hq) roof(b, [B, C, r1], 'slate');
  };
  // eaves end on the top of the cornices
  const ow = -0.02, midN = (RN + S) / 2, IN = 0.42;
  wing([14.55, midN], [56.1, midN], (RN - S) / 2 + ow, 22.45, 0, 0);
  wing([56.1, PN - IN], [56.1, S - ow], 3.5 + ow, APEX, 0, 3.6); wing([14.55, PN - IN], [14.55, S - ow], 3.55 + ow, APEX, 0, 3.6);
  wing([(C0 + C1) / 2, CN - 0.1], [(C0 + C1) / 2, midN], (C1 - C0) / 2 + ow, 22.6, 4.5, 0); wing([(X0 + X1) / 2, XS - ow], [(X0 + X1) / 2, midN], (X1 - X0) / 2 + ow, 22.2, 3.5, 0);
  // west: the long range and its cross wings, in its own axes
  const dir: P2 = [0.9919, 0.127], nrm: P2 = [-0.127, 0.9919], along = (s: number, o: number): P2 => [-56.4 + dir[0] * s + nrm[0] * o, -4.7 + dir[1] * s + nrm[1] * o];
  /** Hipped roof on four given eave corners (a, b at one end, c, d at the other). */
  const hipped = (a: P2, b2: P2, c2: P2, d: P2, r0: P2, r1: P2, ridge: number) => {
    const y = EAVE - 0.03 - 0.012 * level++, at = (p: P2, h: number): [number, number, number] => { const [x, z] = P(p); return [x, h, z]; };
    const [A, B, C, D, R, Q] = [at(a, y), at(b2, y), at(c2, y), at(d, y), at(r0, ridge), at(r1, ridge)];
    roof(b, [A, B, R], 'slate'); roof(b, [B, C, Q, R], 'slate'); roof(b, [C, D, Q], 'slate'); roof(b, [D, A, R, Q], 'slate'); roof(b, [A, B, C, D], 'concrete');
  };
  wing(along(4.4, 1.25), along(57, 1.25), 6.98 + ow, 22.6, 0, 0);
  hipped([-51.5, 6.7], [-60.45, 5.6], [-52.4, -16], [-44.75, -13], [-54.7, 2.5], [-49.9, -10.6], 22.3);
  wing(along(30.4, 12.95), along(30.4, 1.25), 9.35 + ow, 22.3, 4.5, 0); wing(along(29.75, -8.5), along(29.75, 1.25), 2.65 + ow, 22.0, 2.4, 0);
  wing([0.6, 13.25 - IN], [1.75, 2.6], 4.68 + ow, APEX, 0, 3.4); hipped([-3, 9], [-3, 1.8], [6.25, 3], [5.6, 9.5], [0, 5.8], [2.4, 6.2], 22);
  hipped([-2.6, 7], [-12.6, 5.6], [-9.5, -15.35], [-0.2, -14.2], [-6.9, 2.5], [-5.4, -10.4], 22.2); hipped([-9.5, -15.35], [4.95, -13.6], [3.8, -3.25], [-11, -4.65], [-5.3, -9.7], [-0.4, -9.1], 22.15);
  {
    // saddle behind the gable on the Oude Turfmarkt
    const f = front([-60.5, 5.65], [-52.4, -16.05]), q = f.len / 2 + 0.35, at = (t: number, o: number, y: number): [number, number, number] => { const [x, z] = f.at(t, o); return [x, y, z]; };
    for (const s of [-1, 1]) { const t = q + s * 2.45; roof(b, [at(q, -0.15, APEX + 0.2), at(q, -4.3, APEX + 0.2), at(t, -4.3, 19.5), at(t, -0.15, 19.5)], 'slate'); const g = s < 0 ? new Front(b, f.at(t, -4.3), f.at(t, 0)) : new Front(b, f.at(t, 0), f.at(t, -4.3)); g.face(rect(0, 4.3, EAVE - 0.3, 19.55), [], 0, 'brick'); }
    new Front(b, f.at(q + 2.45, -4.3), f.at(q - 2.45, -4.3)).face([[0, EAVE], [4.9, EAVE], [4.9, 19.5], [2.45, APEX + 0.2], [0, 19.5]], [], 0, 'brick');
  }
}
