/**
 * Paradiso, Weteringschans 6-8 (G.B. Salm, 1879-1880, built for the Vrije Gemeente; BAG 0363100012169473).
 *
 * A three-storey front block with a low clock gable and a stone portal, a lower nave with round-arched windows behind it, and a shallow
 * round end on the Singelgracht under a half-cone roof. Outline and heights: BAG and 3DBAG LoD2.2 (ground +0.475 m NAP, front eaves
 * 18.5 m, nave eaves 13.7 m, ridge 19.1 m). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * recording_2025-07-14_05-25-22_02120 (Weteringschans), b_20241211_0954_Track09_Sphere_00231/_00228 (north-west side),
 * _00240/_00245 (south-east side and annex), b_20241211_0838_Track01_Sphere_00253 (canal end).
 *
 * Native metres from the anchor, x east, z south. Plan axes: s along the front from its south-east corner, d into the building.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

const W = 20.59, FRONT = 8.2, BACK = 34.05, EAVE = 18.3, NAVE = 13.6, RIDGE = 19.1;

export function buildParadiso(b: BuildingTools) {
  const P = (s: number, d: number): P2 => [20.08 - 0.7858 * s - 0.6183 * d, -8.85 - 0.6183 * s + 0.7858 * d];
  const P3 = (s: number, y: number, d: number): [number, number, number] => { const [x, z] = P(s, d); return [x, y, z]; };
  const front = new Front(b, P(0, 0), P(W, 0)), nw = new Front(b, P(W, 0), P(W, FRONT)), se = new Front(b, P(0, FRONT), P(0, 0));
  const nwNave = new Front(b, P(W - 0.13, FRONT), P(W - 0.13, BACK)), seNave = new Front(b, P(0.2, BACK), P(0.2, FRONT));

  /** The mouldings that run round the front block. */
  const belts = (f: Front, t0: number, t1: number, o = 0) => {
    f.band(t0, t1, 0, 1.3, 0.1, 'concrete', o);
    f.band(t0, t1, 5.8, 5.96, 0.09, 'white', o); f.dentils(t0, t1, 6.0, 6.32, 0.36, 0.55, 0.07, 'red', o); f.band(t0, t1, 6.36, 6.56, 0.16, 'stone', o);
    f.band(t0, t1, 7.32, 7.46, 0.1, 'stone', o);
    f.band(t0, t1, 12.08, 12.2, 0.09, 'white', o); f.dentils(t0, t1, 12.26, 12.62, 0.42, 0.6, 0.12, 'white', o);
    f.run([[o, 12.68], [o + 0.16, 12.68], [o + 0.34, 12.95], [o + 0.34, 13.08], [o, 13.12]], t0, t1, 'concrete');
  };
  /** Corbel arcade, toothed frieze and white cornice under the eaves. */
  const crown = (f: Front, t0: number, t1: number) => {
    f.corbelArches(t0, t1, 16.35, 17.0, 0.76, 'brick', 'white', 0.13);
    f.dentils(t0, t1, 17.06, 17.34, 0.34, 0.55, 0.14, 'red');
    f.run([[0, 17.4], [0.2, 17.4], [0.42, 17.78], [0.42, 18.0], [0.5, 18.05], [0.5, EAVE], [0, EAVE]], t0, t1, 'white');
  };
  const arched = (f: Front, h: Hole, o = 0) => { f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.52, h.y1 - h.w / 2], oculus: true, glass: 'glass'}, o); f.surround(h, 'ochre', 0.17, 0.05, o); f.hood(h, 'red', 0.16, 0.1, 0.2, o); f.keystone(h, 'white', 0.32, 0.02, 0.5, 0.18, o); };
  const attic = (f: Front, h: Hole, o = 0) => { f.glaze(h, {lights: 1, transoms: [(h.y0 + h.y1) / 2], bar: 0.06}, o); f.surround(h, 'ochre', 0.16, 0.05, o); };
  const shopHigh = (f: Front, h: Hole, o = 0) => { f.glaze(h, {lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.09}, o); for (const s of [-1, 1]) f.box(h.t + s * (h.w / 2 + 0.09) - 0.09, h.t + s * (h.w / 2 + 0.09) + 0.09, h.y0, h.y1, o, o + 0.05, 'ochre'); f.splayed(h, 'white', 0.46, 0.08, o); };
  /** Little arches under a first-floor sill. */
  const apron = (f: Front, t: number, w: number, o = 0) => { f.dentils(t - w / 2, t + w / 2, 6.78, 7.2, 0.36, 0.55, 0.08, 'white', o); };

  // --- Weteringschans front -------------------------------------------------------------------------------------------------------------
  const C0 = 7.5, C1 = 13.09, MID = 10.3, bays = [2.7, 5.6];
  for (const m of [false, true]) {
    const x = (t: number) => (m ? W - t : t), side = m ? [C1, W] : [0, C0];
    const gf = bays.map(t => ({t: x(t), w: 1.8, y0: 2.1, y1: 5.25})), ff = bays.map(t => round(x(t), 1.8, 7.5, 11.0));
    const top = bays.flatMap(t => [-0.44, 0.44].map(k => round(x(t) + k, 0.54, 13.2, 14.75)));
    front.wall(rect(side[0], side[1], 0, EAVE), [...gf, ...ff, ...top], 'brick');
    gf.forEach(h => shopHigh(front, h)); ff.forEach(h => { arched(front, h); apron(front, h.t, 1.9); }); top.forEach(h => attic(front, h));
    belts(front, side[0], side[1]); crown(front, side[0], side[1]);
    // cellar lights in the plinth and the strip of programme posters above it
    for (const t of bays) for (const k of [-0.5, 0.5]) front.box(x(t) + k - 0.3, x(t) + k + 0.3, 0.25, 0.72, 0.1, 0.16, 'slate');
    const cols: Col[] = ['pink', 'blue', 'ochre', 'white', 'red', 'green'];
    for (let i = 0; i < 9; i++) { const w = (C0 - 0.3) / 9, t = side[0] + 0.15 + i * w; front.box(t, t + w - 0.04, 1.36, 1.92, 0, 0.07, cols[(i * 5 + (m ? 2 : 0)) % 6]); }
    front.box(x(4.15) - 0.32, x(4.15) + 0.32, 2.15, 3.0, 0, 0.14, 'dark');
  }
  // The centre stands forward and ends in a low gable between corner piers.
  const F = 0.35, gable = (t: number) => 20.55 - Math.abs(t - MID) * 0.36;
  const mid = [round(9.32, 1.72, 7.75, 11.2), round(11.28, 1.72, 7.75, 11.2)], lancets = [-1.36, 1.36].map(k => round(MID + k, 0.54, 13.2, 15.45)), pair = [-0.46, 0.46].map(k => round(MID + k, 0.62, 13.2, 15.1));
  const door = round(MID, 3.36, 1.3, 5.85);
  front.wall([[C0, 0], [C1, 0], [C1, gable(C1)], [MID, gable(MID)], [C0, gable(C0)]], [...mid, ...lancets, ...pair, door], 'brick', F);
  front.box(C0, C0 + 0.02, 0, gable(C0), 0, F, 'brick'); front.box(C1 - 0.02, C1, 0, gable(C1), 0, F, 'brick');
  mid.forEach(h => arched(front, h, F)); [...lancets, ...pair].forEach(h => attic(front, h, F));
  // belts stop at the portal
  front.band(C0, 7.6, 0, 1.3, 0.1, 'concrete', F); front.band(C1 - 0.1, C1, 0, 1.3, 0.1, 'concrete', F);
  front.band(C0, C1, 12.08, 12.2, 0.09, 'white', F); front.dentils(C0, C1, 12.26, 12.62, 0.42, 0.6, 0.12, 'white', F);
  front.run([[F, 12.68], [F + 0.16, 12.68], [F + 0.34, 12.95], [F + 0.34, 13.08], [F, 13.12]], C0 - 0.1, C1 + 0.1, 'concrete');
  front.column(MID, F + 0.16, 8.2, 10.4, 0.11, 'white'); front.box(MID - 0.2, MID + 0.2, 10.4, 10.7, F, F + 0.36, 'white');
  front.column(MID, F + 0.1, 13.2, 14.7, 0.08, 'white'); front.box(MID - 0.14, MID + 0.14, 14.7, 14.9, F, F + 0.22, 'white');
  // clock under its own arch
  const clock = 15.95, cl: Hole = round(MID, 1.5, clock - 0.2, clock + 0.8);
  front.hood(cl, 'red', 0.16, 0.12, 0.12, F); front.disc(MID, clock, 0.68, F + 0.06, 'dark', 20); front.disc(MID, clock, 0.61, F + 0.11, 'white', 20);
  front.box(MID - 0.035, MID + 0.035, clock - 0.45, clock + 0.08, F + 0.11, F + 0.17, 'dark'); front.slab([[MID - 0.05, clock - 0.05], [MID - 0.38, clock + 0.1], [MID - 0.4, clock + 0.03], [MID - 0.03, clock - 0.11]].reverse() as P2[], F + 0.11, F + 0.17, 'dark');
  for (const [t0, t1] of [[C0 + 0.65, MID - 0.3], [MID + 0.3, C1 - 0.65]]) front.corbelArches(t0, t1, 17.05, 17.6, 0.72, 'brick', 'white', 0.13, F, t => gable(t) - 19.6 + 0.35);
  for (const s of [-1, 1]) {
    const e = s < 0 ? C0 - 0.3 : C1 + 0.3, r: P2[] = [[MID, gable(MID)], [e, gable(e)], [e, gable(e) + 0.42], [MID, gable(MID) + 0.42]];
    front.slab(s < 0 ? [...r].reverse() : r, -0.3, F + 0.42, 'stone');
    const p = s < 0 ? C0 + 0.3 : C1 - 0.3;
    front.box(p - 0.3, p + 0.3, 15.5, 20.0, F, F + 0.3, 'brick'); front.box(p - 0.36, p + 0.36, 15.05, 15.5, F, F + 0.36, 'white'); front.box(p - 0.22, p + 0.22, 14.75, 15.05, F, F + 0.24, 'white');
    front.box(p - 0.45, p + 0.45, 19.75, 20.35, F, F + 0.62, 'stone');
  }
  front.box(MID - 0.24, MID + 0.24, 17.75, 20.7, F, F + 0.28, 'brick'); front.box(MID - 0.32, MID + 0.32, 17.35, 17.75, F, F + 0.34, 'white'); front.box(MID - 0.36, MID + 0.36, 20.6, 21.05, F, F + 0.56, 'stone');

  // --- stone portal -------------------------------------------------------------------------------------------------------------------------
  const PO = 1.35, q0 = 7.6, q1 = 13.0, rake: P2[] = [[q0, 0], [q1, 0], [q1, 6.6], [MID, 7.9], [q0, 6.6]];
  const arch: Hole = {...door, w: door.w - 0.12, y0: 1.36, y1: door.y1 - 0.06, rise: door.rise === undefined ? undefined : door.rise - 0.06};
  front.slab(rake, F, PO, 'stone', [outline(arch, 0, 14)]);
  front.rim(outline(arch, 0, 14), 0.02, F, 'stone', true);
  front.box(q0 - 0.08, q0 + 1.0, 0, 1.3, PO, PO + 0.1, 'concrete'); front.box(q1 - 1.0, q1 + 0.08, 0, 1.3, PO, PO + 0.1, 'concrete');
  front.hood(door, 'white', 0.34, 0.07, 0.04, PO); front.hood(door, 'white', 0.12, 0.06, 0.55, PO); front.keystone(door, 'white', 0.5, 0.05, 1.05, 0.14, PO);
  for (const s of [-1, 1]) {
    const t = s < 0 ? q0 : q1;
    front.box(Math.min(t, t - s * 1.0), Math.max(t, t - s * 1.0), 4.15, 4.42, PO, PO + 0.12, 'white');
    for (const k of [0.62, 0.88]) { front.column(t - s * k, PO + 0.1, 1.55, 4.0, 0.1, 'white'); front.box(t - s * k - 0.14, t - s * k + 0.14, 3.95, 4.15, PO, PO + 0.25, 'white'); }
    // dentilled coping on the slope
    const e = t + s * 0.28, y = 6.6 - 0.28 * 0.48, r: P2[] = [[MID, 7.9], [e, y], [e, y + 0.3], [MID, 8.22]];
    front.slab(s < 0 ? [...r].reverse() : r, F, PO + 0.32, 'slate');
    for (let i = 0; i < 9; i++) { const u = MID + s * (0.25 + i * 0.29), v = 7.9 - Math.abs(u - MID) * 0.48; front.box(u - 0.08, u + 0.08, v - 0.3, v - 0.05, PO, PO + 0.18, 'stone'); }
  }
  // tympanum with its rose, four panelled leaves, steps
  front.face(outline({...door, y0: 4.12}, 0, 14), [], 0.02, 'brick'); front.disc(MID, 4.95, 0.52, 0.08, 'white', 16); front.disc(MID, 4.95, 0.42, 0.13, 'dark', 16);
  for (let k = 0; k < 4; k++) front.box(MID - 0.4, MID + 0.4, 4.93, 4.97, 0.13, 0.135, 'white');
  front.box(MID - 1.68, MID + 1.68, 3.9, 4.15, 0, 0.2, 'white');
  front.face(rect(MID - 1.68, MID + 1.68, 1.3, 3.95), [], 0.02, 'bronze');
  for (let i = 0; i < 4; i++) { const t = MID - 1.23 + i * 0.82; front.slab(outline(round(t, 0.5, 2.35, 3.7), 0, 6), 0.02, 0.09, 'ochre'); front.box(t - 0.25, t + 0.25, 1.5, 2.15, 0.02, 0.09, 'ochre'); front.box(t + 0.385, t + 0.435, 1.3, 3.9, 0.02, 0.11, 'dark'); }
  for (let i = 0; i < 5; i++) front.box(MID - 1.66, MID + 1.66, i * 0.26, (i + 1) * 0.26, 0.02, 2.0 - i * 0.3, 'concrete');
  for (const s of [-1, 1]) front.box(MID + s * 1.5 - 0.03, MID + s * 1.5 + 0.03, 1.0, 1.95, 1.0, 1.9, 'copper');
  // flagpole leaning from the portal's apex past the clock
  { const a = [MID, 8.3, F + 0.4], c = [MID + 1.0, 16.6, F + 2.9], w = 0.07; for (const [u, v] of [[w, 0], [0, w], [-w, 0], [0, -w]].map((p, i, l) => [p, l[(i + 1) % 4]])) front.quad([a[0] + u[0], a[1], a[2] + u[1]], [a[0] + v[0], a[1], a[2] + v[1]], [c[0] + v[0], c[1], c[2] + v[1]], [c[0] + u[0], c[1], c[2] + u[1]], 'white'); front.box(c[0] - 0.12, c[0] + 0.12, c[1], c[1] + 0.2, c[2] - 0.12, c[2] + 0.12, 'red'); }

  // --- the front block's sides --------------------------------------------------------------------------------------------------------------
  for (const [f, glazed] of [[nw, false], [se, true]] as const) {
    const c = FRONT / 2, big = round(c, 2.5, 7.55, 11.3), low: Hole = {t: c, w: glazed ? 1.8 : 1.9, y0: 2.1, y1: 5.25};
    const slits = [1.15, FRONT - 1.15].flatMap(t => [{t, w: 0.75, y0: 2.1, y1: 5.2}, {t, w: 0.55, y0: 7.7, y1: 10.2}] as Hole[]), eyes = [1.15, FRONT - 1.15];
    const top = [-0.44, 0.44].map(k => round(c + k, 0.54, 13.2, 14.75)), blindTop = [1.5, FRONT - 1.5].map(t => round(t, 0.54, 13.2, 14.75));
    f.wall(rect(0, FRONT, 0, EAVE), [big, low, ...slits, ...top, ...blindTop], 'brick');
    slits.forEach(h => { f.blind(h, 'brick', 0.24); f.surround(h, 'ochre', 0.12, 0.05); });
    blindTop.forEach(h => { f.blind(h, 'brick', 0.24); f.surround(h, 'ochre', 0.14, 0.05); }); top.forEach(h => attic(f, h));
    if (glazed) { arched(f, big); shopHigh(f, low); } else { f.blind(big, 'brick', 0.24); f.surround(big, 'ochre', 0.17, 0.05); f.hood(big, 'red', 0.16, 0.1, 0.2); f.keystone(big, 'white', 0.32, 0.02, 0.5, 0.18); f.blind(low, 'brick', 0.24); f.surround(low, 'ochre', 0.14, 0.05); f.splayed(low, 'white', 0.46, 0.08); }
    apron(f, c, 2.4);
    for (const t of eyes) { f.disc(t, 11.2, 0.36, 0.06, 'ochre', 12); f.disc(t, 11.2, 0.24, 0.11, 'dark', 12); }
    if (!glazed) f.box(c - 0.45, c + 0.45, 3.0, 4.3, -0.24, -0.16, 'pink');
    belts(f, 0, FRONT); crown(f, 0, FRONT);
  }
  // back of the front block above the nave roof
  new Front(b, P(W, FRONT), P(0, FRONT)).face(rect(0, W, NAVE - 0.6, EAVE), [], 0, 'brick');

  // --- nave ------------------------------------------------------------------------------------------------------------------------------------
  const nave = (f: Front, mirror: boolean) => {
    const L = f.len, x = (t: number) => (mirror ? L - t : t), up: Hole[] = [round(x(1.55), 1.35, 7.55, 10.7)], doors: Hole[] = [round(x(1.55), 1.5, 1.3, 5.3)], small: Hole[] = [];
    for (let i = 0; i < 6; i++) { const t = 5.0 + i * 3.72; up.push(round(x(t), 1.2, 7.55, 10.5)); if (i === 2) doors.push(round(x(t), 1.3, 1.3, 5.0)); else for (const k of [-0.4, 0.4]) small.push(round(x(t) + k, 0.5, 3.1, 5.1)); }
    f.wall(rect(0, L, 0, NAVE), [...up, ...doors, ...small], 'brick');
    for (const h of up) { f.glaze(h, {lights: 2, transoms: [h.y0 + 1.1, h.y1 - h.w / 2], oculus: true, bar: 0.06}); f.surround(h, 'ochre', 0.16, 0.05); f.hood(h, 'red', 0.13, 0.1, 0.18); f.keystone(h, 'white', 0.26, 0.02, 0.4, 0.17); f.dentils(h.t - h.w / 2, h.t + h.w / 2, 7.0, 7.32, 0.3, 0.6, 0.07, 'white'); }
    for (const h of small) { f.glaze(h, {lights: 1, transoms: [], bar: 0.05}); f.surround(h, 'ochre', 0.1, 0.05); }
    for (const h of doors) {
      f.glaze({...h, y0: h.y1 - h.w / 2 - 0.12}, {lights: 3, bar: 0.08, frame: 'white'}); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1 - h.w / 2 - 0.12), [], -0.22, 'bronze'); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y1 - h.w / 2 - 0.2, h.y1 - h.w / 2 - 0.05, -0.24, -0.05, 'white'); f.box(h.t - 0.03, h.t + 0.03, h.y0, h.y1 - h.w / 2 - 0.2, -0.22, -0.17, 'dark');
      f.surround(h, 'ochre', 0.18, 0.05); f.keystone(h, 'white', 0.3, 0.02, 0.45, 0.16);
      for (let i = 0; i < 5; i++) f.box(h.t - h.w / 2 - 0.55, h.t + h.w / 2 + 0.55, i * 0.26, (i + 1) * 0.26, 0, 1.9 - i * 0.32, 'concrete');
    }
    f.band(0, L, 0, 1.0, 0.09, 'concrete'); f.band(0, L, 5.8, 5.96, 0.08, 'white'); f.band(0, L, 6.36, 6.56, 0.15, 'stone'); f.band(0, L, 6.72, 6.86, 0.08, 'stone');
    f.dentils(0, L, 12.45, 12.75, 0.4, 0.55, 0.1, 'red'); f.run([[0, 12.85], [0.14, 12.85], [0.36, 13.25], [0.36, NAVE], [0, NAVE]], 0, L, 'white');
    for (let i = 0; i < 6; i++) { const t = x(3.12 + i * 3.72); f.box(t - 0.2, t + 0.2, 6.9, 12.85, 0, 0.1, 'brick'); if (i % 2 === 0) f.column(t, 0.18, 0.3, 12.9, 0.07, 'dark', 6); }
  };
  nave(nwNave, false); nave(seNave, true);

  // --- round end on the canal ---------------------------------------------------------------------------------------------------------------
  const R = 9.38, CD = 29.02, CS = 10.5, half = Math.asin(7.96 / R), N = 7;
  const arc = (k: number) => { const a = half - 2 * half * k / N; return [CS + R * Math.sin(a), CD + R * Math.cos(a)] as P2; };
  const shoulder = (s0: number, s1: number) => { const f = new Front(b, P(s0, BACK), P(s1, BACK)); f.face(rect(0, f.len, 0, NAVE), [], 0, 'brick'); endBelts(f); };
  const endBelts = (f: Front) => { const L = f.len; f.band(0, L, 0, 0.9, 0.09, 'concrete'); f.band(0, L, 6.3, 6.5, 0.14, 'stone'); f.band(0, L, 6.72, 6.86, 0.08, 'stone'); f.dentils(0, L, 12.45, 12.75, 0.4, 0.55, 0.1, 'red'); f.run([[0, 12.85], [0.14, 12.85], [0.36, 13.25], [0.36, NAVE], [0, NAVE]], -0.04, L + 0.04, 'white'); };
  shoulder(W - 0.13, 18.47); shoulder(2.53, 0.2);
  for (let k = 0; k < N; k++) {
    const f = new Front(b, P(...arc(k)), P(...arc(k + 1))), c = f.len / 2, up = round(c, 1.2, 7.55, 10.5), low: Hole = k === 3 ? round(c, 0.95, 0.9, 3.0) : {t: c, w: 1.3, y0: 1.9, y1: 5.0};
    f.wall(rect(0, f.len, 0, NAVE), [up, low], 'brick');
    f.glaze(up, {lights: 2, transoms: [8.65, 9.9], oculus: true, bar: 0.06}); f.surround(up, 'ochre', 0.16, 0.05); f.hood(up, 'red', 0.13, 0.1, 0.18); f.keystone(up, 'white', 0.26, 0.02, 0.4, 0.17); f.dentils(c - 0.6, c + 0.6, 7.0, 7.32, 0.3, 0.6, 0.07, 'white');
    if (k === 3) f.blind(low, 'bronze', 0.24); else f.blind(low, 'brick', 0.24); f.surround(low, 'ochre', 0.13, 0.05);
    endBelts(f);
  }

  // --- roofs -----------------------------------------------------------------------------------------------------------------------------------
  const e = 0.3, y0 = NAVE - 0.12, top = 10.4;
  roof(b, [P3(-e + 0.2, y0, FRONT), P3(-e + 0.2, y0, BACK + e), P3(2.53, y0 + 1.3, BACK - 0.6), P3(top, RIDGE, 29.4), P3(top, RIDGE, FRONT)], 'slate');
  roof(b, [P3(W + e - 0.13, y0, FRONT), P3(W + e - 0.13, y0, BACK + e), P3(18.47, y0 + 1.3, BACK - 0.6), P3(top, RIDGE, 29.4), P3(top, RIDGE, FRONT)], 'slate');
  roof(b, [P3(-e + 0.2, y0, BACK + e), P3(2.53, y0, BACK + e), P3(2.53, y0 + 1.3, BACK - 0.6)], 'slate'); roof(b, [P3(W + e - 0.13, y0, BACK + e), P3(18.47, y0, BACK + e), P3(18.47, y0 + 1.3, BACK - 0.6)], 'slate');
  const rim = (k: number) => { const a = half - 2 * half * k / N; return P3(CS + (R + e) * Math.sin(a), y0, CD + (R + e) * Math.cos(a)); };
  roof(b, [P3(-e + 0.2, y0, FRONT), P3(W + e - 0.13, y0, FRONT), P3(W + e - 0.13, y0, BACK + e), P3(-e + 0.2, y0, BACK + e)], 'concrete'); // boarded eaves
  for (let k = 0; k < N; k++) roof(b, [rim(k), rim(k + 1), P3(top, RIDGE, 29.4)], 'slate');
  roof(b, [rim(0), P3(18.47, y0 + 1.3, BACK - 0.6), P3(top, RIDGE, 29.4)], 'slate'); roof(b, [rim(N), P3(2.53, y0 + 1.3, BACK - 0.6), P3(top, RIDGE, 29.4)], 'slate');
  // front block: a hipped roof, with the gable's saddle run into it
  const h0 = -0.35, h1 = W + 0.35, k0 = 4.1, eave = EAVE - 0.02, hr = 20.7;
  roof(b, [P3(h0, eave, h0), P3(h1, eave, h0), P3(W - k0, hr, k0), P3(k0, hr, k0)], 'slate'); roof(b, [P3(h0, eave, FRONT), P3(h1, eave, FRONT), P3(W - k0, hr, k0), P3(k0, hr, k0)], 'slate');
  roof(b, [P3(h0, eave, h0), P3(h0, eave, FRONT), P3(k0, hr, k0)], 'slate'); roof(b, [P3(h1, eave, h0), P3(h1, eave, FRONT), P3(W - k0, hr, k0)], 'slate');
  for (const s of [C0, C1]) roof(b, [P3(MID, gable(MID) + 0.25, -0.3), P3(MID, gable(MID) + 0.25, k0), P3(s, gable(s) + 0.25, k0), P3(s, gable(s) + 0.25, -0.3)], 'slate');
  const flat = new Front(b, P(0, 0), P(W, 0));
  for (const s of [C0, C1]) { const f = new Front(b, s === C0 ? P(s, k0) : P(s, 0), s === C0 ? P(s, 0) : P(s, k0)); f.face(rect(0, k0, EAVE - 0.1, gable(s) + 0.25), [], 0, 'brick'); }
  // chimneys and the two louvred ventilators
  const stack = (s: number, d: number, w: number, y: number, h: number, c: Col, cap: Col) => { flat.box(s - w / 2, s + w / 2, y, h, -d - w / 2, -d + w / 2, c); flat.box(s - w / 2 - 0.1, s + w / 2 + 0.1, h, h + 0.22, -d - w / 2 - 0.1, -d + w / 2 + 0.1, cap); };
  const free = (s: number, d: number, w: number, y: number, h: number, c: Col, cap: Col) => { stack(s, d, w, y, h, c, cap); for (const [lo, hi, g, k] of [[y, h, w, c], [h, h + 0.22, w + 0.2, cap]] as const) new Front(b, P(s + g / 2, d + g / 2), P(s - g / 2, d + g / 2)).face(rect(0, g, lo, hi), [], 0, k); };
  free(1.3, BACK - 0.9, 0.95, 13.5, 16.6, 'brick', 'concrete'); free(19.3, BACK - 0.9, 0.95, 13.5, 16.6, 'brick', 'concrete'); free(18.9, 5.6, 1.0, 18.4, 20.9, 'brick', 'concrete'); free(1.7, 5.6, 1.0, 18.4, 20.9, 'brick', 'concrete');
  for (const [s, d, y] of [[10.4, 29.6, 17.8], [10.4, 13.4, 18.2]]) { free(s, d, 2.1, y, 21.0, 'greyBrick', 'slate'); for (let i = 0; i < 4; i++) flat.box(s - 1.12, s + 1.12, 19.5 + i * 0.36, 19.62 + i * 0.36, -d - 1.12, -d + 1.12, 'slate'); }

  // --- steel veranda and clad stage entrance on the south-east side --------------------------------------------------------------------------
  const v = seNave, L = v.len, V0 = 1.0, V1 = L - 0.3, D = 3.1;
  v.quad([V0, 6.05, D + 0.25], [V1, 6.05, D + 0.25], [V1, 6.66, 0.02], [V0, 6.66, 0.02], 'greyBrick'); v.quad([V1, 5.95, D + 0.25], [V0, 5.95, D + 0.25], [V0, 5.95, 0.02], [V1, 5.95, 0.02], 'copper');
  v.box(V0, V1, 5.8, 6.05, D, D + 0.25, 'copper'); v.box(V0, V1, 0.95, 1.2, 0, D, 'concrete');
  for (let i = 0; i <= 6; i++) { const t = V0 + 0.1 + i * (V1 - V0 - 0.2) / 6; v.box(t - 0.1, t + 0.1, 0, 5.85, D, D + 0.2, 'copper'); }
  for (const [a, c] of [[V0, 8.4], [17.8, V1 - 3.2]]) for (const y of [1.65, 2.1]) v.box(a, c, y, y + 0.05, D + 0.05, D + 0.12, 'copper');
  const A0 = 8.6, A1 = 17.6, AD = 5.6, am = (A0 + A1) / 2, gate: Hole = {t: am, w: 4.6, y0: 0.15, y1: 4.3};
  const end = new Front(b, v.at(A0, AD), v.at(A1, AD)), sideL = new Front(b, v.at(A0, 0), v.at(A0, AD)), sideR = new Front(b, v.at(A1, AD), v.at(A1, 0));
  end.wall([[0, 0], [A1 - A0, 0], [A1 - A0, 6.0], [am - A0, 7.7], [0, 6.0]], [{...gate, t: am - A0}], 'greyBrick'); end.face(outline({...gate, t: am - A0}), [], -0.24, 'dark');
  for (let i = 1; i < 6; i++) end.box(am - A0 - 2.3 + i * 0.77 - 0.03, am - A0 - 2.3 + i * 0.77 + 0.03, 0.15, 4.3, -0.24, -0.18, 'greyBrick');
  for (const f of [sideL, sideR]) { f.face(rect(0, f.len, 0, 6.0), [], 0, 'greyBrick'); f.dentils(0, f.len, 0.2, 5.9, 0.62, 0.12, 0.06, 'slate'); }
  for (const [a, c] of [[0.1, 2.2], [7.0, A1 - A0 - 0.1]]) end.dentils(a, c, 0.2, 5.9, 0.55, 0.12, 0.06, 'slate');
  for (const s of [-1, 1]) { const x = s < 0 ? A0 - 0.25 : A1 + 0.25, a = v.at(am, AD + 0.3), c = v.at(x, AD + 0.3), g = v.at(x, 0.02), h = v.at(am, 0.02); roof(b, [[a[0], 7.95, a[1]], [c[0], 6.05, c[1]], [g[0], 6.05, g[1]], [h[0], 7.95, h[1]]], 'slate'); }
}
