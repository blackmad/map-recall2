import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, roof, solidBox, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './augustinuskerk-nieuwendam-footprints.json';

/**
 * Sint-Augustinuskerk, Nieuwendammerdijk 227 (A. Tepe, 1888-1889): a brown brick cross church with its tower on the dike and its choir
 * towards the polder, which lies almost 3 m lower. The tower front is measured on panoramas laid flat on its wall (February and December
 * 2021, August 2024), the plan is the building register's, and eaves, ridges and the spire are read off the national height scan in the
 * church's own axes. Trees and gardens hide the long sides: windows there follow the monument register (four bays an aisle, a
 * five-sided choir) with sizes taken from the front.
 *
 * Building axes: `u` to the right seen from the dike, `v` away from it, metres; y = 0 is the dike in front of the door.
 */
const C = {brick: 'brick', trim: 'bronze', slate: 'slate', tile: 'copper', stone: 'stone', glass: 'glass', lead: 'frame', dark: 'dark', oak: 'green', iron: 'iron'} as const;
const MID = -0.15, FOOT = -2.8, EAVE = 10.4, RIDGE = 16.1, NAVE = 3.55, AISLE = 7.45;
const RD0: P2 = [124242.3, 489390.1], TURN = 14.6 * Math.PI / 180;

export function buildAugustinuskerkNieuwendam(_w: number, _d: number, tools: BuildingTools) {
  // the model stands on the polder: everything measured from the dike goes up by the height of the dike
  const b = {...tools, add: ((g, c, x = 0, y = 0, z = 0, a = 0) => tools.add(g, c, x, y - FOOT, z, a)) as BuildingTools['add']} as BuildingTools;
  const s = Math.sin(TURN), k = Math.cos(TURN);
  const N = (u: number, v: number): P2 => [RD0[0] + u * k + v * s - source.anchorRD[0], source.anchorRD[1] - (RD0[1] - u * s + v * k)];
  /** A wall between two (u,v) points, from the viewer's left. */
  const wall = (a: P2, z: P2) => new Front(b, N(...a), N(...z));
  const sheet = (pts: [number, number, number][], c: Col) => roof(b, pts.map(([u, v, y]) => { const p = N(u, v); return [p[0], y, p[1]]; }), c);
  const lancet = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1, rise: w * 0.95, pointed: true, seg: 8});
  const leaded = (f: Front, h: Hole, lights = 2, o = 0) => {
    const step = (h.y1 - h.y0) / 4;
    f.glaze(h, {frame: C.lead, glass: C.glass, depth: 0.2, lights, bar: 0.07, transoms: [1, 2].map(i => h.y0 + i * step), rail: true}, o);
    f.hood(h, C.trim, 0.2, 0.04, 0, o); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.14, h.y0 - 0.004, o, o + 0.09, C.stone);
  };
  /** A wall with pointed windows. */
  const nave = (f: Front, y0: number, y1: number, holes: Hole[], lights = 2) => { f.wall([[0, y0], [f.len, y0], [f.len, y1], [0, y1]], holes, C.brick, 0, 0.2); for (const h of holes) leaded(f, h, lights); };
  /** A stepped buttress: [height, how far out up to there], sloping back at every step. */
  const buttress = (f: Front, t: number, w: number, steps: [number, number][]) => {
    const p: P2[] = [[0, FOOT], [steps[0][1], FOOT]]; steps.forEach(([y, o], i) => { p.push([o, y], [steps[i + 1]?.[1] ?? 0, y + 0.45]); });
    f.run(p, t - w / 2, t + w / 2, C.brick); for (const [y, o] of steps) f.box(t - w / 2 - 0.03, t + w / 2 + 0.03, y - 0.09, y, 0, o + 0.05, C.stone);
  };
  /** A slate needle on a brick post. */
  const needle = (u: number, v: number, y0: number, y1: number, r: number, c: Col = C.slate) => { const p = N(u, v), g = new T.ConeGeometry(r, y1 - y0, 6); b.add(g, c, p[0], (y0 + y1) / 2, p[1]); };

  // ---- Tower
  const L = MID - 3.1, R = MID + 3.1, TOP = 22.4, D = 6.3, faces: [Front, number, boolean][] = [[wall([L, 0], [R, 0]), FOOT, true], [wall([R, 0], [R, D]), FOOT, true], [wall([L, D], [L, 0]), FOOT, true], [wall([R, D], [L, D]), 9, false]];
  for (const [f, y0, low] of faces) {
    const m = f.len / 2, recess = [-1.3, 1.3].map(q => lancet(m + q, 1.72, 15.4, 21.4)), louvre = [-1.3, 1.3].map(q => lancet(m + q, 1.12, 15.55, 20.85)), small = low ? [-1.32, 1.32].map(q => lancet(m + q, 0.76, 11.7, 13.95)) : [];
    const front = f === faces[0][0], porch: Hole = {t: m, w: 3.4, y0: 0.02, y1: 10.75, rise: 2.7, pointed: true, seg: 12};
    f.wall([[0, y0], [f.len, y0], [f.len, TOP], [0, TOP]], [...recess, ...small, ...(front ? [porch] : [])], C.brick, 0, 0.2);
    louvre.forEach((h, i) => {
      f.wall(outline(recess[i]), [h], C.trim, -0.2, 0.2);
      f.glaze(h, {frame: C.trim, glass: C.dark, depth: 0.2, lights: 2, bar: 0.09, transoms: [16.5, 17.5, 18.5, 19.4]}, -0.2);
      f.hood(recess[i], C.trim, 0.2, 0.04);
    });
    for (const h of small) leaded(f, h, 1);
    // corner strips and the strip between the bell openings
    for (const t of [0.36, f.len - 0.36]) f.box(t - 0.36, t + 0.36, 15.35, TOP - 0.5, 0, 0.07, C.brick);
    f.box(0, f.len, 15.12, 15.3, 0, 0.14, C.stone); if (low) f.box(0, f.len, 11.22, 11.42, 0, 0.16, C.stone);
    f.band(-0.1, f.len + 0.1, TOP - 0.45, TOP - 0.2, 0.12, C.trim); f.band(-0.2, f.len + 0.2, TOP - 0.2, TOP + 0.06, 0.24, C.brick);
    if (!front) continue;
    // the porch: door, brick panel and the great window share one tall pointed recess
    const door: Hole = {t: m, w: 2.24, y0: 0.05, y1: 3.75}, great: Hole = {t: m, w: 2.4, y0: 5.4, y1: 9.85, rise: 2.1, pointed: true, seg: 12};
    f.rim(outline(porch), -0.5, -0.2, C.trim, true); f.wall(outline(porch), [door, great], C.brick, -0.5, 0.2); f.hood(porch, C.trim, 0.32, 0.05);
    for (const q of [-1.52, 1.52]) f.box(m + q - 0.16, m + q + 0.16, 0.05, 8.1, -0.5, -0.34, C.trim);
    f.glaze(great, {frame: C.lead, glass: C.glass, depth: 0.2, lights: 3, bar: 0.08, transoms: [6.4, 7.45, 8.4], rail: true}, -0.5);
    f.box(m - 1.25, m + 1.25, 5.24, 5.39, -0.5, -0.32, C.stone); f.box(m - 1.25, m + 1.25, 3.78, 3.94, -0.5, -0.3, C.dark);
    for (const q of [-0.62, 0, 0.62]) f.box(m + q - 0.05, m + q + 0.05, 3.94, 5.24, -0.5, -0.42, C.trim);
    f.box(m - 1.12, m + 1.12, 0.05, 3.75, -0.8, -0.7, C.oak);
    for (const q of [-1, 1]) for (const y of [0.85, 2.85]) f.box(m + q * 0.62 - 0.42, m + q * 0.62 + 0.42, y, y + 0.09, -0.7, -0.67, C.stone);
    f.box(m - 0.015, m + 0.015, 0.05, 3.7, -0.7, -0.685, C.dark);
    for (const [t0, t1] of [[0, m - 1.75], [m + 1.75, f.len]]) { f.box(t0, t1, 0, 4, 0, 0.3, C.brick); f.box(t0, t1, 4, 4.14, 0, 0.34, C.stone); }
  }
  for (const f of [faces[1][0], faces[2][0]]) for (const t of [0.5, f.len - 0.5]) if ((f === faces[1][0]) === (t < 1)) buttress(f, t, 0.95, [[4.1, 0.62], [11.6, 0.42], [15.2, 0.2]]);

  // spire: a square skirt that turns into an octagon, then a tall needle
  const c = MID, cv = D / 2 - 0.05, E = 3.42, A = 1.62, y0 = TOP + 0.05, y1 = 24.5, tip = 39.4, t8 = A * Math.tan(Math.PI / 8);
  const sq: P2[] = [[c - E, cv - E], [c + E, cv - E], [c + E, cv + E], [c - E, cv + E]], oct: P2[] = [[-t8, -A], [t8, -A], [A, -t8], [A, t8], [t8, A], [-t8, A], [-A, t8], [-A, -t8]].map(([u, v]): P2 => [c + u, cv + v]);
  const P = (p: P2, y: number): [number, number, number] => [p[0], p[1], y];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sheet([P(sq[i], y0), P(sq[j], y0), P(oct[2 * i + 1], y1), P(oct[2 * i], y1)], C.slate); sheet([P(sq[j], y0), P(oct[(2 * i + 2) % 8], y1), P(oct[2 * i + 1], y1)], C.slate); }
  for (let i = 0; i < 8; i++) sheet([P(oct[i], y1), P(oct[(i + 1) % 8], y1), [c, cv, tip]], C.slate);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { needle(c + u * 1.7, cv + v * 1.7, 23.6, 26.1, 0.16); }
  const f0 = wall([c - 1, cv], [c + 1, cv]); f0.box(0.96, 1.04, 39.1, 41, -0.04, 0.04, C.iron); f0.box(0.62, 1.38, 40.2, 40.28, -0.03, 0.03, C.iron);
  // the open clock on the dike side
  const clock = wall([c - 1.2, 1], [c + 1.2, 1]); clock.put(new T.TorusGeometry(0.92, 0.12, 4, 20).translate(1.2, 25, 0), C.stone);
  clock.box(1.16, 1.24, 25, 25.75, -0.03, 0.03, C.stone); clock.box(1.2, 1.62, 24.96, 25.04, -0.03, 0.03, C.stone); for (const q of [-0.7, 0.7]) clock.box(1.2 + q - 0.04, 1.2 + q + 0.04, 23.5, 24.6, -0.7, 0, C.iron);

  // ---- Two low towers with tent roofs beside it
  for (const g of [-1, 1]) {
    const i = MID + g * 3.1, o = MID + g * AISLE, v0 = 1.8, v1 = 6.4, y = 8.6, f = g > 0 ? wall([i, v0], [o, v0]) : wall([o, v0], [i, v0]), side = g > 0 ? wall([o, v0], [o, v1]) : wall([o, v1], [o, v0]), back = g > 0 ? wall([o, v1], [i, v1]) : wall([i, v1], [o, v1]);
    nave(f, FOOT, y, [lancet(f.len / 2, 1.3, 4.25, 7.6)]); nave(side, FOOT, y, [lancet(side.len / 2, 1.3, 4.25, 7.6)]); solidBox(back, 0, back.len, 6.7, y, -0.2, 0, C.brick);
    for (const w of [f, side]) { w.box(0, w.len, 3.95, 4.09, 0, 0.1, C.stone); w.band(-0.08, w.len + 0.08, y - 0.3, y + 0.02, 0.12, C.trim); }
    const m: P2 = [(i + o) / 2, (v0 + v1) / 2], q: P2[] = [[i, v0 - 0.15], [o + g * 0.15, v0 - 0.15], [o + g * 0.15, v1], [i, v1]];
    q.forEach((p, n) => sheet([P(p, y), P(q[(n + 1) % 4], y), P(m, 11.7)], C.slate));
    buttress(f, g > 0 ? f.len - 0.42 : 0.42, 0.8, [[4, 0.7], [7, 0.4]]); buttress(side, g > 0 ? 0.42 : side.len - 0.42, 0.8, [[4, 0.7], [7, 0.4]]);
    needle(i + g * 0.45, v0 - 0.1, 8.5, 11.3, 0.36);
  }

  // ---- Nave with lean-to aisles, four bays
  const V0 = 6.3, V1 = 24.4, V2 = 31.2, EV = 37.2;
  for (const g of [-1, 1]) {
    const i = MID + g * NAVE, o = MID + g * AISLE, along = (u: number, a: number, z: number) => g > 0 ? wall([u, a], [u, z]) : wall([u, z], [u, a]);
    const f = along(o, V0, V1), at = (v: number) => g > 0 ? v - V0 : V1 - v;
    nave(f, FOOT, 6.9, [8.6, 13, 17.5, 22].map(v => lancet(at(v), 1.7, 1.5, 5.6))); f.band(0, f.len, 6.6, 6.92, 0.14, C.trim);
    for (const v of [10.8, 15.25, 19.75]) buttress(f, at(v), 0.6, [[1.3, 0.75], [5.2, 0.45]]);
    solidBox(along(i, V0, V1), 0, V1 - V0, 9.2, EAVE, -0.2, 0, C.brick);
    sheet([[o + g * 0.16, V0, 6.86], [o + g * 0.16, V1, 6.86], [i, V1, 9.35], [i, V0, 9.35]], C.tile);
    sheet([[i + g * 0.2, D, EAVE - 0.1], [i + g * 0.2, EV, EAVE - 0.1], [MID, EV, RIDGE], [MID, D, RIDGE]], C.tile); along(i, V0, V1).band(0, V1 - V0, EAVE - 0.3, EAVE - 0.06, 0.1, C.trim);

    // transept: two walls meet in a blunt point
    const tip0 = MID + g * 8.65, vm = (V1 + V2) / 2, pts: P2[] = [[i, V1], [o, V1], [tip0, vm], [o, V2], [i, V2]];
    const w = pts.slice(0, -1).map((p, n) => g > 0 ? wall(p, pts[n + 1]) : wall(pts[n + 1], p));
    solidBox(w[0], 0, w[0].len, 6.5, EAVE, -0.2, 0, C.brick); solidBox(w[3], 0, w[3].len, FOOT, EAVE, -0.2, 0, C.brick);
    for (const x of [w[1], w[2]]) { nave(x, FOOT, EAVE, [lancet(x.len / 2, 1.5, g < 0 && x === w[2] ? 3.7 : 3, 8.4)]); x.band(0, x.len, EAVE - 0.35, EAVE + 0.02, 0.14, C.trim); }
    buttress(g > 0 ? wall([tip0 - 0.06, vm - 0.5], [tip0 - 0.06, vm + 0.5]) : wall([tip0 + 0.06, vm + 0.5], [tip0 + 0.06, vm - 0.5]), 0.5, 0.7, [[3, 0.7], [8, 0.4]]);
    const hip: P2 = [MID + g * 5.2, vm], e = EAVE, n = [[i, V1], [o + g * 0.1, V1 - 0.12], [tip0 + g * 0.15, vm], [o + g * 0.1, V2 + 0.12], [i, V2]] as P2[];
    sheet([P(n[0], e), P(n[1], e), P(hip, RIDGE), [MID, vm, RIDGE]], C.tile); sheet([P(n[3], e), P(n[4], e), [MID, vm, RIDGE], P(hip, RIDGE)], C.tile);
    sheet([P(n[1], e), P(n[2], e), P(hip, RIDGE)], C.tile); sheet([P(n[2], e), P(n[3], e), P(hip, RIDGE)], C.tile);
    // chapel behind the transept
    const cv0 = V2, cv1 = 35.2, h = 7.6, cs = along(o - g * 0.15, cv0, cv1); nave(cs, FOOT, h, [lancet(cs.len / 2, 1.2, g < 0 ? 3.6 : 2.6, 6.2)]);
    const cb = g > 0 ? wall([o - g * 0.15, cv1], [i, cv1]) : wall([i, cv1], [o - g * 0.15, cv1]); nave(cb, FOOT, h, g > 0 ? [lancet(cb.len / 2, 1.2, 2.6, 6)] : []);
    const q: P2[] = [[i, cv0], [o, cv0], [o, cv1 + 0.12], [i, cv1 + 0.12]], ap: P2 = [(i + o) / 2, (cv0 + cv1) / 2]; q.forEach((p, m) => sheet([P(p, h), P(q[(m + 1) % 4], h), P(ap, 11.6)], C.tile));
    // choir side
    const ch = along(i, cv0, 38); solidBox(ch, g > 0 ? 0 : ch.len - 4, g > 0 ? 4 : ch.len, 7, EAVE, -0.2, 0, C.brick);
  }
  // nave gable behind the tower is hidden by it; the choir closes in five sides
  const apse: P2[] = [[MID + NAVE, 35.2], [MID + NAVE, 38], [MID + 1.5, 40.3], [MID - 1.5, 40.3], [MID - NAVE, 38], [MID - NAVE, 35.2]];
  apse.slice(0, -1).forEach((p, i) => {
    const q = apse[i + 1], f = wall(p, q); nave(f, FOOT, EAVE, i === 4 ? [] : [lancet(f.len / 2, 1.2, 3, 8.6)]); f.band(0, f.len, EAVE - 0.35, EAVE + 0.02, 0.14, C.trim);
    if (i > 0) buttress(f, 0.05, 0.6, [[3, 0.7], [8, 0.4]]);
    const out = ([u, v]: P2): P2 => [u + (u - MID) * 0.05, v + (v > 36 ? 0.15 : 0)];
    if (v5(i)) sheet([P(out(p), EAVE - 0.1), P(out(q), EAVE - 0.1), [MID, EV, RIDGE]], C.tile);
  });
  sheet([[MID + NAVE + 0.2, EV, EAVE - 0.1], P([MID + NAVE + 0.2, 38.1], EAVE - 0.1), [MID, EV, RIDGE]], C.tile); sheet([[MID - NAVE - 0.2, EV, EAVE - 0.1], P([MID - NAVE - 0.2, 38.1], EAVE - 0.1), [MID, EV, RIDGE]], C.tile);

  // ---- Low wings on the presbytery side: passage, sacristy. The passage has a window on the photo of the dike side (September 2025); the garden
  // side is behind trees on every photo, its windows are inferred from the sacristy's
  const domestic = (f: Front, ring: P2[], ts: number[], y0 = 0.6) => {
    const hs: Hole[] = ts.map(t => ({t, w: 1.1, y0, y1: y0 + 2.4})); f.wall(ring, hs, C.brick, 0, 0.2);
    for (const h of hs) f.glaze(h, {frame: C.lead, lights: 2, transoms: [y0 + 1.6], rail: true});
  };
  const box = (f: Front, y: number): P2[] => [[0, FOOT], [f.len, FOOT], [f.len, y], [0, y]];
  const flat = (u0: number, u1: number, a: number, z: number, y: number) => {
    const front = wall([u0, a], [u1, a]), side = wall([u0, z], [u0, a]), n = Math.round((z - a) / 3);
    domestic(front, box(front, y), a < 5 ? [front.len / 2] : []); domestic(side, box(side, y), Array.from({length: n}, (_, i) => side.len * (i + 0.5) / n)); solidBox(wall([u1, z], [u0, z]), 0, u1 - u0, FOOT, y, -0.2, 0, C.brick); sheet([[u0, a, y + 0.05], [u1, a, y + 0.05], [u1, z, y + 0.05], [u0, z, y + 0.05]], C.slate);
  };
  const link = MID - AISLE; flat(-10.1, link, 1.85, 10.8, 4); flat(-10, link - 0.3, 27.9, 35.2, 3.3);
  const sac: [number, number, number, number] = [-10, -4, 35.3, 41.7], ym = 8.8, ye = 5.6, um = -7;
  for (const [f, holes] of [[wall([sac[0], sac[3]], [sac[0], sac[2]]), 2], [wall([sac[1], sac[2] + 5], [sac[1], sac[3]]), 0]] as [Front, number][]) {
    domestic(f, box(f, ye), Array.from({length: holes}, (_, i) => f.len * (i + 0.5) / holes));
  }
  for (const [f, ts] of [[wall([sac[0], sac[2]], [sac[1], sac[2]]), []], [wall([sac[1], sac[3]], [sac[0], sac[3]]), [1.6, 4.4]]] as [Front, number[]][]) domestic(f, [[0, FOOT], [f.len, FOOT], [f.len, ye], [f.len / 2, ym], [0, ye]], ts);
  sheet([[sac[0] - 0.15, sac[2], ye - 0.1], [sac[0] - 0.15, sac[3], ye - 0.1], [um, sac[3], ym], [um, sac[2], ym]], C.tile); sheet([[sac[1] + 0.15, sac[2], ye - 0.1], [sac[1] + 0.15, sac[3], ye - 0.1], [um, sac[3], ym], [um, sac[2], ym]], C.tile);
}
/** The slanted and end walls of the choir carry the hip; its straight side bays do not. */
const v5 = (i: number) => i > 0 && i < 4;
