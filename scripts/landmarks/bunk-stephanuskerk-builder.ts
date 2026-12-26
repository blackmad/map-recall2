import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './bunk-stephanuskerk-footprints.json';

/**
 * Bunk, the hotel in the former St. Stephanuskerk on the Hagedoornplein (1923), with its rectory. A broad front block with corner buttresses
 * and a hipped roof stands out of the wide west gable; one great tiled roof, full of long skylights since 2019, runs back to a pointed choir.
 * Front, choir, sacristy and the rectory's street front are measured on panoramas laid flat, the rest is planned on the register and the
 * national height scan. Trees hide the rectory's south gable and the west side: their upper windows follow the street front.
 *
 * Axes: `u` northwards along the front, `v` westwards out of it; y = 0 is the pavement before the doors (0.95 m above NAP).
 */
const C = {brick: 'brick', house: 'red', tile: 'slate', white: 'white', stone: 'stone', glass: 'glass', dark: 'dark', gate: 'bronze', door: 'ochre', flat: 'concrete'} as const;
const MID = -0.1, HALF = 12.5, RIDGE = 20.3, EAVE = 7.55, SLOPE = (RIDGE - EAVE) / HALF, BACK = -44.9, GABLE = -8.1;
const rise = (d: number) => RIDGE - SLOPE * d;
const point = (t: number, w: number, y0: number, y1: number, r: number, seg = 8): Hole => ({t, w, y0, y1, rise: r, pointed: true, seg});

export function buildBunkStephanuskerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [122780, 489022], 280.1);
  const lid = (y: number, ...p: P2[]) => deck(b, p.map(q => at(...q)), y, C.flat);
  /** Sash with a fixed light above, sandstone blocks at its head and a brick sill. */
  const sash = (f: Front, h: Hole, lights = 2) => {
    f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights, transoms: [h.y0 + (h.y1 - h.y0) * 0.31, h.y0 + (h.y1 - h.y0) * 0.63], bar: 0.06, rail: true});
    f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0 + 0.02, -0.06, 0.08, C.brick);
    for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.06) - 0.1, h.t + s * (h.w / 2 + 0.06) + 0.1, h.y1 - 0.02, h.y1 + 0.25, -0.04, 0.05, C.stone);
  };
  const lancet = (f: Front, h: Hole) => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.35, h.y0 + (h.y1 - h.y0) * 0.68], bar: 0.05, rail: true});
  /** Low flat-roofed wall: a parapet edge over a row of dark slits. */
  const parapet = (f: Front, y: number, brick: Col, t0 = 0, t1 = f.len) => { f.dentils(t0, t1, y - 0.62, y - 0.38, 0.72, 0.26, 0.05, C.dark); f.prism(rect(t0, t1, y - 0.02, y + 0.12), -0.25, 0.06, brick); };
  /** Raking brick edge that stands above a roof, from (t0, y0) to (t1, y1). */
  const rake = (f: Front, [t0, y0]: P2, [t1, y1]: P2, c: Col, h = 0.45, deep = 0.4) => f.prism(t0 < t1 ? [[t0, y0], [t1, y1], [t1, y1 + h], [t0, y0 + h]] : [[t1, y1], [t0, y0], [t0, y0 + h], [t1, y1 + h]], -deep, 0.05, c);

  // ==== Front block
  const V = 0.5, W = 4.5, TOP = rise(W), front = wall([MID + W, V], [MID - W, V]);
  {
    const f = front, c = W, portal = point(c, 4.3, 0.05, 5.45, 2.7, 12), step = point(c, 3.3, 0.1, 4.85, 2.15, 12), door = opening(c - 0.95, c + 0.95, 0.16, 2.5), head = point(c, 1.9, 2.85, 4.4, 1.35, 10), louvre = point(c, 0.78, 13.2, 14.85, 0.6);
    f.wall(rect(0, 2 * W, 0, TOP), [portal, louvre], C.brick, 0, 0.35); f.hood(portal, C.brick, 0.3, 0.06);
    f.wall(outline(portal), [step], C.brick, -0.35, 0.35); f.wall(outline(step), [door, head], C.brick, -0.7, 0.2);
    f.glaze(door, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [2.05], bar: 0.07, rail: true}, -0.7);
    for (const s of [-1, 1]) solidBox(f, c + s * 1.28 - 0.28, c + s * 1.28 + 0.28, 0.02, 2.5, -0.68, -0.6, C.gate);
    f.glaze(head, {frame: C.white, glass: C.glass, depth: 0.14, lights: 1, bar: 0.08, rail: true}, -0.7);
    for (const s of [-1, 1]) for (const [q, y, l] of [[0.62, 3.35, 1.1], [-0.5, 3.95, 0.7]]) f.put(new T.BoxGeometry(0.07, l, 0.06).rotateZ(-s * q).translate(c + s * 0.3, y, -0.74), C.white);
    f.blind(louvre, C.dark, 0.3); f.box(c - 0.39, c + 0.39, 13.2, 13.95, -0.29, -0.12, C.flat); f.box(c - 0.5, c + 0.5, 13.06, 13.2, -0.05, 0.08, C.brick);
    f.band(0.85, 2 * W - 0.85, 7.62, 7.82, 0.1, C.brick); f.band(1, 2 * W - 1, 7.05, 7.4, 0.05, C.house);
    // cross of raised bricks
    for (const s of [-1, 1]) { f.put(new T.BoxGeometry(1.7, 0.09, 0.09).rotateZ(s * 0.75).translate(c, 10.6, 0.03), C.brick); f.put(new T.BoxGeometry(0.6, 0.09, 0.09).rotateZ(s * 0.6).translate(c + 1.2 * s, 10.7, 0.03), C.brick); }
    for (const [o, y] of [[0, 0.1], [-0.35, 0.16]]) solidBox(f, c - 1.6, c + 1.6, -0.02, y, -0.7, o + 0.3, C.stone);
  }
  const south = wall([MID - W, V], [MID - W, GABLE]), north = wall([MID + W, GABLE], [MID + W, V]);
  for (const [f, near] of [[south, 0], [north, north.len]] as const) {
    const m = near ? near - 4.2 : 4.2, pair = [-1, 1].map(s => point(m + s * 0.42, 0.56, 11.7, 13.5, 0.5)), way = near ? [] : [opening(1.85, 2.8, 0.05, 2.5)]; f.wall(rect(0, f.len, 0, TOP), [...pair, ...way], C.brick); way.forEach(h => { f.blind(h, C.gate, 0.22); f.box(h.t - 0.75, h.t + 0.75, 2.52, 2.8, -0.04, 0.05, C.stone); }); pair.forEach(h => { f.blind(h, C.dark, 0.2); f.box(h.t - 0.36, h.t + 0.36, 11.6, 11.7, -0.05, 0.07, C.brick); });
    f.band(near ? 0 : 0.75, near ? near - 0.75 : f.len, 7.62, 7.82, 0.08, C.brick);
  }
  const pier: P2[] = [[-0.02, 0], [0.66, 0], [0.66, 7.6], [0.48, 7.95], [0.48, 13.9], [0, 14.8]];
  front.run(pier, 0, 0.85, C.brick); front.run(pier, 2 * W - 0.85, 2 * W, C.brick); south.run(pier, 0, 0.75, C.brick); north.run(pier, north.len - 0.75, north.len, C.brick);
  {
    const g = 0.38, d = W + g, y = rise(d), a: P2 = [MID + d, V + g], z: P2 = [MID - d, V + g], hip = -4.4;
    sheet([[...a, y], [...z, y], [MID, hip, RIDGE]], C.tile, 0.16);
    for (const [s, p] of [[1, a], [-1, z]] as const) sheet([[...p, y], [MID, hip, RIDGE], [MID, GABLE, RIDGE], [MID + s * d, GABLE, y]], C.tile, 0.16);
    for (const [f, t0, t1] of [[front, -g, 2 * W + g], [south, 0, south.len], [north, 0, north.len]] as const) solidBox(f, t0, t1, y - 0.3, y - 0.12, 0, g - 0.04, C.dark);
    const [x, k] = at(MID, hip); b.add(new T.CylinderGeometry(0.04, 0.06, 1.7, 6), C.dark, x, RIDGE + 0.8, k);
    const f = wall([MID + 1, hip], [MID - 1, hip]); f.box(0.42, 1.58, RIDGE + 1.18, RIDGE + 1.26, -0.03, 0.04, C.dark); f.put(new T.TorusGeometry(0.24, 0.035, 5, 12).translate(1, RIDGE + 1.22, 0), C.dark); for (const s of [-1, 1]) f.put(new T.SphereGeometry(0.09, 6, 5).translate(1 + s * 0.6, RIDGE + 1.22, 0), C.dark);
  }

  // ==== West gable, with the round stair turret
  const nv = [MID + HALF, MID - HALF] as const;
  {
    const f = wall([nv[0], GABLE], [nv[1], GABLE]), c = HALF, k = W;
    for (const s of [-1, 1]) {
      const p = c + s * k, q = c + s * HALF, h = point(c + s * 8.1, 1.45, 0.05, 2.95, 1.05), ring: P2[] = s < 0 ? [[q, 0], [p, 0], [p, rise(k)], [q, EAVE]] : [[p, 0], [q, 0], [q, EAVE], [p, rise(k)]];
      f.wall(ring, [h], C.brick, 0, 0.35); f.blind(h, C.gate, 0.35); f.box(h.t - 0.05, h.t + 0.05, 0.05, 2.9, -0.36, -0.28, C.dark); f.hood(h, C.brick, 0.2, 0.05);
      rake(f, [c + s * 11.6, rise(11.6)], [p, rise(k)], C.brick); f.prism(s < 0 ? rect(q - 0.12, c - 11.55, EAVE, rise(11.6) + 0.45) : rect(c + 11.55, q + 0.12, EAVE, rise(11.6) + 0.45), -0.5, 0.08, C.brick);
    }
    const [x, z] = at(-5.65, -7.65), r = 1.35; b.add(new T.CylinderGeometry(r, r, 6, 14, 1, true), C.brick, x, 3, z); b.add(new T.ConeGeometry(r + 0.2, 2.5, 14), C.tile, x, 7.15, z);
  }

  // ==== Nave: buttresses, lancets, roof with its skylights
  const LEN = GABLE - BACK, FINS = [-12.85, -17.35, -21.8, -26.3, -30.8, -35.3], CROSS = -39.8, LOW = 4.5;
  for (const s of [-1, 1]) {
    const f = s < 0 ? wall([nv[1], GABLE], [nv[1], BACK]) : wall([nv[0], BACK], [nv[0], GABLE]), t = (v: number) => s < 0 ? GABLE - v : v - BACK;
    const bays = [GABLE, ...FINS, CROSS, BACK], holes = bays.slice(1).flatMap((v, i) => { const m = t((v + bays[i]) / 2), low = i > 2, n = i === 7 ? 0 : 3; return Array.from({length: n}, (_, k) => round(m + (k - 1) * 1.02, 0.6, low ? 5.05 : 3.1, 6.75)); });
    f.wall(rect(0, LEN, 0, EAVE), holes, C.brick, 0, 0.24); holes.forEach(h => lancet(f, h));
    sheet([[MID + s * HALF, GABLE, EAVE], [MID + s * HALF, BACK, EAVE], [MID, BACK, RIDGE], [MID, GABLE, RIDGE]], C.tile);
    solidBox(f, 0.05, LEN - 0.05, EAVE - 0.1, EAVE + 0.06, -0.05, 0.16, C.white);
    FINS.forEach((v, i) => {
      const y0 = i < 2 ? 0 : LOW - 0.05, prof: P2[] = [[-0.9, y0], [1.85, y0], [1.85, 7.35], [0.7, 8.85], [-0.9, 8.85]];
      f.run(prof, t(v) - 0.25, t(v) + 0.25, C.brick, true); if (i < 2) f.run([[1.8, 0], [2.7, 0], [2.7, 2.1], [1.8, 3.3]], t(v) - 0.25, t(v) + 0.25, C.brick);
    });
    // the wall across the roof before the choir, with a chimney on each shoulder
    f.run([[-7, 6], [-0.02, 6], [-0.02, LOW - 0.05], [1.85, LOW - 0.05], [1.85, 9.2], [0.9, 10.7], [0.1, 10.7], [0.1, 16.4], [-1.1, 16.4], [-1.1, 13.4], [-7, 13.4]], t(CROSS) - 0.4, t(CROSS) + 0.4, C.brick, true);
    solidBox(f, t(CROSS) - 0.47, t(CROSS) + 0.47, 16.05, 16.2, -1.17, 0.17, C.brick);
    // skylights lie a hand's breadth above the tiles
    const pane = (v: number, w: number, d0: number, d1: number) => { for (const [g, h, c] of [[0, 0.06, C.dark], [0.07, 0.13, C.glass]] as const) sheet([[MID + s * (d0 - g), v - w / 2 + g, rise(d0 - g) + h], [MID + s * (d0 - g), v + w / 2 - g, rise(d0 - g) + h], [MID + s * (d1 + g), v + w / 2 - g, rise(d1 + g) + h], [MID + s * (d1 + g), v - w / 2 + g, rise(d1 + g) + h]], c, 0.1); };
    bays.slice(1, 8).forEach((v, i) => { const m = (v + bays[i]) / 2; for (const k of [-1, 1]) pane(m + k * 0.95, 0.95, 10.9, 7.3); if (i) for (const k of [-1, 1]) pane(m + k * 0.95, 0.95, 5.9, 3.9); });
  }

  // ==== East gable and choir
  {
    const f = wall([nv[1], BACK], [nv[0], BACK]), c = HALF; f.face([[0, 0], [2 * HALF, 0], [2 * HALF, EAVE], [c, RIDGE], [0, EAVE]], [], 0, C.brick);
    for (const s of [-1, 1]) { rake(f, [c + s * 11.6, rise(11.6)], [c, RIDGE], C.brick); f.prism(s < 0 ? rect(-0.12, 0.95, EAVE, rise(11.6) + 0.45) : rect(2 * HALF - 0.95, 2 * HALF + 0.12, EAVE, rise(11.6) + 0.45), -0.5, 0.08, C.brick); }
    solidBox(f, c - 0.5, c + 0.5, RIDGE - 0.4, 21.7, -0.95, 0.1, C.brick); solidBox(f, c - 0.56, c + 0.56, 21.4, 21.55, -1.01, 0.16, C.brick);
  }
  const H = 12.3, PEAK = 17, K = -47.2, plan: P2[] = [[-5.1, BACK], [-5.1, -49.9], [0.1, -53], [5.4, -49.8], [5.4, BACK]];
  plan.slice(0, -1).forEach((p, i) => {
    const q = plan[i + 1], f = wall(p, q), m = f.len / 2, holes = i === 0 || i === 3 ? [-1, 0, 1].map(k => round(m + k * 0.95, 0.55, 8.2, 11)) : [];
    f.wall(rect(0, f.len, 0, H), holes, C.brick); holes.forEach(h => lancet(f, h)); solidBox(f, -0.04, f.len + 0.04, H - 0.28, H, -0.1, 0.18, C.white);
    sheet(i === 0 || i === 3 ? [[...p, H], [...q, H], ...(i === 0 ? [[0.1, K, PEAK], [0.1, BACK, PEAK]] : [[0.1, BACK, PEAK], [0.1, K, PEAK]]) as [number, number, number][]] : [[...p, H], [...q, H], [0.1, K, PEAK]], C.tile);
  });

  // ==== Side aisles under flat roofs
  const pairs = (n: number, L: number, y0: number, y1: number) => Array.from({length: n}, (_, i) => (i + 0.5) * L / n).flatMap(m => [-0.55, 0.55].map(k => opening(m + k - 0.4, m + k + 0.4, y0, y1)));
  const low = (a: P2, z: P2, y: number, holes: Hole[], brick: Col = C.brick, t1?: number) => { const f = wall(a, z); f.wall(rect(0, f.len, 0, y), holes, brick, 0, 0.16); holes.forEach(h => sash(f, h)); parapet(f, y, brick, 0, t1 ?? f.len); return f; };
  low([16.9, -21.6], [nv[0], -21.6], LOW, []); low([16.9, BACK], [16.9, -21.6], LOW, pairs(5, 23.3, 1.1, 2.6)); low([nv[0], BACK], [16.9, BACK], LOW, pairs(1, 4.5, 1.1, 2.6)); lid(LOW, [nv[0], -21.6], [16.9, -21.6], [16.9, BACK], [nv[0], BACK]);
  low([nv[1], -21.5], [-17.1, -21.5], LOW, []); low([-17.1, -21.5], [-17.1, -46.8], LOW, [...pairs(4, 18, 1.1, 2.6), opening(22.6, 23.05, 1.4, 2.7), opening(23.35, 23.8, 1.4, 2.7)]); low([-17.1, -46.8], [-14.2, -46.8], LOW, []);
  lid(LOW, [nv[1], -21.5], [-17.1, -21.5], [-17.1, -46.8], [-14.2, -46.8], [-14.2, BACK], [nv[1], BACK]);
  for (const [a, z, gate] of [[[-17.1, -40.1], [-20.4, -40.1], false], [[-20.4, -42.8], [-17.1, -42.8], true]] as [P2, P2, boolean][]) {
    const f = wall(a, z), h: Hole = {t: f.len / 2 - 0.1, w: 2.1, y0: 0.02, y1: 2.9, rise: 0.4}; f.wall(rect(0, f.len, 0, 3.75), gate ? [h] : [], C.brick); if (gate) { f.blind(h, C.dark, 0.2); f.hood(h, C.brick, 0.22, 0.05); } f.prism(rect(0, f.len, 3.73, 3.87), -0.25, 0.06, C.brick);
  }
  lid(3.75, [-17.1, -40.1], [-20.4, -40.1], [-20.4, -42.8], [-17.1, -42.8]);

  // ==== Sacristy: a tiled roof between choir and aisle, a slanting wall before it
  {
    const S0 = -49.2, R = -47.3, a = -14.2, z = -5.1, g = wall([a, BACK], [a, S0]), t = BACK - R, ring: P2[] = [[0, 0], [g.len, 0], [g.len, 5], [t, 8.7], [0, 6.3]], pair = [opening(2.6, 3.05, 1.4, 2.7), opening(3.3, 3.75, 1.4, 2.7)];
    g.wall(ring, pair, C.brick, 0, 0.16); pair.forEach(h => sash(g, h)); rake(g, [g.len, 5], [t, 8.7], C.brick, 0.25, 0.3); rake(g, [t, 8.7], [0, 6.3], C.brick, 0.25, 0.3);
    const f = wall([a, S0], [z, S0]); f.patch(0, f.len, 3.4, 5, 0, C.brick); solidBox(f, 0, f.len, 4.82, 5, -0.1, 0.16, C.white);
    sheet([[a, S0, 5], [z, S0, 5], [z, R, 8.7], [a, R, 8.7]], C.tile); sheet([[a, BACK, 6.3], [a, R, 8.7], [z, R, 8.7], [z, BACK, 6.3]], C.tile);
    const d = wall([a, S0], [z, -54.8]), win = [opening(4.4, 5.2, 1.4, 2.7), opening(5.55, 6.35, 1.4, 2.7)], gate = point(9.2, 1.9, 0.02, 2.85, 1.2);
    d.wall(rect(0, d.len, 0, 3.55), [...win, gate], C.brick, 0, 0.2); win.forEach(h => sash(d, h, 1)); d.blind(gate, C.gate, 0.2); d.box(9.16, 9.24, 0.05, 2.75, -0.21, -0.14, C.dark); d.hood(gate, C.brick, 0.25, 0.05); parapet(d, 3.55, C.brick);
    const e = wall([z, -54.8], [-3, -51.25]); e.wall(rect(0, e.len, 0, 3.55), [], C.brick); parapet(e, 3.55, C.brick); lid(3.55, [a, S0], [z, -54.8], [-3, -51.25], [z, -49.9], [z, S0]);
  }

  // ==== Rectory
  const N = -20.4, S = -35.6, RW = -30.85, RE = -40, RR = -35.3, TOPR = 17.3, EW = 11.9, EE = 10.7, grid = (ts: number[], w: number, ys: P2[]) => ys.flatMap(([y0, y1]) => ts.map(t => opening(t - w / 2, t + w / 2, y0, y1)));
  const FL: P2[] = [[1.35, 2.95], [4.35, 5.9], [8.4, 9.8]];
  {
    const w = wall([N, RW], [S, RW]), hw = grid([1.2, 2.4, 7.4, 8.6, 12.6, 13.8], 0.9, FL); hw.splice(0, 2); w.wall(rect(0, w.len, 0, EW), hw, C.house, 0, 0.18); hw.forEach(h => sash(w, h)); solidBox(w, 0, w.len, EW - 0.2, EW, -0.05, 0.2, C.white);
    const e = wall([S, RE], [N, RE]), up = [opening(1, 1.95, 5, 6.9), ...grid([5.9, 7.1], 0.85, [[8.5, 9.75]]), opening(1.05, 1.9, 8.5, 9.75), opening(11, 11.35, 8.5, 9.4)]; e.wall([[0, 0], [e.len, 0], [e.len, EE], [0, EE]], up, C.house, 0, 0.18);
    up.forEach((h, i) => i === 4 ? e.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights: 1, rail: true}) : sash(e, h)); solidBox(e, 0, e.len, EE - 0.2, EE, -0.05, 0.2, C.white);
    sheet([[N, RW, EW], [S, RW, EW], [S, RR, TOPR], [N, RR, TOPR]], C.tile); sheet([[S, RE, EE], [N, RE, EE], [N, RR, TOPR], [S, RR, TOPR]], C.tile);
    for (const [f, seen] of [[wall([S, RW], [S, RE]), true], [wall([N, RE], [N, RW]), false]] as const) {
      const L = f.len, r = seen ? RW - RR : L - (RW - RR), [yl, yr] = seen ? [EW, EE] : [EE, EW], win = seen ? [...grid([1.9, 7], 0.9, [FL[0], FL[1], [8.2, 9.6]]), ...grid([3.9, 5], 0.8, [[11.7, 13]])] : [...grid([6.9], 0.8, [[8.4, 9.6]]), opening(4.3, 5.1, 12, 13.2)];
      f.wall([[0, 0], [L, 0], [L, yr], [r, TOPR], [0, yl]], win, C.house, 0, 0.18); win.forEach(h => sash(f, h));
      rake(f, [0, yl], [r, TOPR], C.house, 0.35); rake(f, [r, TOPR], [L, yr], C.house, 0.35); solidBox(f, r - 0.45, r + 0.45, TOPR - 0.3, 18.2, -0.9, 0.08, C.house);
      if (!seen) { solidBox(f, 1.2, 2.2, 11, 17.7, -0.9, 0.1, C.house); solidBox(f, 1.14, 2.26, 17.4, 17.55, -0.96, 0.16, C.house); }
    }
    // dormers: a wide one over the street front, two small ones towards the park
    const dormer = (f: Front, t0: number, w: number, y0: number, y1: number, eave: number, slope: number, lights: number) => {
      const o = (eave - y0 + 0.2) / slope - 0.02, d = f.sub([t0, o], [t0 + w, o]), h = opening(0.12, w - 0.12, y0 + 0.1, y1 - 0.15), deep = (y1 - y0 + 0.2) / slope;
      d.wall(rect(0, w, y0 - 0.2, y1), [h], C.stone, 0, 0.1); d.glaze(h, {frame: C.white, glass: C.glass, depth: 0.1, lights, transoms: [y0 + (y1 - y0) * 0.57], bar: 0.07, rail: true});
      d.tris([[0, y0 - 0.2, 0], [0, y1, 0], [0, y1, -deep]], C.stone); d.tris([[w, y0 - 0.2, 0], [w, y1, -deep], [w, y1, 0]], C.stone); solidBox(d, -0.1, w + 0.1, y1 - 0.02, y1 + 0.1, -deep, 0.14, C.flat);
    };
    dormer(e, 5.2, 2.6, 11.5, 13, EE, (TOPR - EE) / (RR - RE), 4); for (const t of [4.2, 10.2]) dormer(w, t, 1.15, 12.7, 14.2, EW, (TOPR - EW) / (RW - RR), 2);
  }
  // porch and the crenellated wing on the slant of the street
  const Q: P2 = [-32.95, -41.6], X: P2 = [-23.3, -47.5], Y: P2 = [N, -42.8];
  {
    const p = wall([S, RE], Q), arch = point(p.len / 2 + 0.1, 2.35, 0.05, 3.6, 1.65, 12), door = opening(arch.t - 0.5, arch.t + 0.5, 0.4, 2.6); p.wall(rect(0, p.len, 0, 4.75), [arch], C.house, 0, 1); p.hood(arch, C.house, 0.3, 0.05);
    p.wall(outline(arch), [door], C.house, -1, 0.12); p.blind(door, C.door, 0.12, -1); p.surround(door, C.white, 0.08, 0.05, -1); solidBox(p, arch.t - 1.17, arch.t + 1.17, -0.02, 0.2, -1, 0.1, C.stone); solidBox(p, arch.t - 1.17, arch.t + 1.17, 0, 0.4, -1, -0.45, C.stone);
    parapet(p, 4.75, C.house); lid(4.75, [S, RE], Q, [Q[0], RE]);
    const T1 = 6.95, f = wall(Q, X), s = -3.1, H1 = grid([5.4, 7.78, 8.85, 9.98, 12.18, 13.35].map(t => t + s), 0.86, [FL[0]]), H2 = grid([5.4, 8.33, 9.43, 12.18, 13.33].map(t => t + s), 0.86, [FL[1]]);
    f.wall(rect(0, f.len, 0, T1), [...H1, ...H2], C.house, 0, 0.18); [...H1, ...H2].forEach(h => sash(f, h, 3)); parapet(f, T1, C.house); f.box(0.15, 0.25, 0, 6.6, 0.04, 0.14, C.dark);
    const e = wall(X, Y), door2 = opening(2, 3, 0.02, 2.2), small = [opening(3.7, 4.05, 1.35, 2.1), opening(4.6, 4.95, 1.35, 2.1), opening(3.4, 3.8, 4.6, 5.4)]; e.wall(rect(0, e.len, 0, T1), [door2, ...small], C.house, 0, 0.16); e.blind(door2, C.gate, 0.14); small.forEach(h => e.glaze(h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 1, rail: true})); parapet(e, T1, C.house);
    const n = wall(Y, [N, RE]); n.patch(0, n.len, 0, T1, 0, C.house); parapet(n, T1, C.house); const w = wall([Q[0], RE], Q); w.patch(0, w.len, 4.7, T1, 0, C.house); parapet(w, T1, C.house); lid(T1, Q, X, Y, [N, RE], [Q[0], RE]);
  }
  { const a = -26.1, v = -28.1, h = pairs(1, 5.7, 1.2, 2.7); low([N, v], [a, v], LOW, h, C.house); low([N, RW], [N, v], LOW, [], C.house); low([a, v], [a, RW], LOW, [], C.house); lid(LOW, [N, v], [a, v], [a, RW], [N, RW]); }
}
