/**
 * Het Ketelhuis, the boiler house of the Westergas works (I. Gosschalk, 1885), now a cinema and cafe.
 *
 * One tall storey of red-brown brick under a tiled roof with a broken pitch. The long fronts have seven bays between flat piers with wall
 * anchors; the wall between the piers lies back under a toothed frieze. Coupled round-arched windows, buff courses, white boxed eaves and
 * white bargeboards. The ends have three tall windows in the middle and a pair on either side. Outline and ridge height: BAG and 3DBAG
 * (independent-cinemas-footprints.json). Fronts measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0) of 2020-01-27:
 * TMX7316010203-001594_pano_0000_000758 (Gosschalklaan), _0001_000067 (Pazzanistraat), _0000_000762 and _0001_000064 (west end),
 * _0001_000071 (east end); film posters and doors checked on 2025_09_29_05_45_16_00032.
 *
 * Native metres from the anchor, x to the east, z to the south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {gasworks, seg} from './gasworks-kit';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Glazing, type Hole, type P2} from './masonry-front-kit';

/** BAG corners, seen from outside from left to right: north front NE-NW, west end NW-SW, south front SW-SE, east end SE-NE. */
const NE: P2 = [11.67, -9.08], NW: P2 = [-11.4, -9.08], SW: P2 = [-11.66, 9.08], SE: P2 = [11.4, 9.08];
const EAVE = 7.36, KZ = 5.7, KY = 11.45, RIDGE = 13.4, OUT = 0.55, VERGE = 0.42;
/** Top of the recessed fields, foot of the frieze teeth and the buff courses. */
const FT = 6.22, COURSES = [1.48, 2.6, 3.76, 4.86];
/** Height of the roof at z. */
const roofY = (z: number) => { const a = Math.abs(z); return a > KZ ? KY - (a - KZ) / (9.08 + OUT - KZ) * (KY - EAVE) : RIDGE - a / KZ * (RIDGE - KY); };

export function buildKetelhuis(b: BuildingTools) {
  const {stripes, arch, sill, eye, portalFrame, lining, pipe} = gasworks(b);
  const north = new Front(b, NE, NW), west = new Front(b, NW, SW), south = new Front(b, SW, SE), east = new Front(b, SE, NE);

  /** Glass with its frame, closed at the edge so that the two hold together. */
  const glazed = (f: Front, h: Hole, g: Glazing, o: number) => { const z = o - (g.depth ?? 0.24), k = g.bar ?? 0.07; f.glaze(h, g, o); f.rim(outline({...h, w: h.w - 2 * k, y0: h.y0 + k, y1: h.y1 - k, rise: h.rise ? h.rise - (h.rise >= h.w / 2 - 1e-6 ? k : 0) : 0}), z, z + 0.06, 'dark', true); };
  /** Thin steel window. */
  const sash = (f: Front, h: Hole, lights: number, transoms: number[], o: number) => glazed(f, h, {lights, transoms, depth: 0.2, bar: 0.045}, o);
  /** Back sheet of a recessed field with its openings, its courses and the buff teeth of the frieze at its head. */
  const field = (f: Front, t0: number, t1: number, top: number, d: number, holes: Hole[], eyes: P2[][], ys: number[], skip: Hole[] = []) => {
    f.face(rect(t0, t1, 0, top), [...holes.map(h => outline(h)), ...eyes], -d, 'brick');
    for (const r of [...holes.map(h => outline(h)), ...eyes]) f.rim(r, -d - 0.24, -d, 'brick', true);
    stripes(f, t0, t1, ys, [...holes, ...skip], -d);
    f.dentils(t0 + 0.02, t1 - 0.02, top - 0.24, top - 0.05, 0.27, 0.42, d - 0.02, 'ochre', -d);
    f.box(t0, t1, top - 0.05, top + 0.02, -d, 0.06, 'red'); f.box(t0, t1, top - 0.34, top - 0.26, -d, -d + 0.08, 'red');
  };
  /** A pair of round-headed windows. */
  const pair = (f: Front, c: number, half: number, w: number, y0: number, y1: number, o: number, transoms: number[]) => [-half, half].map(d => {
    const h = round(c + d, w, y0, y1); return {h, draw: () => { sash(f, h, 2, transoms, o); arch(f, h, 0.24, o); sill(f, h, 'stone', o); }};
  });
  /** Iron wall anchor: a stem with two curled arms. */
  const anchor = (f: Front, t: number, o: number) => {
    f.box(t - 0.035, t + 0.035, 5.2, 6.82, o + 0.06, o + 0.12, 'dark'); f.box(t - 0.07, t + 0.07, 6.72, 6.86, o + 0.05, o + 0.13, 'dark'); f.box(t - 0.08, t + 0.08, 5.16, 5.24, o, o + 0.12, 'dark'); f.box(t - 0.08, t + 0.08, 6.42, 6.5, o, o + 0.12, 'dark');
    for (const s of [-1, 1]) f.prism((s > 0 ? (p: P2[]) => p : (p: P2[]) => p.map(([x, y]) => [-x, y] as P2).reverse())([[0, 6.4], [0.2, 6.52], [0.29, 6.46], [0.31, 6.54], [0.22, 6.62], [0, 6.52]]).map(([x, y]) => [t + x, y] as P2), o + 0.05, o + 0.12, 'dark');
  };
  const poster = (f: Front, t: number, y: number, w: number, h: number, o: number, c: Col, spot: Col) => {
    f.prism(rect(t - w / 2, t + w / 2, y, y + h), o, o + 0.07, 'concrete'); f.patch(t - w / 2 + 0.05, t + w / 2 - 0.05, y + 0.05, y + h - 0.05, o + 0.12, c);
    f.patch(t - w * 0.32, t + w * 0.32, y + h * 0.12, y + h * 0.26, o + 0.17, spot); f.disc(t + w * 0.05, y + h * 0.58, w * 0.22, o + 0.17, spot);
  };

  /** A long front: piers at `piers`, fields between them; everything over the friezes is flush with the piers. */
  const longFront = (f: Front, piers: number[], fields: P2[], d: number) => {
    const L = f.len, putlogs: P2[][] = [];
    for (const [a, z] of fields) { const n = Math.round((z - a) / 0.42); for (let i = 0; i < n; i++) { const t = a + (i + 0.5) * (z - a) / n; putlogs.push(rect(t - 0.06, t + 0.06, 6.52, 6.7)); } }
    f.face(rect(0, L, FT, EAVE + 0.14), putlogs, 0, 'brick');
    for (const p of putlogs) { f.rim(p, -0.09, 0, 'red', true); f.face(p, [], -0.09, 'red'); }
    for (const [a, z] of fields) f.rim(rect(a, z, 0, FT), -d, 0, 'brick', true, (p, q) => p[1] === 0 && q[1] === 0);
    const edges = [0, ...fields.flat(), L];
    for (let i = 0; i < edges.length; i += 2) { f.patch(edges[i], edges[i + 1], 0, FT, 0, 'brick'); stripes(f, edges[i], edges[i + 1], COURSES, []); f.box(edges[i], edges[i + 1], FT - 0.24, FT - 0.05, 0, 0.05, 'ochre'); }
    for (const p of piers) anchor(f, p, 0);
    // white boxed eaves on brackets, a gutter pipe bracket over every pier
    f.dentils(0.15, L - 0.15, 7.0, EAVE - 0.18, 0.7, 0.15, 0.24, 'greyBrick');
    f.run([[0, EAVE - 0.18], [0.4, EAVE - 0.18], [0.44, EAVE - 0.14], [0.44, EAVE + 0.02], [0.6, EAVE + 0.02], [0.6, EAVE + 0.14], [0, EAVE + 0.14]], -VERGE, L + VERGE, 'greyBrick');
  };

  // --- Gosschalklaan ------------------------------------------------------------------------------------------------------------------------
  {
    const f = north, d = 0.2, piers = [3.4, 6.85, 10.25, 13.7, 17.1, 20.5], F: P2[] = [[0.75, 3.1], ...piers.map((p, i) => [p + 0.3, (piers[i + 1] ?? 22.75) - 0.3] as P2)];
    longFront(f, piers, F, d); const mid = F.map(([a, z]) => (a + z) / 2);
    const door: Hole = {t: 1.97, w: 0.96, y0: 0.04, y1: 2.25}; field(f, ...F[0], FT, d, [door], [], COURSES); f.patch(1.49, 2.45, 0.04, 2.25, -d - 0.2, 'bronze'); f.box(2.28, 2.34, 0.95, 1.15, -d - 0.2, -d - 0.12, 'stone'); f.box(1.45, 2.49, 0, 0.1, -d - 0.24, -d + 0.1, 'stone');
    f.box(0.9, 1.55, 2.82, 3.06, -d, -d + 0.06, 'blue');
    for (const i of [1, 4, 5]) {
      const w = pair(f, mid[i], 0.6, 0.78, 2.76, 5.28, -d, [3.36, 3.94, 4.52]); field(f, ...F[i], FT, d, w.map(q => q.h), [], COURSES); w.forEach(q => q.draw());
      const [p, q] = [['green', 'ochre'], [], [], ['bronze', 'green'], ['pink', 'ochre']][i - 1] as [Col, Col];
      poster(f, mid[i] - 0.8, 1.02, 0.76, 1.06, -d, p, 'white'); poster(f, mid[i] + 0.85, 1.02, 0.76, 1.06, -d, q, 'white');
    }
    // bay with the film banner over a blind arch
    const low = seg(mid[2], 2.5, 0, 2.02, 0.42); field(f, ...F[2], FT, d, [low], [], COURSES, [{t: mid[2], w: 2.6, y0: 2.4, y1: 5.8}]); f.blind(low, 'brick', 0.12, -d); f.hood(low, 'red', 0.3, 0.06, 0, -d);
    f.prism(rect(mid[2] - 1.15, mid[2] + 1.15, 2.5, 5.74), -d + 0.02, -d + 0.14, 'concrete'); f.patch(mid[2] - 1.08, mid[2] + 1.08, 2.57, 5.67, -d + 0.19, 'sandstone');
    f.patch(mid[2] - 1.08, mid[2] + 1.08, 2.57, 3.1, -d + 0.24, 'pink'); f.disc(mid[2] + 0.1, 3.95, 0.62, -d + 0.24, 'ochre', 20); strokeLetters(f, 'FILM', mid[2], 5.08, -d + 0.25, 0.55, 'pink', 1.75, 0.1);
    // wide steel-framed entrance
    const gates = [-0.66, 0.66].map(q => ({t: mid[3] + q, w: 1.24, y0: 0.1, y1: 2.76}) as Hole); field(f, ...F[3], FT, d, gates, [], COURSES);
    f.box(mid[3] - 1.34, mid[3] + 1.34, 2.76, 3.08, -d, -d + 0.07, 'copper'); gates.forEach(h => glazed(f, h, {lights: 2, transoms: [0.62, 1.16, 1.7, 2.24], depth: 0.2, bar: 0.05}, -d)); for (const s of [-1, 0, 1]) f.box(mid[3] + s * 1.32 - 0.05, mid[3] + s * 1.26 + 0.05, 0.1, 2.76, -d, -d + 0.07, 'copper');
    f.box(mid[3] - 0.3, mid[3] + 0.3, 3.4, 3.52, -d, -d + 0.16, 'greyBrick');
    const small = pair(f, mid[6], 0.48, 0.52, 1.66, 2.88, -d, [2.0, 2.36]); field(f, ...F[6], FT, d, small.map(q => q.h), [], COURSES); small.forEach(q => q.draw());
  }

  // --- Pazzanistraat ------------------------------------------------------------------------------------------------------------------------
  {
    const f = south, d = 0.3, piers = [2.95, 6.33, 9.71, 13.09, 16.47, 19.85], F: P2[] = [[0.55, 2.65], ...piers.map((p, i) => [p + 0.3, (piers[i + 1] ?? 22.75) - 0.3] as P2)];
    longFront(f, piers, F, d); const mid = F.map(([a, z]) => (a + z) / 2);
    // end bays: a round window over a low arch, with the name stone on the left and a steel door on the right
    for (const i of [0, 6]) {
      const c = mid[i], a = seg(c, 1.5, 0, 2.78, 0.3), o = eye(f, c, 4.92, 0.42, -d); field(f, ...F[i], FT, d, [i ? {t: c, w: 0.9, y0: 0.1, y1: 2.2} : a], [o], COURSES, [{t: c, w: 1.9, y0: 2.3, y1: 3.1}, {t: c, w: 1.35, y0: 4.2, y1: 5.7}]); f.hood(a, 'red', 0.26, 0.06, 0, -d);
      if (i) { f.patch(c - 0.45, c + 0.45, 0.1, 2.2, -d - 0.2, 'bronze'); f.box(c + 0.28, c + 0.34, 0.95, 1.15, -d - 0.2, -d - 0.1, 'stone'); f.box(c - 0.2, c + 0.2, 2.36, 2.48, -d, -d + 0.14, 'greyBrick'); }
      else { f.blind(a, 'brick', 0.12, -d); strokeLetters(f, 'KETELHUIS', c, 2.18, -d - 0.06, 0.17, 'bronze', 1.05, 0.12); }
    }
    for (const i of [1, 2, 4, 5]) {
      // a tall brick slot holds the arched window, a pale panel and, left of the door, a lower window
      const lower = i < 3, holes = [-0.57, 0.57].map(q => round(mid[i] + q, 0.76, lower ? 0.92 : 2.2, 5.24)); field(f, ...F[i], FT, d, holes, [], COURSES);
      for (const h of holes) {
        const up = {...h, y0: 2.72}; sash(f, up, 2, [3.3, 3.88, 4.46], -d); arch(f, h, 0.26, -d); f.patch(h.t - 0.38, h.t + 0.38, 2.2, 2.72, -d - 0.1, 'stone'); f.quad([h.t - 0.38, 2.72, -d - 0.1], [h.t + 0.38, 2.72, -d - 0.1], [h.t + 0.38, 2.72, -d - 0.24], [h.t - 0.38, 2.72, -d - 0.24], 'stone');
        if (lower) { f.quad([h.t - 0.38, 2.2, -d - 0.24], [h.t + 0.38, 2.2, -d - 0.24], [h.t + 0.38, 2.2, -d - 0.1], [h.t - 0.38, 2.2, -d - 0.1], 'stone'); sash(f, {t: h.t, w: h.w, y0: 0.92, y1: 2.2}, 3, [1.35, 1.78], -d); sill(f, h, 'stone', -d); }
        else poster(f, h.t, 1.1, 0.74, 1.02, -d, h.t < mid[i] ? 'green' : 'ochre', 'white');
      }
    }
    // grey arched portal: small-paned window over two steel doors with portholes
    const c = mid[3], g = seg(c, 1.84, 0.04, 5.1, 0.32), P = seg(c, 2.44, 0, 5.46, 0.42); field(f, ...F[3], FT, d, [P], [], COURSES);
    const ring = outline(P, 0, 12), hole = outline(g, 0, 12); f.face(ring, [hole], -d + 0.07, 'concrete'); f.rim(ring, -d - 0.05, -d + 0.07, 'concrete'); f.rim(hole, -d - 0.4, -d + 0.07, 'concrete', true);
    glazed(f, {...g, y0: 2.62}, {lights: 5, transoms: [3.22, 3.8, 4.36], depth: 0.38, bar: 0.05}, -d); f.box(c - 0.92, c + 0.92, 2.46, 2.64, -d - 0.4, -d - 0.22, 'concrete');
    f.patch(c - 0.92, c + 0.92, 0.04, 2.46, -d - 0.36, 'bronze'); f.box(c - 0.03, c + 0.03, 0.04, 2.46, -d - 0.36, -d - 0.3, 'dark'); for (const s of [-1, 1]) { f.disc(c + s * 0.46, 1.74, 0.2, -d - 0.3, 'concrete', 16); f.disc(c + s * 0.46, 1.74, 0.15, -d - 0.25, 'red', 16); f.box(c + s * 0.14 - 0.02, c + s * 0.14 + 0.02, 1.0, 1.3, -d - 0.36, -d - 0.26, 'stone'); }
    f.box(c - 0.91, c + 0.91, 0, 0.1, -d - 0.4, -d + 0.2, 'stone');
    // film board and the lit name sign
    f.prism(rect(piers[3] - 0.4, piers[3] + 0.4, 0.75, 2.8), 0, 0.08, 'dark'); strokeLetters(f, 'KETEL', piers[3] - 0.12, 2.62, 0.14, 0.14, 'white', 0.42, 0.12); strokeLetters(f, 'HUIS', piers[3] - 0.16, 2.44, 0.14, 0.14, 'white', 0.34, 0.12);
    for (let i = 0; i < 9; i++) f.patch(piers[3] - 0.32, piers[3] + (i % 3 ? 0.2 : 0.05), 1.0 + i * 0.14, 1.045 + i * 0.14, 0.13, 'greyBrick');
    f.box(piers[2] - 0.09, piers[2] + 0.09, 3.3, 3.62, 0.12, 0.86, 'greyBrick'); f.box(piers[2] - 0.025, piers[2] + 0.025, 3.42, 3.47, 0, 0.13, 'dark');
    for (const s of [-1, 1]) { const q = new Front(b, f.at(piers[2] + s * 0.09, s > 0 ? 0.86 : 0.12), f.at(piers[2] + s * 0.09, s > 0 ? 0.12 : 0.86)); strokeLetters(q, 'KETELHUIS', q.len / 2, 3.46, 0.03, 0.15, 'dark', 0.62, 0.12); }
  }

  // --- the two ends ------------------------------------------------------------------------------------------------------------------------
  const end = (f: Front, isEast: boolean) => {
    const L = f.len, m = L / 2, d = 0.22, side: P2[] = [[0.95, 4.75], [L - 4.75, L - 0.95]], C: P2 = [m - 3.75, m + 3.75], ys = [...COURSES, 5.98];
    const y = (t: number) => roofY((t - m) * 18.16 / L) - 0.12, tops: P2[] = [[L, EAVE], [m + KZ, y(m + KZ)], [m, y(m)], [m - KZ, y(m - KZ)], [0, EAVE]];
    for (const [a, z] of [[0, side[0][0]], [side[0][1], C[0]], [C[1], side[1][0]], [side[1][1], L]]) f.patch(a, z, 0, 7.1, 0, 'brick');
    f.face([[0, 7.1], [C[0], 7.1], [C[0], 9.72], [C[1], 9.72], [C[1], 7.1], [L, 7.1], ...tops], [], 0, 'brick');
    for (const [r, top] of [[side[0], 7.1], [side[1], 7.1], [C, 9.72]] as const) f.rim(rect(...r, 0, top), -d, 0, 'brick', true, (p, q) => p[1] === 0 && q[1] === 0);
    const three = [-1.98, 0, 1.98].map(t => round(m + t, 1.36, 4.86, 8.66)); field(f, ...C, 9.72, d, three, [], [...ys, 8.02]);
    for (const h of three) { arch(f, h, 0.28, -d); sill(f, h, 'stone', -d); glazed(f, h, {lights: 3, transoms: [5.5, 6.14, 6.78, 7.42, 8.0], depth: 0.2, bar: 0.05}, -d); }
    side.forEach(([a, z], k) => {
      const c = (a + z) / 2, w = pair(f, c, 0.6, 0.72, 3.84, 6.2, -d, [4.4, 4.96, 5.5]), more: Hole[] = [], low = seg(c, 1.5, 0, 2.7, 0.24), sq: Hole = {t: c - 0.35, w: 0.6, y0: 1.36, y1: 2.0}, slits = [-0.45, 0.45].map(q => ({t: c + q, w: 0.52, y0: 1.52, y1: 2.6}) as Hole);
      if (isEast) more.push(k ? sq : low); else if (!k) more.push(...slits);
      field(f, a, z, 7.1, d, [...w.map(q => q.h), ...more], [], ys); w.forEach(q => q.draw());
      if (isEast && !k) { f.blind(low, 'brick', 0.12, -d); f.hood(low, 'red', 0.26, 0.06, 0, -d); }
      if (isEast && k) { sash(f, sq, 1, [], -d); sill(f, sq, 'stone', -d); }
      if (!isEast && !k) slits.forEach(h => { sash(f, h, 1, [2.05], -d); sill(f, h, 'stone', -d); });
    });
    for (const [a, z] of [[0, side[0][0]], [side[0][1], C[0]], [C[1], side[1][0]], [side[1][1], L]]) stripes(f, a, z, ys, []);
    // courses of the gable over the friezes, up to the bargeboards
    for (const [q, cut] of [[8.02, true], [9.56, true], [10.95, false]] as const) { const half = (h: number) => { let t = 9.08; while (roofY(t) - 0.3 < h) t -= 0.02; return t; }, r = Math.min(m - 0.1, half(q + 0.17)); stripes(f, m - r, cut ? C[0] : m + r, [q], []); if (cut) stripes(f, C[1], m + r, [q], []); }
    for (const s of [-1, 1]) { const t = m + s * 6.0; f.box(t - 0.22, t + 0.22, 8.72, 8.78, 0.05, 0.11, 'dark'); f.box(m + s * 0.02 - 0.03, m + s * 0.02 + 0.03, 11.9, 12.4, 0.05, 0.11, 'dark'); }
    // bargeboard: white face, brown boarding under it
    const P: P2[] = [[-OUT, EAVE], [m - KZ, KY], [m, RIDGE], [m + KZ, KY], [L + OUT, EAVE]];
    for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]]; f.prism([[p[0], p[1] - 0.24], [q[0], q[1] - 0.24], [q[0], q[1] + 0.12], [p[0], p[1] + 0.12]], VERGE - 0.06, VERGE + 0.02, 'greyBrick'); f.quad([p[0], p[1] - 0.12, 0], [q[0], q[1] - 0.12, 0], [q[0], q[1] - 0.12, VERGE - 0.06], [p[0], p[1] - 0.12, VERGE - 0.06], 'gold'); }
    // zinc downpipes from the gutters
    for (const t of [0.5, L - 0.5]) f.column(t, 0.16, 0, 6.98, 0.06, 'concrete', 8);
    for (const s of [0, 1]) f.prism(rect(s ? L - 0.56 : -OUT + 0.05, s ? L + OUT - 0.05 : 0.56, 6.96, 7.14), 0.06, 0.26, 'concrete');
  };
  end(west, false); end(east, true);
  { const f = east; f.box(7.4, 8.55, 2.82, 3.06, -0.22, -0.14, 'dark'); strokeLetters(f, 'KETELHUIS', 7.97, 2.94, -0.09, 0.12, 'white', 0.9, 0.1); }

  // --- roof ------------------------------------------------------------------------------------------------------------------------------------
  // tiles over both pitches, following the slightly skewed BAG ends; `yy` lifts the sheet over the wall heads
  const xW = (z: number) => NW[0] + (SW[0] - NW[0]) * (z + 9.08) / 18.16 - VERGE + 0.04, xE = (z: number) => NE[0] + (SE[0] - NE[0]) * (z + 9.08) / 18.16 + VERGE - 0.04;
  const Z = 9.08 + OUT, line: P2[] = [[-Z, EAVE], [-KZ, KY], [0, RIDGE], [KZ, KY], [Z, EAVE]];
  const slab = new T.ExtrudeGeometry(new T.Shape([...line.map(([z, y]) => new T.Vector2(z, y + 0.1)), ...[...line].reverse().map(([z, y]) => new T.Vector2(z, y - 0.02))]), {depth: 1, bevelEnabled: false}), v = slab.getAttribute('position');
  for (let i = 0; i < v.count; i++) { const [z, y, k] = [v.getX(i), v.getY(i), v.getZ(i)]; v.setXYZ(i, xW(z) + (1 - k) * (xE(z) - xW(z)), y, z); }
  const tiles = slab.index ? slab.toNonIndexed() : slab; tiles.deleteAttribute('uv'); tiles.computeVertexNormals(); b.add(tiles, 'slate');
  for (const s of [-1, 1]) roof(b, [[xW(0), RIDGE + 0.04, s * 0.16], [xE(0), RIDGE + 0.04, s * 0.16], [xE(0), RIDGE + 0.2, 0], [xW(0), RIDGE + 0.2, 0]], 'copper');
}
