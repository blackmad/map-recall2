import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {opening, outline, rect, round, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './ruigoord-church-footprints.json';

/**
 * Church of Ruigoord (Sint-Gertrudiskerk, 1894): a brown brick hall of six bays under one steep slate roof, with buttresses, paired arched
 * windows in shallow niches, a small stepped cross gable to the west and a slim front tower with clocks and a slate spire. South, west and east
 * sides are measured on panoramas of 2020 laid flat, plan on the register, roof and tower on the national height scan. The north gable is seen
 * only at an angle between trees, so the places of its windows are approximate; the caravan, benches and tables around the church are left out.
 *
 * Axes: `u` eastwards across the church, `v` northwards along it, y = 0 is the gravel before the porch (1.2 m below NAP).
 */
const C = {brick: 'brick', ring: 'greyBrick', bond: 'sandstone', stone: 'stone', wood: 'concrete', glass: 'glass', dark: 'dark', tile: 'slate', metal: 'pink', door: 'bronze', red: 'red', grey: 'green', gold: 'gold', trace: 'white'} as const;
const W = -5.1, E = 6.16, S = -9.23, N = 16.04, M = (W + E) / 2, HALF = M - W, EAVE = 7.9, RID = 13.5, K = (RID - EAVE) / HALF, TW = 1.2;

export function buildRuigoordChurch(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [111566.625, 491571.39], 8.1);
  const line = (d: number) => RID - K * Math.abs(d);
  const circle = (t: number, y: number, r: number, n = 16) => Array.from({length: n}, (_, k): P2 => [t + r * Math.cos(k * 2 * Math.PI / n), y + r * Math.sin(k * 2 * Math.PI / n)]);
  const leaded = (f: Front, h: Hole, lights: number, step: number, o = 0) => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights, bar: 0.05, rail: true, transoms: Array.from({length: Math.floor((h.y1 - (h.rise ?? 0) - h.y0 - 0.1) / step)}, (_, k) => h.y0 + (k + 1) * step)}, o);
  const sill = (f: Front, t: number, w: number, y: number) => f.box(t - w / 2, t + w / 2, y - 0.16, y + 0.04, 0, 0.09, C.ring);
  /** Two arched lights in one shallow arched niche; the wall itself carries the niche as a hole 0.1 m deep. */
  const pair = (f: Front, n: Hole, w: number, y0: number, y1: number, step: number) => {
    const ls = [-1, 1].map(s => round(n.t + s * n.w * 0.245, w, y0, y1));
    f.face(outline(n), ls.map(h => outline(h)), -0.1, C.brick);
    for (const h of ls) { f.rim(outline(h), -0.3, -0.1, C.brick, true); leaded(f, h, 1, step, -0.1); }
    f.hood(n, C.ring, 0.2, 0.045); sill(f, n.t, n.w + 0.24, n.y0);
  };
  /** A buttress with one step halfway and a sloping cap. */
  const buttress = (f: Front, m: number, w = 0.44) => {
    const a = m - w / 2, z = m + w / 2;
    f.run([[0, 0], [0.45, 0], [0.45, 4.5], [0.36, 4.66], [0.36, 7.15], [0, 7.6]], a, z, C.brick); f.run([[0.3, 4.5], [0.5, 4.5], [0.5, 4.58], [0.3, 4.76]], a - 0.04, z + 0.04, C.ring); f.box(a - 0.04, z + 0.04, 7.05, 7.17, 0, 0.41, C.ring);
  };
  /** Stone coping along a slope, over the wall and the roof edge behind it. */
  const coping = (f: Front, a: P2, z: P2) => { const [p, q] = a[0] < z[0] ? [a, z] : [z, a]; f.prism([[p[0], p[1] - 0.02], [q[0], q[1] - 0.02], [q[0], q[1] + 0.2], [p[0], p[1] + 0.2]], -0.42, 0.13, C.stone); };
  const shoulder = (f: Front, left: boolean) => { const a = left ? -0.3 : f.len - 0.42, z = left ? 0.42 : f.len + 0.3; solidBox(f, a, z, 7.5, 8.12, -0.45, 0.1, C.brick); solidBox(f, a - 0.05, z + 0.05, 8.12, 8.24, -0.5, 0.15, C.stone); };

  // ==== Long sides
  const mids = [-7, -2.82, 1.3, 5.45, 9.4, 13.6];
  for (const west of [true, false]) {
    const f = west ? wall([W, N], [W, S]) : wall([E, S], [E, N]), L = f.len, t = (v: number) => west ? N - v : v - S;
    const holes = (west ? mids : mids.slice(0, 5)).map(v => round(t(v === 9.4 && !west ? 9.15 : v), 1.36, 3.12, 6.8)), blind = (i: number) => i === 0 || i === 5;
    const doors = west ? [5.45, 1.3].map(v => opening(t(v) - 0.67, t(v) + 0.67, 0.42, 2.72)) : [opening(t(-8.3) - 0.42, t(-8.3) + 0.42, 0.14, 2.6)];
    const c = t(9.37), G = 1.95, body: P2[] = west ? [[0, 0], [L, 0], [L, EAVE], [c + G, EAVE], [c + G, 9.05], [c, 11.2], [c - G, 9.05], [c - G, EAVE], [0, EAVE]] : rect(0, L, 0, EAVE);
    const slits = west ? [round(c, 0.72, 8.35, 9.95), opening(c - 0.86, c - 0.64, 8.45, 9.6), opening(c + 0.64, c + 0.86, 8.45, 9.6)] : [];
    const niches = [...holes, ...slits], cut = [...niches.map(h => outline(h)), ...doors.map(h => outline(h))];
    f.face(body, cut, 0, C.brick); niches.forEach(h => f.rim(outline(h), -0.1, 0, C.brick, true)); doors.forEach(h => f.rim(outline(h), -0.2, 0, C.brick, true));
    holes.forEach((h, i) => { if (blind(i)) { f.blind(h, C.bond, 0.1); f.hood(h, C.ring, 0.2, 0.045); sill(f, h.t, 1.6, h.y0); } else { pair(f, h, 0.47, 3.3, 6.05, 0.5); } });
    slits.forEach((h, i) => f.blind(h, i ? C.ring : C.brick, 0.1));
    for (const h of doors) {
      f.blind(h, west ? C.grey : C.red, 0.2); if (west) f.box(h.t - 0.02, h.t + 0.02, h.y0 + 0.05, h.y1 - 0.05, -0.2, -0.155, C.dark);
      f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y1, h.y1 + 0.16, 0, 0.05, C.ring); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0 - 0.14, h.y0 - 0.04, -0.2, 0.12, C.stone);
    }
    for (const v of west ? [-9.02, -4.9, -0.75, 3.37, 7.54, 11.42, 15.82] : [-9.01, -4.85, -0.72, 3.43, 7.55]) buttress(f, t(v), v === 11.42 ? 0.9 : 0.44);
    if (!west) f.box(0.5, t(-8.8), 2.86, 2.95, 0, 0.05, C.ring);
    if (!west) for (const [p, q] of [[-7.8, -5.1], [-4.6, -0.97], [-0.47, 3.18], [3.68, 7.3], [7.8, 10.4]]) f.box(t(p), t(q), 2.76, 2.88, 0, 0.055, C.ring);
    // white gutter, broken off at the cross gable
    for (const [p, q] of west ? [[0.45, c - G - 0.05], [c + G + 0.05, L - 0.45]] : [[0.45, L - 0.45]]) solidBox(f, p, q, EAVE - 0.24, EAVE - 0.02, -0.05, 0.42, C.wood);
    for (const v of west ? [15.45, 7.05, -1.2] : [-8.6, 7.95]) f.box(t(v) - 0.05, t(v) + 0.05, 0.3, EAVE - 0.26, 0.02, 0.12, C.dark);
    const s = west ? -1 : 1, U = (d: number) => M + s * d; for (const [p, q, d] of west ? [[S + 0.05, 9.37 - G - 0.05, HALF + 0.3], [9.37 - G - 0.05, 9.37 + G + 0.05, HALF - 0.05], [9.37 + G + 0.05, N - 0.05, HALF + 0.3]] : [[S + 0.05, N - 0.05, HALF + 0.3]]) sheet([[U(d), p, line(d)], [U(d), q, line(d)], [U(0), q, RID], [U(0), p, RID]], C.tile, 0.1);
    // small triangular roof lights, each with a pin
    for (const v of west ? [12.75, 5.2, -2] : [-3.7, 3.7]) {
      const d = 3.35, y = line(d) - 0.02, g = west ? wall([U(d), v + 1], [U(d), v - 1]) : wall([U(d), v - 1], [U(d), v + 1]);
      g.prism([[0.42, y], [1.58, y], [1, y + 0.8]], -0.85, 0, C.tile); g.slab([[0.5, y + 0.03], [1.5, y + 0.03], [1.5, y + 0.12], [1, y + 0.7], [0.5, y + 0.12]], 0, 0.05, C.wood); g.disc(1, y + 0.3, 0.13, 0.095, C.ring, 8); g.box(0.98, 1.02, y + 0.7, y + 1.25, -0.04, 0, C.metal);
    }
    if (west) {
      // cross gable: cheeks, its own little roof, coping, pedestal and iron cross
      const back = (y: number) => HALF - (RID - y) / K;
      for (const e of [-1, 1]) {
        const x = c + e * G; f.tris(e < 0 ? [[x, EAVE, -0.01], [x, 9.05, -0.01], [x, 9.05, -back(9.05)]] : [[x, EAVE, -0.01], [x, 9.05, -back(9.05)], [x, 9.05, -0.01]], C.brick);
        const v = 9.37 - e * G; sheet([[W + 0.02, v - e * 0.02, 9.07], [W + back(9.07) + 0.2, v - e * 0.02, 9.07], [W + back(11.12) + 0.2, 9.37, 11.12], [W + 0.02, 9.37, 11.12]], C.tile, 0.06);
        coping(f, [x - e * 0.3, 9.38], [c, 11.2]); solidBox(f, Math.min(x - e * 0.42, x + e * 0.12), Math.max(x - e * 0.42, x + e * 0.12), 8.75, 9.3, -0.45, 0.09, C.brick); solidBox(f, Math.min(x - e * 0.46, x + e * 0.17), Math.max(x - e * 0.46, x + e * 0.17), 9.3, 9.4, -0.5, 0.15, C.stone);
      }
      solidBox(f, c - 0.19, c + 0.19, 11.1, 11.72, -0.42, 0.08, C.brick); solidBox(f, c - 0.25, c + 0.25, 11.72, 11.83, -0.48, 0.14, C.stone); f.box(c - 0.02, c + 0.02, 11.83, 12.75, -0.19, -0.15, C.dark); f.box(c - 0.2, c + 0.2, 12.36, 12.4, -0.19, -0.15, C.dark);
    } else { const p = at(U(3.6), -2.9); b.add(new T.CylinderGeometry(0.1, 0.1, 3.3, 8), C.metal, p[0], 11.4, p[1]); b.add(new T.CylinderGeometry(0.17, 0.17, 0.12, 8), C.metal, p[0], 13.12, p[1]); }
  }

  // ==== South front, two halves beside the tower, under a stepped arcade
  for (const e of [-1, 1]) {
    const f = e < 0 ? wall([W, S], [M - TW, S]) : wall([M + TW, S], [E, S]), L = f.len, t = (d: number) => e < 0 ? HALF - d : d - TW, ring = (r: P2[]) => { const q = r.map(([d, y]): P2 => [t(d), y]); return e < 0 ? q : q.reverse(); };
    const tall = round(t(2.6), 1.02, 6.15, 8.7), low = [round(t(4.08), 1.2, 2.85, 4.72), round(t(2.36), 1.2, 2.85, 4.72)];
    f.wall(ring([[HALF, 0], [TW, 0], [TW, line(TW)], [HALF, EAVE]]), [tall], C.brick, 0, 0.24);
    // the wall's own sheet carries only the tall window; the niches stand in a skin 0.1 m proud of it up to the string course
    f.slab(ring([[HALF - 0.44, 0], [TW, 0], [TW, 5.72], [HALF - 0.44, 5.72]]), 0, 0.1, C.brick, low.map(h => outline(h)));
    for (const h of low) {
      for (const s of [-1, 1]) { const q = round(h.t + s * 0.29, 0.4, 3, 4.12); f.face(outline(q), [], 0.045, C.glass); f.slab(outline(q, 0.03), 0, 0.09, C.dark, [outline({...q, w: 0.34, rise: 0.17, y0: 3.05, y1: 4.08})]); for (let k = 1; k < 4; k++) f.box(q.t - 0.17, q.t + 0.17, 3.02 + k * 0.25, 3.05 + k * 0.25, 0.045, 0.09, C.dark); }
      f.hood(h, C.ring, 0.19, 0.045, 0, 0.1); f.box(h.t - 0.72, h.t + 0.72, 2.68, 2.87, 0.1, 0.19, C.ring);
    }
    f.box(Math.min(t(HALF - 0.44), t(TW)), Math.max(t(HALF - 0.44), t(TW)), 5.72, 5.84, 0, 0.15, C.ring); f.box(Math.min(t(HALF - 0.44), t(1.8)), Math.max(t(HALF - 0.44), t(1.8)), 1.1, 1.22, 0.1, 0.15, C.ring);
    leaded(f, tall, 3, 0.42); f.hood(tall, C.ring, 0.2, 0.045); sill(f, tall.t, 1.24, tall.y0);
    const D0 = 5.12, n = 7, p = (D0 - TW) / n, low2: P2[] = [];
    for (let i = 0; i < n; i++) { const a = D0 - i * p, r = (p - 0.13) / 2, m = a - 0.13 - r, y = line(m) - 0.62, foot = y - 0.42; low2.push([a, foot], [a - 0.13, foot], ...Array.from({length: 7}, (_, k): P2 => [m + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)])); }
    f.slab(ring([...low2, [TW, line(TW) - 0.03], [D0, line(D0) - 0.03]]), 0, 0.1, C.brick);
    coping(f, [t(5.2), line(5.2)], [t(TW), line(TW)]); shoulder(f, e < 0); buttress(f, t(HALF - 0.22));
  }

  // ==== North gable
  {
    const f = wall([E, N], [W, N]), L = f.len, m = L / 2, side = [m - 3.55, m + 3.55], hs = [round(m, 1.05, 4.3, 8.2), ...side.flatMap(t => [-0.3, 0.3].map(e => round(t + e, 0.46, 4.9, 6.9))), ...[...side, m - 1.7, m + 1.7].map(t => round(t, 0.95, 1.3, 3.1))];
    f.wall([[0, 0], [L, 0], [L, EAVE], [m, RID], [0, EAVE]], hs, C.brick, 0, 0.24); hs.forEach(h => { leaded(f, h, h.w > 1 ? 3 : h.w > 0.6 ? 2 : 1, 0.45); f.hood(h, C.ring, h.w > 0.6 ? 0.2 : 0.06, 0.045); }); sill(f, m, 1.3, 4.3); for (const t of side) sill(f, t, 1.3, 4.9);
    coping(f, [0.45, line(HALF - 0.45)], [m, RID]); coping(f, [m, RID], [L - 0.45, line(HALF - 0.45)]); shoulder(f, true); shoulder(f, false); buttress(f, 0.22); buttress(f, L - 0.22);
    solidBox(f, m - 0.28, m + 0.28, RID - 0.1, RID + 0.7, -0.44, 0.16, C.brick); solidBox(f, m - 0.34, m + 0.34, RID + 0.7, RID + 0.82, -0.5, 0.22, C.stone);
  }

  // ==== Tower
  const V0 = -9.62, V1 = -7.22, TOP = 16.55, a: P2 = [M - TW, V0], z: P2 = [M + TW, V0], y: P2 = [M + TW, V1], x: P2 = [M - TW, V1];
  [wall(a, z), wall(z, y), wall(y, x), wall(x, a)].forEach((f, i) => {
    const m = TW, front = i === 0, win = round(m, 1.24, 7.5, 10.6), bells = (i === 2 ? [] : [-1, 1]).map(s => round(m + s * 0.33, 0.44, 12.95, 14.35)), foot = front ? 0 : 11.2, eye = circle(m, 15.25, 0.62, 18);
    const body: P2[] = i === 1 ? [[0, 0], [0.4, 0], [0.4, foot], [2 * TW, foot], [2 * TW, TOP], [0, TOP]] : i === 3 ? [[0, foot], [2 * TW - 0.4, foot], [2 * TW - 0.4, 0], [2 * TW, 0], [2 * TW, TOP], [0, TOP]] : rect(0, 2 * TW, foot, TOP);
    f.face(body, [...bells.map(h => outline(h)), eye, ...(front ? [outline(win)] : [])], 0, C.brick);
    for (const h of bells) { f.rim(outline(h), -0.22, 0, C.brick, true); f.blind(h, C.dark, 0.22); for (let k = 0; k < 4; k++) f.run([[-0.2, 13.1 + k * 0.27], [-0.02, 13 + k * 0.27], [-0.02, 13.03 + k * 0.27], [-0.2, 13.19 + k * 0.27]], h.t - 0.2, h.t + 0.2, C.wood, true); }
    if (i !== 2) f.box(m - 0.66, m + 0.66, 12.8, 12.93, 0, 0.08, C.ring);
    f.rim(eye, -0.12, 0, C.brick, true); f.face(eye, [], -0.12, C.ring); f.slab(circle(m, 15.25, 0.52, 18), -0.12, -0.06, C.dark);
    for (let k = 0; k < 12; k++) { const q = k * Math.PI / 6, c = (r: number, w: number): P2 => [m + r * Math.sin(q) + w * Math.cos(q), 15.25 + r * Math.cos(q) - w * Math.sin(q)]; f.face([c(0.36, -0.03), c(0.36, 0.03), c(0.49, 0.03), c(0.49, -0.03)], [], -0.015, C.gold); }
    f.face([[m - 0.02, 15.24], [m + 0.03, 15.22], [m - 0.13, 15.58], [m - 0.17, 15.56]], [], -0.01, C.gold); f.face([[m, 15.21], [m + 0.42, 15.33], [m + 0.41, 15.37], [m, 15.27]], [], -0.005, C.gold);
    // bracketed cornice that carries the spire
    f.dentils(0.02, 2 * TW - 0.02, TOP - 0.3, TOP, 0.3, 0.55, 0.1, C.brick); [[TOP, TOP + 0.3, 0.12], [TOP + 0.3, TOP + 0.6, 0.2], [TOP + 0.6, TOP + 0.85, 0.3]].forEach(([p, q, o], k) => solidBox(f, -o, 2 * TW + o, p, q, -0.3, o, k === 2 ? C.stone : C.brick));
    if (front) {
      for (const s of [-1, 1]) f.box(m + s * 0.98 - 0.22, m + s * 0.98 + 0.22, 7.42, 11.45, 0, 0.1, C.brick);
      f.rim(outline(win), -0.3, 0, C.brick, true); f.glaze(win, {frame: C.trace, glass: C.glass, depth: 0.28, lights: 2, bar: 0.08, oculus: true, rail: true}); f.hood(win, C.ring, 0.18, 0.06);
      f.box(-0.03, 2 * TW + 0.03, 7.26, 7.42, 0, 0.13, C.ring); f.box(0, 2 * TW, 6.82, 6.92, 0, 0.06, C.ring); f.box(-0.02, 2 * TW + 0.02, 11.75, 11.87, 0, 0.09, C.ring); f.box(-0.02, 2 * TW + 0.02, 12.08, 12.18, 0, 0.09, C.ring);
    } else if (i !== 2) f.box(-0.02, 2 * TW + 0.02, 12.62, 12.72, 0, 0.09, C.ring);
  });
  {
    // spire: a flared square foot that turns into eight sides
    const c: P2 = [M, (V0 + V1) / 2], H = TW + 0.36, Y = TOP + 0.85, Y1 = Y + 0.62, A = 24.4, sq: P2[] = [[-H, -H], [H, -H], [H, H], [-H, H]].map(([u, v]): P2 => [c[0] + u, c[1] + v]);
    const oct = Array.from({length: 8}, (_, k): P2 => { const g = (k * 45 - 112.5) * Math.PI / 180, r = 0.95 / Math.cos(Math.PI / 8); return [c[0] + r * Math.cos(g), c[1] + r * Math.sin(g)]; });
    sq.forEach((p, i) => { const j = (i + 1) % 4, o0 = oct[2 * i], o1 = oct[2 * i + 1], o2 = oct[(2 * i + 2) % 8]; sheet([[...p, Y], [...sq[j], Y], [...o1, Y1], [...o0, Y1]], C.tile); sheet([[...sq[j], Y], [...o2, Y1], [...o1, Y1]], C.tile); });
    oct.forEach((p, k) => sheet([[...p, Y1], [...oct[(k + 1) % 8], Y1], [...c, A]], C.tile));
    const q = at(...c); b.add(new T.CylinderGeometry(0.02, 0.04, 1.5, 6), C.dark, q[0], A + 0.6, q[1]); b.add(new T.SphereGeometry(0.11, 8, 6), C.gold, q[0], A + 0.05, q[1]);
    for (const [p, r] of [[a, z], [z, y], [y, x], [x, a]]) { const f = wall(p, r), o = -TW + 0.86; f.prism([[TW - 0.24, 19.1], [TW + 0.24, 19.1], [TW + 0.24, 19.75], [TW, 20.2], [TW - 0.24, 19.75]], o - 0.5, o, C.wood); f.face(rect(TW - 0.14, TW + 0.14, 19.2, 19.72), [], o + 0.045, C.dark); f.box(TW - 0.02, TW + 0.02, 19.2, 19.72, o + 0.045, o + 0.09, C.wood); }
  }

  // ==== Gabled porch
  {
    const P = 1.46, F = -10.08, f = wall([M - P, F], [M + P, F]), m = P, door = round(m, 2.02, 0.5, 4.36), roof = (d: number) => 6.15 - Math.abs(d) * 1.0;
    f.wall([[0, 0], [2 * P, 0], [2 * P, roof(P)], [m, 6.15], [0, roof(P)]], [door], C.brick, 0, 0.4);
    f.face(rect(m - 1.01, m + 1.01, 0.5, 3.4), [], -0.36, C.door); f.face(outline({...door, y0: 3.4}), [], -0.36, C.glass); f.box(m - 1.01, m + 1.01, 3.35, 3.5, -0.38, -0.2, C.stone); f.box(m - 0.015, m + 0.015, 0.52, 3.35, -0.36, -0.3, C.dark);
    for (const s of [-1, 1]) {
      f.box(m + s * 0.34 - 0.04, m + s * 0.34 + 0.04, 3.5, 4.12, -0.36, -0.28, C.stone); for (const h of [1.05, 2.75]) f.box(m + s * 0.55 - 0.4, m + s * 0.55 + 0.4, h, h + 0.07, -0.36, -0.3, C.dark); for (const h of [1.05, 2.75]) f.slab(circle(m + s * 0.62, h + 0.035, 0.26, 10), -0.36, -0.31, C.dark, [circle(m + s * 0.62, h + 0.035, 0.2, 10)]);
      const g = s < 0 ? 0 : 2 * P - 0.36; f.box(g, g + 0.36, 0, 4.2, 0, 0.13, C.brick); f.box(g - 0.03, g + 0.39, 4.2, 4.38, 0, 0.2, C.ring); f.box(g - 0.03, g + 0.39, 2.72, 2.84, 0.13, 0.17, C.ring); f.box(g - 0.05, g + 0.41, 0, 0.95, 0.13, 0.2, C.brick);
      const side = s < 0 ? wall([M - P, S], [M - P, F]) : wall([M + P, F], [M + P, S]); side.face(rect(0, side.len, 0, roof(P)), [], 0, C.brick);
      const o = [s * (P + 0.12), 0], pts = [[o[0], roof(P + 0.12)], [0, 6.15], [0, 6.33], [o[0], roof(P + 0.12) + 0.18]].map(([d, h]): P2 => [m + d, h]); f.prism(s < 0 ? pts : pts.reverse(), F - V0, 0.12, C.stone);
    }
    f.hood(door, C.ring, 0.24, 0.06); f.slab(circle(m, 5.16, 0.36), 0, 0.07, C.stone); f.slab(circle(m, 5.16, 0.26, 4), 0.07, 0.11, C.ring);
    f.prism([[m - 0.22, 6.2], [m + 0.22, 6.2], [m + 0.08, 6.5], [m - 0.08, 6.5]], -0.2, 0.14, C.stone); f.box(m - 0.05, m + 0.05, 6.5, 6.98, -0.08, 0.02, C.stone); f.box(m - 0.18, m + 0.18, 6.68, 6.78, -0.08, 0.02, C.stone);
    [[1.4, 0.95, 0.16], [1.2, 0.62, 0.32], [1.05, 0.3, 0.44]].forEach(([w, o, h]) => solidBox(f, m - w, m + w, 0, h, -0.36, o, C.stone));
  }
}
