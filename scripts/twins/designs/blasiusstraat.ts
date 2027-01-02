/** Blasiusstraat 4 to 66 (1882-1893): eight designs that were each built several times. Measured on the straightened panoramas. */
import {FLUSH} from '../flush.ts';
import {ARCH, archPoints, FRAME, IRON, LEAF, PLINTH, PUI, rect, SASH, SILL, SLATE, WALL, WHITE, type Design, type House, type Pt} from '../house.ts';

const plinth = (h: House, y0: number, y1: number, gaps: Pt[]) => { let a = h.l; for (const [l, r] of [...gaps, [h.r, h.r] as Pt]) { if (l - a > 0.05) h.box(a, l, y0, y1, 0.05, PLINTH); a = r; } };

/** 14 to 20: striped brick, every arch with white ends and a carved white key. */
const T14 = [1.43, 3.2, 4.95];
const keyed: Design = {
  id: 'striped-keyed', from: 'Blasiusstraat 14', W: 6.1, base: 0.42, e: 13.95, deep: 11.5, tints: {brick: '#785f53', greyBrick: '#6b4f47'},
  draw: h => {
    for (const [sill, head] of [[4.65, 6.6], [7.65, 9.5], [10.5, 12.2]]) h.win(T14, 1.16, sill, head, {key: true, blocks: true, post: true, rail: true});
    h.stripes(T14, 1.24, [4.6, 5.92, 7.58, 8.86, 10.42, 11.62]);
    h.cornice(12.95, {blocks: [0.12, 0.6, 2.2, 4.1, 5.5, 5.98], dentils: 0.18}); h.dormer(3.15, 1.35, 15.35, {round: true}); h.pipe(0.12);
  },
  grounds: {
    home: h => { h.pane(1.9, 4.5, 1.05, 3.45, {cols: 2, bar: 2.7, tops: 2}); h.door(0.53, 1.27, 0.5, 3.45, {light: 0.72, arch: true}); h.door(5.05, 5.8, 0.5, 3.45, {light: 0.72, arch: true});
      for (const [t, w] of [[0.9, 0.74], [3.2, 2.6], [5.42, 0.75]]) { h.p.face([[t - w / 2, 3.46], [t + w / 2, 3.46], [t + w / 2 + 0.1, 3.8], [t - w / 2 - 0.1, 3.8]], [], 0.014, ARCH); for (const s of [-1, 1]) h.box(t + s * (w / 2 + 0.1) - 0.09, t + s * (w / 2 + 0.1) + 0.09, 3.42, 3.84, 0.04); h.box(t - 0.09, t + 0.09, 3.5, 3.98, 0.07); }
      h.stripes([0.9, 3.2, 5.42], 0.8, [2.6]); for (const x of [[1.27, 1.86], [4.54, 5.05]]) h.box(x[0], x[1], 1.0, 1.16, 0.035); plinth(h, 0, 0.62, [[0.53, 1.27], [5.05, 5.8]]); },
    pui: h => { h.zones = [[3.72, PUI]]; h.pane(1.35, 2.7, 1.0, 3.2, {bar: 2.6, cols: 1}); h.pane(3.4, 4.75, 1.0, 3.2, {bar: 2.6, cols: 1}); h.door(2.78, 3.32, 0.5, 3.2, {light: 0.5, panes: true}); h.door(0.35, 1.1, 0.5, 3.2, {light: 0.5}); h.door(5.0, 5.75, 0.5, 3.2, {light: 0.5});
      h.course(3.4, 0.14, 0.16, PUI); h.course(3.62, 0.12, 0.26, PUI); for (const t of [0.17, 1.22, 4.88, 5.93]) h.box(t - 0.09, t + 0.09, 0.4, 3.4, 0.09, PUI); },
  },
};

/** 34 to 46: sober brown fronts with a plaster gate and a round window over the steps. */
const gate = (h: House) => {
  const t = 0.93, a = 0.05, z = 1.8;
  h.porch(0.35, 1.52, 0.45, 4.85, 2.6, {arch: true});
  const o = archPoints(t, 0.78, 5.86, 6.24).concat(archPoints(t, 0.78, 5.86, 5.47).reverse().slice(1, -1));
  h.hole(o); h.p.face(o, [], -0.18, 'glass');
  // the plaster stands in front of the wall, so the gate and the round window are cut in it too
  const panel: Pt[] = [[a, 0.45], [z, 0.45], [z, 6.55], ...archPoints(t, z - a - 0.1, 6.62, 6.98).reverse(), [a, 6.55]], gateRing: Pt[] = [[0.35, 0.46], [1.52, 0.46], ...archPoints(t, 1.17, 4.29, 4.85).reverse()];
  h.p.slab(panel, -0.02, 0.1, PUI, [gateRing, o]); h.box(a - 0.03, z + 0.03, 5.02, 5.16, 0.16, PUI); h.box(a - 0.03, z + 0.03, 6.5, 6.62, 0.17, PUI);
  for (const x of [0.17, 1.68]) h.box(x - 0.13, x + 0.13, 0.45, 4.25, 0.16, PUI);
  h.arch(t, 1.3, 4.32, 4.98, PUI, 0.14); h.arch(t, 0.8, 5.86, 6.26, PUI, 0.12);
};
const T38 = [0.98, 2.6, 4.27];
const gated: Design = {
  id: 'plaster-gate', from: 'Blasiusstraat 38', W: 5.2, base: 0.48, e: 14.0, deep: 14, tints: {brick: '#62544d', greyBrick: '#574942'},
  draw: h => {
    for (const [sill, head] of [[7.15, 9.02], [10.15, 11.98]]) h.win(T38, 0.96, sill, head, {rise: 0.1, th: 0.18, rail: true});
    h.win(T38.slice(1), 0.96, 4.15, 6.05, {rise: 0.1, th: 0.18, rail: true});
    h.p.slab(rect(1.98, 3.22, 7.0, 12.8), 0, 0.07, WALL, [[7.0, 9.2], [10.0, 12.16]].map(([a, z]) => rect(2.1, 3.1, a + 0.02, z)));
    h.cornice(12.78, {out: 0.45}); h.cornice(12.86, {out: 0.62, l: 1.85, r: 3.35, e: 14.12}); h.dormer(2.45, 1.15, 15.0);
  },
  grounds: {gate: h => { gate(h); h.win(T38.slice(1), 0.96, 1.35, 2.92, {rise: 0.1, th: 0.18}); plinth(h, 0, 0.85, [[0, 1.8]]); }},
};

/** 48 to 52: red brick with a broad timber gable. */
const T50 = [1.1, 3.08, 5.02];
const timber: Design = {
  id: 'timber-gable', from: 'Blasiusstraat 50', W: 6.05, left: 0.05, base: 0.55, e: 13.05, deep: 14.5, roof: [0.5, 2.4], tints: {brick: '#82564a', greyBrick: '#64483f', gold: '#73594e'},
  draw: h => {
    for (const [sill, head] of [[5.72, 8.15], [9.3, 11.78]]) h.win(T50, 1.22, sill, head, {rise: 0.3, gap: 0.1, th: 0.2, fill: 'gold', dark: true, post: true, rail: true});
    for (const y of [8.32, 12.02]) { let a = h.l; for (const t of [...T50, 99]) { const z = Math.min(h.r, t - 0.66); if (z > a) { h.box(a, z, y, y + 0.17, 0.08); } a = t + 0.66; } }
    h.stripes(T50, 1.3, [7.42, 9.3, 11.1]); h.course(5.5, 0.22, 0.14); h.course(5.28, 0.12, 0.06, ARCH); h.course(12.85, 0.16, 0.1);
    // the gable: brick up to its slopes, a white frame with three lights, boards on brackets before it
    const m = 3.05, foot = 13.0, top = 16.75, half = 2.9, g: Pt[] = [[m - half, foot], [m + half, foot], [m, top]], lights = [rect(m - 0.95, m - 0.55, 13.5, 14.7), rect(m - 0.42, m + 0.42, 13.5, 14.95), rect(m + 0.55, m + 0.95, 13.5, 14.7)];
    h.p.slab(g, -0.3, 0, WALL, lights, {back: true}); for (const l of lights) h.p.face(l, [], -0.12, 'glass');
    h.p.slab(rect(m - 1.05, m + 1.05, 13.4, 14.8), -0.1, 0.06, WHITE, [lights[0], rect(m - 0.42, m + 0.42, 13.5, 14.79), lights[2]]); h.box(m - 0.03, m + 0.03, 13.5, 14.9, -0.05, SASH, -0.11); h.box(m - 1.15, m + 1.15, 13.28, 13.42, 0.16);
    h.p.slab([[m - 0.55, 14.8], [m + 0.55, 14.8], [m, 15.35]], -0.05, 0.08, WHITE, [[[m - 0.36, 14.84], [m + 0.36, 14.84], [m, 15.18]]]);
    for (const x of [-0.5, 0.42]) h.box(m + x, m + x + 0.08, 15.0, 15.85, 0.05); h.box(m - 0.95, m + 0.95, 15.3, 15.38, 0.05); h.box(m - 0.5, m + 0.5, 15.85, 15.95, 0.05);
    for (const s of [-1, 1]) {
      const at = (u: number, y: number): Pt => [m + s * u, y], ord = (q: Pt[]) => s < 0 ? q : q.reverse();
      h.p.slab(ord([at(half + 0.15, foot - 0.25), at(0, top + 0.02), at(0, top + 0.3), at(half + 0.15, foot + 0.05)]), 0.55, 0.68, WHITE);
      const n: [number, number, number][] = [[m + s * (half + 0.2), foot, 0.68], [m, top + 0.34, 0.68], [m, top + 0.34, -5], [m + s * (half + 0.2), foot, -5]]; h.p.quad(...((s < 0 ? n : n.reverse()) as [typeof n[0], typeof n[0], typeof n[0], typeof n[0]]), SLATE);
      const u: [number, number, number][] = [[m + s * (half + 0.15), foot - 0.2, 0.6], [m, top + 0.04, 0.6], [m, top + 0.04, 0], [m + s * (half + 0.15), foot - 0.2, 0]]; h.p.quad(...((s < 0 ? u.reverse() : u) as [typeof u[0], typeof u[0], typeof u[0], typeof u[0]]), WHITE);
      // brackets that carry the boards
      const x = m + s * (half - 0.25); h.p.run([[0, 12.0], [0.1, 12.0], [0.6, 13.15], [0.6, 13.3], [0, 13.3]], x - 0.06, x + 0.06, WHITE); h.box(Math.min(m + s * 1.8, m + s * 1.2), Math.max(m + s * 1.8, m + s * 1.2), 14.3, 14.4, 0.6, WHITE);
    }
    h.p.box(m - 0.09, m + 0.09, 16.1, 16.32, 0, 1.3, WHITE); h.pipe(5.98);
  },
  grounds: {home: h => { h.win(T50.slice(1), 1.22, 1.75, 4.15, {rise: 0.24, th: 0.24, dark: true, post: true}); h.porch(0.5, 1.72, 0.7, 4.15, 0.9); h.arch(1.1, 1.24, 4.2, 4.42, ARCH, 0.24);
    for (const [a, z] of [[h.l, 0.46], [1.76, 2.44], [3.72, 4.38], [5.66, h.r]]) { h.p.slab([[a, 4.25], [z, 4.25], [z - (z > 6 ? 0 : 0.14), 4.58], [a + (a < 0.1 ? 0 : 0.14), 4.58]], 0, 0.07, WHITE); h.box(a, z, 3.4, 3.58, 0.04); h.box(a, z, 1.6, 1.78, 0.04); } plinth(h, 0, 0.95, [[0.5, 1.72]]); }},
};

/** 58 to 66: brown brick, shallow arches with one plain white key; a plaster ground storey or a home over a basement. */
const T58 = [1.55, 3.45, 5.4].map(t => t - 0.5 + 0.02);
const plainKey: Design = {
  id: 'plain-key', from: 'Blasiusstraat 58', W: 5.95, base: 0.52, e: 16.75, deep: 12.5, tints: {brick: '#76625a', greyBrick: '#64514f', white: '#cfc9b6'},
  draw: h => {
    for (const [sill, head] of [[6.35, 8.5], [9.75, 11.8], [13.05, 15.0]]) h.win(T58, 1.16, sill, head, {rise: 0.26, th: 0.3, key: true, rail: true, dark: true});
    h.course(5.92, 0.16, 0.12); h.cornice(15.85, {out: 0.6}); h.dormer(2.95, 1.35, 17.35); h.pipe(0.1);
  },
  grounds: {
    pui: h => { h.zones = [[5.92, PUI]];
      h.pane(1.65, 4.3, 1.55, 5.05, {bar: 4.05, cols: 1, tops: 3, arch: 0.32, frame: PUI});
      for (const t of [0.75, 5.2]) { h.door(t - 0.42, t + 0.42, 0.65, 2.95, {}); h.pane(t - 0.36, t + 0.36, 4.1, 5.08, {arch: 0.35, frame: PUI}); h.box(t - 0.5, t + 0.5, 3.12, 3.24, 0.14, PUI); h.p.slab([[t - 0.45, 3.24], [t + 0.45, 3.24], [t, 3.55]], 0, 0.1, PUI); h.box(t - 0.48, t + 0.48, 3.9, 4.0, 0.08, PUI); }
      for (const t of [0.14, 1.42, 4.53, 5.81]) { h.box(t - 0.14, t + 0.14, 1.3, 5.3, 0.1, PUI); h.box(t - 0.18, t + 0.18, 5.3, 5.75, 0.24, PUI); } h.course(5.42, 0.12, 0.12, PUI); h.course(5.72, 0.2, 0.32, PUI); plinth(h, 0, 1.3, [[0.33, 1.17], [4.78, 5.62]]); },
    home: h => { h.win(T58.slice(0, 2), 1.16, 2.9, 5.2, {rise: 0.26, th: 0.3, key: true}); h.porch(4.32, 5.5, 0.55, 5.2, 2.75); h.zones = [[2.62, PLINTH]]; h.arch(4.91, 1.2, 5.24, 5.5, ARCH, 0.3); h.pane(0.55, 1.6, 1.35, 2.3, {cols: 1}); h.pane(2.3, 3.45, 1.35, 2.3, {cols: 2}); h.box(h.l, 4.32, 2.56, 2.72, 0.08, SILL); },
  },
};

/** 4 to 10: striped brown fronts with a small iron balcony before the middle window and flat arches of brick and white on top. */
const T6 = [1.2, 3.06, 5.0];
const ironed: Design = {
  id: 'iron-middle', from: 'Blasiusstraat 6', W: 6.1, base: 0.55, e: 13.75, deep: 15, tints: {brick: '#62524b', greyBrick: '#554542', gold: '#75564b'},
  draw: h => {
    for (const [sill, head, rise] of [[5.95, 8.05, 0.34], [9.55, 11.65, 0]]) { h.win([T6[0], T6[2]], 1.08, sill, head, {rise, bare: !rise, gap: 0.1, th: 0.2, fill: 'gold', dark: true}); h.win([T6[1]], 1.08, sill - 0.5, head, {rise, bare: !rise, gap: 0.1, th: 0.2, fill: 'gold', dark: true, post: true}); h.juliet(3.06, 1.2, sill - 0.45); }
    for (const t of T6) for (const s of [-1, 0, 1]) h.p.slab([[t + s * 0.5 - 0.09, 11.72], [t + s * 0.5 + 0.09, 11.72], [t + s * 0.6 + 0.12, 12.2], [t + s * 0.6 - 0.12, 12.2]], 0, s ? FLUSH : 0.05, WHITE);
    h.stripes(T6, 1.16, [5.85, 7.2, 8.05, 9.45, 10.85, 11.6]); h.course(12.28, 0.14, 0.1);
    h.cornice(12.75, {every: 0.62, out: 0.55}); h.dormer(3.06, 1.35, 14.95); h.pipe(5.98);
  },
  grounds: {
    home: h => { h.porch(0.58, 1.8, 0.6, 4.75, 1.55, {arch: false}); h.arch(1.19, 1.24, 4.78, 5.0, ARCH, 0.22); h.win([3.06, 5.0], 1.16, 2.15, 4.5, {rise: 0.3, gap: 0.08, th: 0.2, fill: 'gold', dark: true}); h.stripes([1.19, 3.06, 5.0], 1.24, [2.1, 3.4, 4.45]); h.course(5.1, 0.16, 0.12); plinth(h, 0, 1.2, [[0.58, 1.8]]); },
    shop: h => { h.zones = [[4.95, PUI]]; h.course(4.8, 0.2, 0.16, PUI); h.pane(0.85, 5.3, 3.7, 4.72, {cols: 12, frame: PUI}); h.pane(1.7, 4.7, 1.55, 3.5, {bar: 3.1, tops: 6, frame: PUI}); h.door(0.75, 1.45, 0.65, 3.5, {light: 0.5}); h.door(4.95, 5.65, 0.65, 3.5, {light: 0.5}); plinth(h, 0, 1.3, [[0.75, 1.45], [4.95, 5.65]]); },
    garage: h => { h.zones = [[4.95, 'concrete']]; h.course(4.8, 0.2, 0.12, 'concrete'); h.pane(1.5, 4.9, 0.8, 3.7, {cols: 6, bar: 2.7, tops: 6, frame: PUI}); h.door(0.4, 1.15, 0.65, 3.5, {light: 0.5}); },
  },
};

/** 28 to 32: round white hoods with a fan over every window, and a brick hoist gable between scrolls. */
const T30 = [1.5, 3.32, 5.1];
const hood = (h: House, t: number, y: number, fan: boolean) => { const w = 1.12, spring = y + 0.12, crown = y + 0.7, ring = (d: number): Pt[] => archPoints(t, w - d, spring, crown - d / 2);
  h.p.face([[t - w / 2, spring], [t + w / 2, spring], ...ring(0).reverse()], [], 0.012, 'gold'); h.arch(t, w, spring, crown, WHITE, 0.17); for (const s of [-1, 1]) h.box(t + s * 0.68 - 0.13, t + s * 0.68 + 0.13, spring - 0.12, spring + 0.06, 0.1); h.box(t - w / 2, t + w / 2, y, y + 0.12, 0.05);
  if (fan) for (const g of [-0.9, -0.45, 0, 0.45, 0.9]) h.p.slab([[t - 0.03 + Math.sin(g) * 0.1, spring], [t + 0.03 + Math.sin(g) * 0.1, spring], [t + Math.sin(g) * 0.5 + 0.03, spring + Math.cos(g) * 0.5], [t + Math.sin(g) * 0.5 - 0.03, spring + Math.cos(g) * 0.5]], 0, 0.04, WHITE); };
const hooded: Design = {
  id: 'round-hoods', from: 'Blasiusstraat 30', W: 6.05, left: 0.1, base: 0.5, e: 12.6, deep: 14.5, roof: [1.2, 1.1], tints: {brick: '#6e5750', greyBrick: '#5d4844', gold: '#6a4f49'},
  draw: h => {
    for (const [sill, head] of [[5.2, 7.42], [8.7, 11.05]]) h.win(T30, 1.08, sill, head, {bare: true, post: true});
    for (const t of T30) { hood(h, t, 7.45, true); hood(h, t, 11.08, false); }
    h.stripes(T30, 1.16, [6.3, 7.62, 8.58, 9.95, 11.2]);
    h.cornice(12.02, {dentils: 0.2, out: 0.42});
    // the brick hoist gable
    const m = 3.32, a = m - 0.88, z = m + 0.88, w = rect(m - 0.5, m + 0.5, 12.75, 14.35);
    h.p.slab([[a, 12.6], [z, 12.6], [z, 15.25], [m, 15.6], [a, 15.25]], -0.25, 0.02, WALL, [w], {back: true}); h.p.face(w, [], -0.12, 'glass'); h.p.slab(rect(m - 0.5, m + 0.5, 12.75, 14.35), -0.1, -0.03, FRAME, [rect(m - 0.42, m - 0.04, 12.83, 14.27), rect(m + 0.04, m + 0.42, 12.83, 14.27)], {rim: false}); h.box(m - 0.6, m + 0.6, 14.35, 14.48, 0.09);
    for (const s of [-1, 1]) { const x = m + s * 0.88; h.p.quad(...(s < 0 ? [[x, 12.6, -2.4], [x, 12.6, 0], [x, 15.25, 0], [x, 15.25, -2.4]] : [[x, 12.6, 0], [x, 12.6, -2.4], [x, 15.25, -2.4], [x, 15.25, 0]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], WALL);
      const c: Pt[] = [[x, 12.62], [x + s * 0.85, 12.62], [x + s * 0.78, 13.0], [x + s * 0.5, 13.2], [x + s * 0.2, 13.0], [x, 13.45]]; h.p.slab(s > 0 ? c : c.reverse(), -0.08, 0.06, WHITE);
      const r: [number, number, number][] = [[x + s * 0.06, 15.25, 0.1], [m, 15.66, 0.1], [m, 15.66, -2.4], [x + s * 0.06, 15.25, -2.4]]; h.p.quad(...((s < 0 ? r : r.reverse()) as [typeof r[0], typeof r[0], typeof r[0], typeof r[0]]), SLATE); }
    h.p.box(m - 0.07, m + 0.07, 14.95, 15.12, 0, 0.7, IRON); h.pipe(0.2);
  },
  grounds: {
    shop: h => { h.zones = [[5.02, PUI]]; h.course(4.95, 0.12, 0.1, PUI); h.pane(0.8, 2.1, 3.2, 4.05, {cols: 2, frame: PUI}); h.pane(2.8, 5.95, 3.2, 4.05, {cols: 4, frame: PUI}); h.pane(2.95, 5.95, 1.1, 2.45, {frame: IRON}); h.box(h.l, h.r, 2.95, 3.03, 0.06, PUI); h.door(0.85, 1.6, 0.6, 2.9, {leaf: 'red'}); h.door(1.7, 2.4, 0.6, 2.9, {}); },
    home: h => { h.zones = [[5.05, WALL]]; h.pane(1.0, 3.9, 1.35, 4.2, {cols: 3, bar: 3.4, tops: 3}); h.box(0.85, 4.05, 4.25, 4.45, 0.16); h.door(4.35, 5.55, 0.7, 4.2, {light: 0.8}); h.box(4.2, 5.7, 4.25, 4.45, 0.16); h.course(4.92, 0.16, 0.1); plinth(h, 0, 1.0, [[4.35, 5.55]]); },
  },
};

/** 54 and 56: narrow fronts with closely set windows between white courses, over a rusticated ground storey. */
const T56 = [1.42, 2.84, 4.25].map(t => t - 0.35);
const narrow: Design = {
  id: 'narrow-courses', from: 'Blasiusstraat 56', W: 4.65, base: 0.6, e: 16.55, deep: 15, tints: {brick: '#735d53', greyBrick: '#614c46', gold: '#684f48', white: '#d2cbb8'},
  draw: h => {
    for (const [sill, head] of [[6.3, 8.4], [9.55, 11.6], [12.8, 14.75]]) h.win(T56, 0.98, sill, head, {rise: 0.3, gap: 0.12, th: 0.16, fill: 'gold', dark: true, post: true, rail: true});
    h.stripes(T56, 1.06, [6.25, 7.35, 8.52, 9.5, 10.55, 11.72, 12.72, 13.85, 14.9]); for (const y of [9.3, 12.55]) h.course(y, 0.12, 0.1, 'greyBrick'); h.course(6.02, 0.14, 0.12);
    h.cornice(15.55, {out: 0.6}); h.dormer(2.3, 1.3, 17.75); h.pipe(0.06);
  },
  grounds: {stone: h => { h.zones = [[5.55, PUI]]; for (const t of T56.slice(0, 2)) h.pane(t - 0.48, t + 0.48, 2.95, 5.05, {cols: 2, bar: 4.45, frame: SASH}); h.porch(3.45, 4.45, 0.65, 5.1, 2.7); h.pane(0.6, 3.0, 1.05, 2.4, {cols: 4, frame: IRON}); h.course(2.62, 0.14, 0.12, PUI); h.course(5.4, 0.16, 0.2, PUI); h.course(5.12, 0.1, 0.08, PUI);
    for (const [a, z] of [[0.02, 0.5], [1.6, 1.92], [2.95, 3.4]]) for (let y = a < 1 || a > 2 ? 0.75 : 2.85; y < 5; y += 0.36) h.box(a, z, y, y + 0.3, 0.06, PUI); }},
};

/** 22 to 26: smooth later fronts, three plain windows on each floor. */
const T26 = [1.38, 3.1, 4.82];
const plain: Design = {
  id: 'plain-three', from: 'Blasiusstraat 26', W: 6.05, left: 0.2, base: 0.55, e: 14.45, deep: 11.5, roof: [1.4, 0.8], tints: {brick: '#6c5b54', greyBrick: '#5f4f4c', white: '#cfcabb'},
  draw: h => { for (const [sill, head] of [[4.8, 6.75], [7.85, 9.85], [10.9, 12.95]]) h.win(T26, 1.08, sill, head, {flat: true, dark: true}); h.cornice(13.5, {out: 0.42}); h.dormer(3.1, 1.2, 15.85); h.pipe(0.3); },
  grounds: {pui: h => { h.zones = [[4.35, PUI]]; h.course(4.18, 0.2, 0.16, PUI); h.pane(1.95, 4.45, 1.3, 3.65, {frame: PUI}); h.door(0.75, 1.5, 0.65, 3.65, {light: 0.7}); h.door(4.95, 5.7, 0.65, 3.65, {light: 0.7}); for (const t of [0.45, 1.72, 4.7, 6.0]) h.box(t - 0.12, t + 0.12, 0.5, 4.1, 0.07, PUI); }},
};
void LEAF;
export const blasiusstraat: Design[] = [keyed, gated, timber, plainKey, ironed, hooded, narrow, plain];
