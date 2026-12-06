import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {healShell, outerRuns, type Run, type Shell} from './harmoniehof-builder';
import noordSource from './cooperatiehof-noord-footprints.json';
import westSource from './cooperatiehof-west-footprints.json';
import oostSource from './cooperatiehof-oost-footprints.json';
import coopSource from './cooperatiehof-footprints.json';

/**
 * The block round the Coöperatiehof (P.L. Kramer, 1925-28; rijksmonument 527804, ordekaart 10760), De Pijp: the 3-4 storey
 * workers' flats and shops that enclose the court houses (`cooperatiehof`, 527805). Split by front to stay in budget, each a
 * merged 3DBAG LoD2.2 shell of its BAG panden (multi-pand-shell-prepare.ts, healed as the Harmoniehof blocks):
 *  - cooperatiehof-noord: the 110 m north front (7 panden), four storeys over shops, the stair axes every 14.6 m with white
 *    louvred stair oriels on corbelled wavy brick and open stair porches, a plastered attic with a row of small top lights;
 *  - cooperatiehof-west / -oost: the 80 m west and east fronts with the short SW / SE fronts (16 panden each), three storeys and
 *    the plastered attic, coupled two- and three-light windows round a white plaster pier, paired dark doors in white frames,
 *    and the taller gate buildings over the passages into the court (straight top, white cornice).
 * Register 527804 (verbatim in artifacts/blocks/outer-block-briefs/co0-brief.md): plastered attic with bead and slightly concave
 * cornice and series of small rectangular top-hung lights; coupled two- or three-light windows; special piers of rounded
 * plasterwork; the higher gate buildings, corners and the corner near the Tellegen monument end straight under a simple white
 * painted wooden cornice. Heights are read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m) as fractions of
 * each wall's 3DBAG top: north cooperatiehof-noord w01-347 (recording_2025-09-29_06-46-33_00490) and con31 w01-347; the low
 * fronts co0 w01-197 (recording_2025-09-29_06-46-33_01282), cooperatiehof-west w01-258, coe16 w01-138; the gates cow38 w01-257
 * and coe37 w01-258. Passage outlines from scripts/data/passages/passage-pieces.geojson (the `:2` piece over each gate).
 * Not modelled: the corner oriels and rounded corners beyond the 3DBAG outline, the rooftop rooms' doors, flag holders,
 * downpipes, the court-side elevations (no public view: drawn as an inferred grid).
 */
type Kind = 'low' | 'tall' | 'top';
type Gate = {street: [P2, P2]; court: [P2, P2]; h: number};
const C = {brick: 'brick', white: 'stone', frame: 'frame', door: 'dark', plinth: 'greyBrick', zinc: 'slate'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts>): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.07, frame: C.frame, ...o});
/** Piece kind by its 3DBAG top: the three-storey fronts with attic (11.6 m), the four-storey north front with attic (14.8 m),
 * the gate buildings and high corners (16-18.5 m) with a straight top. */
export function kindOf(h: number): Kind {
  return h >= 15.3 ? 'top' : h >= 12.9 ? 'tall' : 'low';
}
/** Storey rows (fractions of the wall top) per kind, from the crops. */
const ROWS: Record<'low' | 'tall', [number, number][]> = {
  low: [[0.32, 0.45], [0.574, 0.713]],                       // co0 w01-197: 3.9-5.5 and 7.0-8.7 m under a 12.2 m top
  tall: [[0.263, 0.374], [0.464, 0.576], [0.665, 0.777]],    // north w01-347: 3.65-5.2, 6.45-8.0, 9.25-10.8 under 13.9 m
};
/** Bottom of the plastered attic (fraction of the top) and its row of small top lights. */
const ATTIC: Record<'low' | 'tall', {y0: number; lights: [number, number]}> = {
  low: {y0: 0.9, lights: [0.915, 0.945]},
  tall: {y0: 0.906, lights: [0.918, 0.945]},
};
/** North: the shop fascia (white plaster band) and the shop windows under it. */
const FASCIA: [number, number] = [0.187, 0.223], SHOP: [number, number] = [0.04, 0.18];
/** The low fronts' module: a coupled window (three-light 2.3 m, white pier 0.35 m, two-light 1.3 m) per 6.8 m; a wide ground
 * window under the three-light, paired doors under the two-light. */
const MOD = 6.8, W3 = 2.3, PIER = 0.35, W2 = 1.3, DOORS = 1.95;
/** The north module: a stair axis every 14.6 m; two-light windows (1.45 m) 2.25 m and three-light (2.1 m) 5.3 m either side. */
const STAIR = 14.6, N2 = 1.45, N3 = 2.1;

/** Centres of the low module's coupled windows on a piece [p, q]: as many 6.8 m modules as fit, centred; odd ones mirrored. */
export function lowModules(p: number, q: number): {c: number; flip: boolean}[] {
  const L = q - p;
  if (L < W3 + W2 + PIER + 0.6) return [];
  const n = Math.max(1, Math.round(L / MOD)), P = L / n;
  return Array.from({length: n}, (_, k) => ({c: p + (k + 0.5) * P, flip: k % 2 === 1}));
}
/** The north module on a piece [p, q]: stair axes at the middle of each 14.6 m bay, windows either side of them. */
export function stairAxes(p: number, q: number): {stairs: number[]; wins: {s: number; w: number}[]} {
  const L = q - p, n = Math.max(1, Math.round(L / STAIR)), P = L / n;
  const stairs = Array.from({length: n}, (_, k) => p + (k + 0.5) * P);
  const wins: {s: number; w: number}[] = [];
  for (const s of stairs) for (const [d, w] of [[2.25, N2], [5.3, N3]] as const) for (const sg of [-1, 1]) wins.push({s: s + sg * d, w});
  return {stairs, wins: wins.filter(o => o.s - o.w / 2 >= p + 0.3 && o.s + o.w / 2 <= q - 0.3)};
}

/** A gate edge on run `e`: its centre along the run and its width, when it lies on the run's plane. */
function gateOn(e: Run, edge: [P2, P2]): {s: number; w: number} | null {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], m: P2 = [(edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2];
  const d = (m[0] - e.a[0]) * e.n[0] + (m[1] - e.a[1]) * e.n[1], s = (m[0] - e.a[0]) * u[0] + (m[1] - e.a[1]) * u[1];
  const w = Math.hypot(edge[1][0] - edge[0][0], edge[1][1] - edge[0][1]);
  return Math.abs(d) < 0.8 && s > w / 2 && s < e.len - w / 2 ? {s, w} : null;
}

/** The spans [p, q] along run `e` of the pand outlines standing on it (vertices within 0.6 m of its plane), longest first
 * where two overlap; the modules are laid out per house, as built, not per 3DBAG wall piece. */
export function pandSpans(e: Run, rings: number[][][]): [number, number][] {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len], out: [number, number][] = [];
  for (const r of rings) {
    const ss = r.filter(v => Math.abs((v[0] - e.a[0]) * e.n[0] + (v[1] - e.a[1]) * e.n[1]) < 0.6).map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]);
    if (ss.length < 2) continue;
    const p = Math.max(0, Math.min(...ss)), q = Math.min(e.len, Math.max(...ss));
    if (q - p >= 2.5) out.push([p, q]);
  }
  return out.sort((x, y) => x[0] - y[0]).filter((s, k, a) => !a.some((o, j) => j !== k && o[0] <= s[0] + 0.3 && o[1] >= s[1] - 0.3 && o[1] - o[0] > s[1] - s[0]));
}

/** The smallest slide (0.05 m steps, up to `max`) that puts a `w`-wide opening centred near `s` on one piece, 0.12 m clear of
 * its ends; the piece index and the new centre, or null. */
export function fitOn(pieces: {p: number; q: number}[], s: number, w: number, max = 0.6): {s: number; k: number} | null {
  for (let step = 0; step * 0.05 <= max + 1e-9; step++) for (const x of step ? [s - step * 0.05, s + step * 0.05] : [s]) {
    const k = pieces.findIndex(pc => x - w / 2 >= pc.p + 0.12 && x + w / 2 <= pc.q - 0.12);
    if (k >= 0) return {s: x, k};
  }
  return null;
}

function front(i: number, e: Run, gates: Gate[], rings: number[][][]): Front {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
  const gateHoles: {s: number; w: number; h: number; depth: number}[] = [];
  for (const g of gates) {
    const st = gateOn(e, g.street), ct = gateOn(e, g.court);
    const len = Math.hypot((g.court[0][0] + g.court[1][0] - g.street[0][0] - g.street[1][0]) / 2, (g.court[0][1] + g.court[1][1] - g.street[0][1] - g.street[1][1]) / 2);
    if (st) gateHoles.push({...st, w: st.w - 0.2, h: g.h, depth: len + 0.04});
    if (ct) gateHoles.push({...ct, w: ct.w - 0.2, h: g.h, depth: 0.04});
  }
  const wins: Win[][] = pieces.map(() => []), extras: ((b: BuildingTools, F: FR) => void)[] = [];
  const clearOfGate = (s: number, w: number) => gateHoles.every(g => Math.abs(s - g.s) > g.w / 2 + w / 2 + 0.6);
  for (const g of gateHoles) { const f = fitOn(pieces, g.s, g.w, 0); if (f) wins[f.k].push({s: g.s, w: g.w, y: [0.05, g.h], o: {depth: g.depth, back: null, edge: 0}}); }
  const hAt = (s: number) => (pieces.find(pc => s >= pc.p && s <= pc.q) ?? pieces[0])?.h ?? 0;
  const spans = pandSpans(e, rings);
  for (const [p, q] of spans.length ? spans : pieces.map(pc => [pc.p, pc.q] as [number, number])) {
    const kind = kindOf(hAt((p + q) / 2));
    if (kind === 'low') {
      for (const {c, flip} of lowModules(p, q)) {
        const f = fitOn(pieces, c, W3 + PIER + W2);
        if (!f) continue;
        const h = pieces[f.k].h, sg = flip ? -1 : 1;
        // x3 / x2: the three- and two-light centres (the three-light on the left, or on the right in a mirrored module)
        const x3 = f.s - sg * (PIER / 2 + W3 / 2) + sg * (W3 - W2) / 2, x2 = x3 + sg * (W3 / 2 + PIER + W2 / 2), ps = x3 + sg * (W3 / 2 + PIER / 2);
        for (const [a, c1] of ROWS.low) {
          const y: [number, number] = [a * h, c1 * h];
          wins[f.k].push({s: x3, w: W3, y, o: WIN({cols: 3, bars: [0.7 * (y[1] - y[0])]})}, {s: x2, w: W2, y, o: WIN({cols: 2, bars: [0.7 * (y[1] - y[0])]})});
        }
        // ground: a wide window under the three-light, the paired doors under the two-light (0.2 m of brick between)
        const xd = x2 + sg * 0.15;
        if (clearOfGate(x3, W3)) wins[f.k].push({s: x3, w: W3, y: [0.057 * h, 0.19 * h], o: WIN({cols: 3})});
        if (clearOfGate(xd, DOORS) && fitOn(pieces, xd, DOORS, 0)) wins[f.k].push({s: xd, w: DOORS, y: [0.05, 0.197 * h], o: {depth: 0.2, frame: C.white, edge: 0.1, back: C.door, cols: 2, bar: 0.1}});
        // the white plaster pier between the coupled lights (register: afgerond pleisterwerk), over both upper rows, 12 cm proud
        // (at 7 cm a 3DBAG piece standing 5 cm proud of the run's mean plane left the pier 2 cm in front of its brick), 4 cm
        // narrower each side than the brick between the lights so its sides stand clear of the reveals' planes
        extras.push((b, F) => { for (const [a, c1] of ROWS.low) slab(b, F.f, ps, a * h, PIER - 0.08, (c1 - a) * h, 0.12, C.white); });
      }
    } else if (kind === 'tall') {
      const {stairs, wins: ws} = stairAxes(p, q);
      for (const w of ws) {
        const f = fitOn(pieces, w.s, w.w);
        if (!f) continue;
        const h = pieces[f.k].h;
        for (const [a, c1] of ROWS.tall) {
          const y: [number, number] = [a * h, c1 * h];
          wins[f.k].push({s: f.s, w: w.w, y, o: WIN({cols: w.w > 1.8 ? 3 : 2, bars: [0.72 * (y[1] - y[0])]})});
        }
        // the white-framed shop windows and house doors under the fascia
        const sw = Math.min(2.4, w.w + 0.5), g = fitOn(pieces, f.s, sw, 0);
        if (g && stairs.every(s => Math.abs(f.s - s) > 0.85 + sw / 2 + 0.1)) wins[g.k].push({s: f.s, w: sw, y: [SHOP[0] * h, SHOP[1] * h], o: WIN({cols: 3, frame: C.white, edge: 0.1})});
      }
      for (const s of stairs) {
        const f = fitOn(pieces, s, 1.9);
        if (!f) continue;
        const h = pieces[f.k].h;
        // the open stair porch on the axis, then the white louvred stair oriel at each storey on corbelled brick
        wins[f.k].push({s: f.s, w: 1.7, y: [0.05, FASCIA[0] * h - 0.05], o: {depth: 1.2, back: C.door, edge: 0}});
        extras.push((b, F) => {
          for (const [a, c1] of ROWS.tall) {
            const y0 = (a + 0.25 * (c1 - a)) * h;
            slab(b, F.f, f.s, y0, 1.8, 0.75, 0.5, C.white);
            for (let k = 0; k < 3; k++) ledgeStrip(b, F.f, f.s, y0 + 0.16 + k * 0.17, 1.5, 0.06, 0.07, C.zinc, 0.5);   // 7 cm proud: at 3 cm the slats z-fight the box face
            for (let k = 0; k < 3; k++) slab(b, F.f, f.s, y0 - 0.3 * (k + 1), 1.4 - 0.25 * k, 0.3, 0.36 - 0.11 * k, C.brick);
          }
        });
      }
    } else {
      // gate buildings and high corners: a column grid on a 2.9 m pitch, the rows on a 3 m storey to 1.2 m under the top
      const n = Math.max(1, Math.floor((q - p - 0.6) / 2.9)), P = (q - p) / n;
      for (let k = 0; k < n; k++) {
        const w = Math.min(2.0, P - 0.7);
        const f = w >= 0.8 ? fitOn(pieces, p + (k + 0.5) * P, w) : null;
        if (!f) continue;
        const h = pieces[f.k].h, s = f.s;
        for (let y0 = 3.9; y0 + 1.6 <= h - 1.2; y0 += 3.0) if (gateHoles.every(g => y0 > g.h + 0.6 || Math.abs(s - g.s) >= g.w / 2 + w / 2 + 0.2)) wins[f.k].push({s, w, y: [y0, y0 + 1.6], o: WIN({cols: w > 1.7 ? 3 : 2, bars: [1.15]})});
        if (clearOfGate(s, w)) wins[f.k].push({s, w, y: [0.6, 2.3], o: WIN({cols: w > 1.7 ? 3 : 2})});
      }
    }
  }
  const segs: Seg[] = pieces.map((pc, k) => {
    const kind = kindOf(pc.h), {p, q, h} = pc;
    if (kind !== 'top') {
      // the attic's small top lights, 0.62 m on a 1.25 m pitch along the piece
      const A = ATTIC[kind], ly: [number, number] = [A.lights[0] * h, A.lights[1] * h], m = Math.max(0, Math.floor((q - p - 0.6) / 1.25));
      for (let j = 0; j < m; j++) wins[k].push({s: p + (j + 0.5) * (q - p) / m, w: 0.62, y: ly, o: {depth: 0.1, edge: 0.04, frame: C.frame}});
    }
    extras.push((b, F) => {
      const t0 = Math.max(0.1, p), t1 = Math.min(F.len - 0.1, q);
      if (t1 - t0 < 0.3) return;
      // the roof edge: a white painted cornice on the straight tops, the attic's slightly projecting lip elsewhere; the north
      // front's shop fascia; the gate's white lintel beam standing out as a shallow canopy
      if (kind === 'top') longBand(b, F, t0, t1, h - 0.35, h + 0.05, 0.22, C.white);
      else longBand(b, F, t0, t1, h - 0.12, h + 0.05, 0.14, C.white);
      if (kind === 'tall') longBand(b, F, t0, t1, FASCIA[0] * h, FASCIA[1] * h, 0.08, C.white);
      for (const g of gateHoles) if (g.depth > 1 && g.s > p && g.s < q) slab(b, F.f, g.s, g.h, g.w + 0.8, 0.4, 0.45, C.white);
    });
    // a wall standing above the piece's top (the high corner over a 14.7 m front) is drawn as shell in the last band's colour:
    // brick, not the attic's white
    return {s: [p, q], bands: kind === 'top' ? [[99, C.brick]] : [[ATTIC[kind].y0 * h, C.brick], [h + 0.02, C.white], [99, C.brick]], wins: wins[k]};
  });
  if (!segs.length) segs.push({s: [0, e.len], bands: [[99, C.brick]], wins: []});
  return {tag: `o${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))};
}

/** The court sides (no public view; the court houses stand in front): a plain grid of two-light windows on three storeys. */
const court = (yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: [[0.6, 2.2] as [number, number], ...[3.3, 6.2, 9.1].map((y): [number, number] => [y, y + 1.4])].filter(y => y[1] < yt - 0.5).map(y => ({y, pitch: 3.4, w: 1.4, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});

function build(b: BuildingTools, raw: Shell, gates: Gate[]) {
  const src = healShell(raw);
  // the court centre (the Coöperatiehof anchor) in this shell's frame: runs facing it are court sides
  const co = coopSource as unknown as {anchorRD: number[]}, r = raw as unknown as {anchorRD: number[]};
  const hof: P2 = [co.anchorRD[0] - r.anchorRD[0], -(co.anchorRD[1] - r.anchorRD[1])];
  const faces = (n: P2, x: number, z: number) => n[0] * (hof[0] - x) + n[1] * (hof[1] - z) > 0;
  const runs = outerRuns(src).filter(e => e.len >= 1.6 && !faces(e.n, (e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2));
  const fronts = runs.map((e, i) => front(i, e, gates, src.nativeRings));
  // the gates' court edges: their holes on the court walls (court runs otherwise take the inferred grid)
  const courtRuns = outerRuns(src).filter(e => e.len >= 1.6 && faces(e.n, (e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2) && gates.some(g => gateOn(e, g.court)));
  fronts.push(...courtRuns.map((e, i) => front(100 + i, e, gates, src.nativeRings)));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.zinc, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    zoned: w => (faces(w.n, w.cx, w.cz) && w.yt - w.yb > 5 && w.len > 2.2 ? court(w.yt) : null),
    plain: w => w.yt - w.yb < 4 || w.len < 2.2,
  });
}

/** The gates (passage-pieces.geojson `:2`, in each shell's frame): street edge, court edge, clear height. */
const WEST_GATES: Gate[] = [{street: [[-3.2, 15.4], [-2.4, 18.9]], court: [[7.3, 13.1], [8.1, 16.6]], h: 3.5}];
const OOST_GATES: Gate[] = [{street: [[12.0, 18.7], [13.2, 24.1]], court: [[1.4, 21.1], [2.7, 26.4]], h: 4.5}];

export const buildCooperatiehofNoord = (_w: number, _d: number, b: BuildingTools) => build(b, noordSource as unknown as Shell, []);
export const buildCooperatiehofWest = (_w: number, _d: number, b: BuildingTools) => build(b, westSource as unknown as Shell, WEST_GATES);
export const buildCooperatiehofOost = (_w: number, _d: number, b: BuildingTools) => build(b, oostSource as unknown as Shell, OOST_GATES);
