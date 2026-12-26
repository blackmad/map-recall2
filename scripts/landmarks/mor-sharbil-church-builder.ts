import * as T from 'three';
import type {BuildingTools, MaterialName} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, round, solidBox, type Front, type Hole, type P2, type P3} from './masonry-front-kit';
import source from './mor-sharbil-church-footprints.json';

/**
 * Mor Sharbil, the Syriac Orthodox church on Burgemeester Vening Meineszlaan, built in 1958 as a Roman Catholic church with its presbytery: a fortress-like block of
 * yellow brick with a dark stone cornice, three arched doors on a raised forecourt, an open corner porch under an eight-sided concrete bell lantern, and
 * a tiled hall rising from the middle. The brown presbytery stands north of it, joined by low passages. Plan from the register; roofs, eaves and
 * cornices from the national height scan; fronts from panoramas of March 2021 laid flat. The garden sides cannot be seen from a street: the small
 * paired windows of the church and the window rhythm of the presbytery are carried round them.
 *
 * Axes: u along the south wall from its west corner, v north; y = 0 is the pavement (0.7 m below NAP).
 */
const C = {brick: 'brick', house: 'greyBrick', stone: 'stone', lintel: 'concrete', tiles: 'slate', flat: 'pink', door: 'bronze', white: 'white', dark: 'dark', glass: 'glass', iron: 'ochre'} as const;
const ORIGIN: [number, number] = [116888.799, 488503.789], TOP = 6.85;

export function buildMorSharbilChurch(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, ORIGIN, -1.13);
  const arc = (c: P2, r: number, a0: number, a1: number, n: number): P2[] => Array.from({length: n + 1}, (_, i): P2 => { const a = a0 + (a1 - a0) * i / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
  const sides = (ring: P2[], draw: (f: Front, i: number) => void) => ring.forEach((p, i) => draw(wall(p, ring[(i + 1) % ring.length]), i));
  const cornice = (f: Front, y0: number, y1: number, out = 0.16) => solidBox(f, -0.02, f.len + 0.02, y0, y1, -0.1, out, C.stone);
  /** Four roof planes from an eaves rectangle to a ridge (or a point), with a soffit back to the wall. */
  const hipped = ([u0, v0, u1, v1]: number[], eave: number, r0: P2, r1: P2, ridge: number, inset = 0.45) => {
    const P = ([u, v]: P2, y: number): P3 => [u, v, y], sw = P([u0, v0], eave), se = P([u1, v0], eave), ne = P([u1, v1], eave), nw = P([u0, v1], eave), a = P(r0, ridge), z = P(r1, ridge), along = r0[0] !== r1[0], point = r0[0] === r1[0] && r0[1] === r1[1];
    if (point) for (const [p, q] of [[sw, se], [se, ne], [ne, nw], [nw, sw]]) sheet([p, q, a], C.tiles, 0.14);
    else if (along) { sheet([sw, se, z, a], C.tiles, 0.14); sheet([se, ne, z], C.tiles, 0.14); sheet([ne, nw, a, z], C.tiles, 0.14); sheet([nw, sw, a], C.tiles, 0.14); }
    else { sheet([sw, se, a], C.tiles, 0.14); sheet([se, ne, z, a], C.tiles, 0.14); sheet([ne, nw, z], C.tiles, 0.14); sheet([nw, sw, a, z], C.tiles, 0.14); }
    sides([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], f => solidBox(f, 0, f.len, eave - 0.16, eave - 0.02, -inset, 0.05, C.iron));
  };
  const cross = (p: P2, y: number, h: number) => { const f = wall([p[0], p[1] + 0.5], [p[0], p[1] - 0.5]); f.box(0.46, 0.54, y, y + h, -0.04, 0.04, C.iron); f.box(0.5 - h * 0.28, 0.5 + h * 0.28, y + h * 0.58, y + h * 0.58 + 0.08, -0.04, 0.04, C.iron); };
  /** Two slits under one concrete lintel. */
  const slit = (t: number): Hole[] => [opening(t - 0.86, t - 0.26, 4.2, 4.62), opening(t + 0.26, t + 0.86, 4.2, 4.62)];
  const dressSlits = (f: Front, ts: number[]) => ts.forEach(t => { slit(t).forEach(h => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 1, bar: 0.05, rail: true})); f.box(t - 0.98, t + 0.98, 4.62, 4.9, -0.02, 0.05, C.lintel); f.box(t - 0.98, t + 0.98, 4.02, 4.2, -0.02, 0.07, C.lintel); });

  // ==== Low church block with its two round turrets on the east side
  const T1 = arc([33.85, 4.64], 2.25, -Math.PI / 2, Math.PI / 2, 8), T2 = arc([33.85, 20.95], 2.25, -Math.PI / 2, Math.PI / 2, 8);
  const block: P2[] = [[0, 0], [22.7, 0], [22.7, -2.35], [33.85, -2.35], ...T1, ...T2, [33.85, 25.6], [0, 25.6]];
  sides(block, (f, i) => {
    const L = f.len, west = i === block.length - 1, south = i === 0, wing = i === 2, north = i === block.length - 2, east = !west && !south && !wing && !north && L > 5;
    if (!west) {
      const ts = south ? [3, 12.4, 17, 21.45] : wing ? [3.1, 9.2] : north ? [2.3, 5.2, 8, 12.2, 15.4, 18.6].filter(t => t > 9 && t < 20) : east ? [2.9, L / 2, L - 2.9] : [], door: Hole[] = wing ? [opening(7.5, 8.5, 0.3, 2.9)] : [];
      f.wall(rect(0, L, 0, TOP), [...ts.flatMap(slit), ...door], C.brick, 0, 0.24); dressSlits(f, ts); cornice(f, 5.9, 6.2);
      door.forEach(h => { f.blind(h, C.door, 0.2); f.box(6.95, 9.05, 2.9, 3.4, -0.02, 0.05, C.lintel); f.box(7.35, 8.65, 0.1, 0.3, -0.05, 0.3, C.stone); }); return;
    }
    // The west front: three arched niches with studded doors
    const mids = [4.8, 12.8, 20.5], niche = mids.map(t => round(t, 2, 0.42, 4.4)); f.wall(rect(0, L, 0, TOP), niche, C.brick, 0, 0.55); cornice(f, 5.9, 6.2);
    niche.forEach((h, k) => {
      const t = mids[k], y = 3.42, lights = [-0.5, 0, 0.5].map(x => round(t + x, 0.32, y, y + (x ? 0.55 : 0.72))), door = opening(t - 0.84, t + 0.84, 0.5, 2.92); f.wall([[t - 1, 0.42], [t + 1, 0.42], [t + 1, 3.4], ...Array.from({length: 11}, (_, j): P2 => [t + Math.cos(Math.PI * j / 10), 3.4 + Math.sin(Math.PI * j / 10)]), [t - 1, 3.4]], [door, ...lights], C.brick, -0.55, 0.12);
      f.blind(door, C.door, 0.1, -0.55); f.box(t - 0.015, t + 0.015, 0.52, 2.9, -0.66, -0.63, C.door); f.box(t - 0.98, t + 0.98, 2.95, 3.32, -0.57, -0.44, C.lintel);
      for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) f.box(t + s * (0.22 + c * 0.22) - 0.06, t + s * (0.22 + c * 0.22) + 0.06, 0.72 + r * 0.44, 0.84 + r * 0.44, -0.66, -0.61, C.door);
      lights.forEach(l => f.blind(l, C.white, 0.08, -0.55));
      f.hood(h, C.house, 0.3, 0.045); f.box(t - 0.98, t + 0.98, 0.3, 0.49, -0.55, 0.03, C.stone);
    });
    for (const t of [2.15, 7.5, 18, 23.3]) f.box(t - 0.07, t + 0.07, 5.1, 5.55, -0.02, 0.02, C.iron);
    for (const t of [0.7, 2.75, 6.8, 8.7, 10.7, 14.9, 16.9, 18.7, 22.7, 24.7]) { f.box(t - 0.03, t + 0.03, 4.25, 4.72, -0.02, 0.025, C.house); f.box(t - 0.22, t + 0.22, 4.46, 4.52, -0.02, 0.03, C.house); }
    // Raised ends and the two carved panels in the parapet
    for (const [t0, t1, y1] of [[0, 1.2, 7.35], [L - 1.4, L, 7.35], [2.55, 6, 7.1], [L - 5.4, L - 2, 7.1]]) solidBox(f, t0, t1, TOP - 0.05, y1, -0.7, 0, C.brick);
    for (const t of [4.8, 21.9]) { solidBox(f, t - 1.3, t + 1.3, 6.24, 7.3, -0.6, 0.12, C.stone); f.box(t - 0.95, t + 0.95, 6.42, 7.12, 0.1, 0.17, C.lintel); }
  });
  deck(b, block.map(p => at(...p)), TOP - 0.03, C.flat);

  // ==== Raised forecourt with three steps and its stone bollards
  {
    const f = wall([0, 24.2], [0, 0.6]); [[4.3, 0.4], [4.65, 0.27], [5, 0.14]].forEach(([o, y], k) => solidBox(f, -k * 0.35, f.len + k * 0.35, 0, y, 0.02, o, C.stone));
    for (const t of [2.4, 9, 15, 21.2]) { const [x, z] = at(-3.9, 24.2 - t); b.add(new T.CylinderGeometry(0.24, 0.27, 0.75, 10), C.stone, x, 0.77, z); b.add(new T.SphereGeometry(0.22, 10, 6), C.stone, x, 1.2, z); }
  }

  // ==== Hall
  {
    const h = [4.75, 6.8, 30, 18.65], ring: P2[] = [[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]]; sides(ring, f => f.wall(rect(0, f.len, TOP - 0.1, 10.55), [], C.brick));
    hipped([3.85, 5.9, 30.9, 19.55], 10.6, [9.6, 12.72], [25.15, 12.72], 14.95, 0.95); cross([9.75, 12.72], 14.85, 1.05); cross([25, 12.72], 14.85, 1.05);
    for (const s of [0, 1]) { const f = s ? wall([h[2], h[3]], [h[0], h[3]]) : wall([h[0], h[1]], [h[2], h[1]]); for (const t of [2, 12.6, 23.2]) f.box(t - 0.05, t + 0.05, TOP, 10.4, -0.02, 0.09, C.iron); }
  }

  // ==== Open porch with the bell lantern
  {
    const Q: P2[] = [[4.1, 0.02], [4.1, -4.7], [9.2, -4.7], [9.2, 0.02]];
    [0, 1, 2].forEach(i => {
      const f = wall(Q[i], Q[i + 1]), h = round(f.len / 2, 1.62, 0.05, 4.7), inner = wall(Q[i + 1], Q[i]); f.wall(rect(0, f.len, 0, TOP + 0.05), [h], C.brick, 0, 0.42); f.hood(h, C.house, 0.3, 0.045); cornice(f, 5.9, 6.22, 0.2);
      inner.face(rect(0.42, f.len - 0.42, 0, 5.6), [Array.from({length: 13}, (_, j): P2 => [f.len / 2 + 0.81 * Math.cos(Math.PI * j / 12), 3.89 + 0.81 * Math.sin(Math.PI * j / 12)]).concat([[f.len / 2 - 0.81, 0.05], [f.len / 2 + 0.81, 0.05]])], 0.42, C.brick);
      if (i < 2) { const t = f.len / 2; for (let k = -4; k <= 4; k++) f.box(t + k * 0.19 - 0.018, t + k * 0.19 + 0.018, 0.12, 3.35 - Math.abs(k) * 0.1, -0.22, -0.18, C.white); for (const y of [0.3, 1.75, 2.8]) f.box(t - 0.8, t + 0.8, y, y + 0.05, -0.23, -0.17, C.white); }
    });
    deck(b, Q.map(p => at(...p)), TOP + 0.02, C.flat); deck(b, Q.map(p => at(...p)), 0.12, C.stone); sheet([[4.45, 0, 5.6], [8.85, 0, 5.6], [8.85, -4.35, 5.6], [4.45, -4.35, 5.6]], C.lintel, 0.1);
    const c: P2 = [6.65, -2.35], ring = (r: number) => arc(c, r, Math.PI / 8, Math.PI * 17 / 8, 8).slice(0, 8), post = ring(1.42), eave = ring(1.85), y0 = TOP, y1 = 9.35;
    post.forEach((p, i) => { const q = post[(i + 1) % 8], f = wall(p, q), n = wall(post[(i + 7) % 8], p); for (const [g, t] of [[f, 0], [n, n.len - 0.17]] as [Front, number][]) solidBox(g, t, t + 0.17, y0 - 0.05, y1, -0.3, 0, C.lintel); solidBox(f, 0, f.len, y1 - 0.16, y1, -0.3, 0.02, C.lintel); });
    eave.forEach((p, i) => { const q = eave[(i + 1) % 8]; sheet([[...p, y1 + 0.17], [...q, y1 + 0.17], [...c, y1 + 0.62]], C.flat, 0.12); wall(p, q).box(0, 1.42, y1 - 0.02, y1 + 0.18, -0.1, 0.05, C.lintel); });
    sheet(eave.map((p): P3 => [...p, y1 + 0.03]), C.lintel, 0.04); const [x, z] = at(...c); b.add(new T.CylinderGeometry(0.16, 0.42, 0.6, 12), C.iron, x, 8.15, z); b.add(new T.CylinderGeometry(0.05, 0.05, 1, 6), C.iron, x, 8.9, z); b.add(new T.CylinderGeometry(0.06, 0.1, 0.3, 8), C.lintel, x, y1 + 0.72, z);
  }

  // ==== Low passages, the chapel tower and the sacristy north of the church
  const box = ([u0, v0, u1, v1]: number[], y0: number, y1: number, c: MaterialName, skip: string, draw?: (f: Front, side: string) => Hole[], roofed = true) => { const r: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; sides(r, (f, i) => { const s = 'SENW'[i]; if (!skip.includes(s)) f.wall(rect(0, f.len, y0, y1), draw?.(f, s) ?? [], c, 0, 0.18); }); if (roofed) deck(b, r.map(p => at(...p)), y1 - 0.03, C.flat); };
  const pane = (f: Front, h: Hole, transom?: number) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.14, lights: 1, transoms: transom ? [transom] : [], bar: 0.07, rail: true}); return h; };
  box([2.95, 25.55, 6.65, 29.9], 0, 3.5, C.house, 'NES', (f, s) => { if (s !== 'W') return []; const h = opening(2.2, 3.15, 0.08, 2.35); f.blind(h, C.door, 0.14); f.box(0, f.len, 3.2, 3.55, -0.02, 0.1, C.stone); return [h]; });
  box([5.8, 32.8, 13.2, 35.7], 0, 3.3, C.house, 'SW', (f, s) => s === 'N' ? [pane(f, opening(2, 3.2, 1.2, 2.5)), pane(f, opening(4.6, 5.8, 1.2, 2.5))] : []);
  box([5.8, 29.8, 6.7, 32.8], 0, 5.6, C.brick, 'NE'); box([6.6, 25.55, 13.2, 32.8], 0, 5.7, C.brick, 'S'); for (const f of [wall([13.2, 25.8], [13.2, 32.8]), wall([13.2, 32.8], [6.7, 32.8]), wall([6.6, 32.7], [6.6, 25.8])]) solidBox(f, 0.1, f.len - 0.1, 5.4, 5.75, -0.1, 0.12, C.stone);
  box([8, 28, 12.3, 32], 5.6, 8.5, C.brick, '', f => { const h = round(f.len / 2, 0.9, 6.5, 7.9); f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 1, bar: 0.06, rail: true}); return [h]; }, false); hipped([7.65, 27.65, 12.65, 32.35], 8.55, [10.15, 30], [10.15, 30], 9.75);
  box([23.9, 25.55, 33.8, 38.1], 0, 3.5, C.brick, 'S', (f, s) => (s === 'N' ? [2, 5, 8] : s === 'E' ? [2.5, 6.3, 10] : [3, 9]).map(t => pane(f, opening(t - 0.5, t + 0.5, 1.2, 2.6)))); sides([[23.9, 25.8], [33.8, 25.8], [33.8, 38.1], [23.9, 38.1]], (f, i) => { if (i) solidBox(f, 0, f.len, 3.3, 3.58, -0.1, 0.12, C.stone); });
  box([24.35, 28.4, 31.2, 35.6], 3.4, 6, C.brick, '', f => { const h = [0.3, 0.7].map(k => opening(f.len * k - 0.6, f.len * k + 0.6, 4.3, 5.2)); h.forEach(x => pane(f, x)); return h; }, false); hipped([23.95, 28, 31.6, 36], 6.05, [27.78, 32], [27.78, 32], 8.3);

  // ==== Presbytery: two storeys, a set-back attic under a tiled roof
  {
    const U0 = -5.2, U1 = 5.8, V0 = 29.9, V1 = 48.9, R: P2[] = [[U0, V0], [U1, V0], [U1, V1], [U0, V1]], dress = (f: Front, h: Hole, cill = true) => { f.box(h.t - h.w / 2 - 0.16, h.t + h.w / 2 + 0.16, h.y1, h.y1 + 0.26, -0.02, 0.045, C.lintel); if (cill) f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0, -0.02, 0.07, C.lintel); };
    sides(R, (f, i) => {
      const L = f.len, west = i === 3, ts = west ? [1.8, 4.3, 6.8, 9.4, 11.9, 14.5, 17] : i === 0 ? [1.5, 4.8, 6.8] : i === 1 ? [7.6, 10.4, 13.2, 16.4] : [2, 5.5, 9], door = west ? 11.9 : i === 0 ? 6.8 : -1, french = west ? [4.3, 14.5] : [];
      const low = ts.filter(t => t !== door).map(t => opening(t - (t === 4.3 && west ? 0.62 : 0.45), t + (t === 4.3 && west ? 0.62 : 0.45), 0.7, 2.75)), up = ts.map(t => opening(t - 0.45, t + 0.45, french.includes(t) ? 3.5 : 3.85, 5.3)), in0 = door > 0 ? [opening(door - 0.5, door + 0.5, 0.3, 2.65)] : [];
      f.wall(rect(0, L, 0, 6.38), [...low, ...up, ...in0], C.house, 0, 0.2); low.forEach(h => { pane(f, h, 1.55); dress(f, h); }); up.forEach(h => { pane(f, h, french.includes(h.t) ? undefined : 4.2); dress(f, h, h.t !== door || !west); }); cornice(f, 6.02, 6.3);
      in0.forEach(h => { f.blind(h, C.door, 0.18); for (const s of [-1, 1]) f.box(door + s * 0.63 - 0.13, door + s * 0.63 + 0.13, 0.05, 2.65, -0.02, 0.06, C.lintel); f.box(door - 0.8, door + 0.8, 2.65, west ? 3.3 : 2.95, -0.02, 0.08, C.lintel); f.box(door - 0.7, door + 0.7, 0.05, 0.3, -0.05, 0.4, C.stone); });
      french.forEach(t => { f.box(t - 0.47, t + 0.47, 4.2, 4.25, 0.05, 0.09, C.iron); f.box(t - 0.47, t + 0.47, 3.55, 3.59, 0.05, 0.09, C.iron); for (let k = -4; k <= 4; k++) f.box(t + k * 0.112 - 0.012, t + k * 0.112 + 0.012, 3.55, 4.22, -0.02, 0.08, C.iron); });
    });
    deck(b, R.map(p => at(...p)), 6.38, C.flat);
    const A = [-4.75, 32.4, 1.5, 46.8]; sides([[A[0], A[1]], [A[2], A[1]], [A[2], A[3]], [A[0], A[3]]], (f, i) => { const h = i === 3 ? [2.2, 7.2, 12.2].map(t => opening(t - 0.45, t + 0.45, 6.85, 7.4)) : []; f.wall(rect(0, f.len, 6.3, 7.95), h, C.house, 0, 0.16); h.forEach(x => pane(f, x)); });
    hipped([-5.15, 32, 1.9, 47.2], 8, [-1.62, 35.4], [-1.62, 43.8], 9.7); const f = wall([1.2, 34.2], [2.4, 34.2]); solidBox(f, 0, 1.2, 6.3, 10.6, -0.7, 0, C.house); f.box(-0.06, 1.26, 10.45, 10.68, -0.76, 0.06, C.lintel);
  }
}
