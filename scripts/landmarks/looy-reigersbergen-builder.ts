import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, slab} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, type P2, type Win, type Zone, type WallGeom} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropBackToBack} from './eldering-dacosta-builder';
import kadeSource from './looy-hugo-de-grootkade-footprints.json';
import vrsSource from './looy-van-reigersbergenstraat-footprints.json';
import vhsSource from './looy-van-houweningenstraat-footprints.json';

/**
 * J. van Looy's 1903 housing round one long closed block in the Frederik Hendrikbuurt (Amsterdam-West; ordekaart object 14762,
 * orde 1, 31 BAG panden): Van Reigersbergenstraat 39-91 (odd), Van Houweningenstraat 40-86 (even), Hugo de Grootkade 76-86 and
 * Derde Hugo de Grootstraat 27-33, round a narrow court. Addresses from BAG (api.data.amsterdam.nl verblijfsobjecten, CC0).
 * Three models on the whole complex's frame (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground):
 *  - looy-hugo-de-grootkade (9 panden): Hugo de Grootkade 76-86, Van Reigersbergenstraat 79-91, Van Houweningenstraat 80-86;
 *  - looy-van-reigersbergenstraat (10 panden): Van Reigersbergenstraat 39-77;
 *  - looy-van-houweningenstraat (12 panden): Van Houweningenstraat 40-78, Derde Hugo de Grootstraat 27-33.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px per metre, the crop's foot at the street) listed in
 * scripts/landmarks/looy-*-brief.md and the inventories:
 *  - the module of every double house (Van Houweningenstraat w02-114, w03-114, w04-114; Hugo de Grootkade w03-162 to w05-163):
 *    3DBAG draws each front as 4.3 + 1.6 + 4.3 m pieces, and the crop puts a pair of windows on each 4.3 m piece (its centre
 *    +-0.8 m) and the stair column on the 1.6 m piece: the portiek door under a four-light transom with green bell panels, a
 *    stair window a storey, a stepped brick dakhuis gable with stone copings and a round-arched attic light over the eaves;
 *  - red-brown brick banded in yellow: about four yellow bands a storey (sill, two between, springing), yellow and red-brown
 *    voussoirs alternating on the segmental window arches; a grey stone band and cornice over the ground storey; a yellow
 *    dentil frieze and white gutter cornice at the eaves; slate roof;
 *  - the Hugo de Grootkade houses are taller (eaves ~15.5 m): their rows and a white bracket cornice break over the stair bay,
 *    a stone dakhuis with volutes;
 *  - Van Reigersbergenstraat 65 (w01-295) a front of its own: round-arched openings in the ground storey, two-storey
 *    round-arched windows over a stone ledge, a tall central gable;
 *  - the gateway beside Van Houweningenstraat 62 (thumb of w05-118, recording_2024-09-11_10-46-56_00646): a round-arched
 *    passage behind iron gates between grey stone pilasters, the society's lettered cartouche over it.
 * Court sides (no panorama: the crops the brief chose for them show the fronts across the court) take a plain window grid.
 */
const C = {brick: 'brick', yellow: 'ochre', stone: 'stone', frame: 'frame', paint: 'concrete', roof: 'slate', glass: 'glass',
  door: 'bronze', iron: 'dark', plinth: 'greyBrick'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]; nativeRings: number[][][]; complexRings: number[][][]; anchor: [number, number]};
type Part = 'kade' | 'vrs' | 'vhs';

/** Window rows [sill, springing, crown] (m over the pavement). Standard fronts (Van Houweningenstraat w03-114) and the taller
 * Hugo de Grootkade fronts (w03-162). */
type Rows = {ground: [number, number]; door: [number, number]; band: [number, number]; upper: [number, number, number][]};
/** Van Reigersbergenstraat 65's stone band over its taller arched ground storey. */
const R65_BAND: [number, number] = [3.95, 4.3];
const STD: Rows = {ground: [1.0, 2.95], door: [0.15, 3.15], band: [3.3, 3.7], upper: [[4.0, 5.85, 6.1], [7.0, 8.85, 9.1], [10.0, 11.85, 12.1]]};
const KADE: Rows = {ground: [1.1, 3.2], door: [0.15, 3.35], band: [3.7, 4.15], upper: [[4.6, 6.65, 6.95], [8.0, 10.0, 10.3], [11.5, 13.4, 13.7]]};

/** Panden of the taller kade fronts and the corners on the kade (the 3DBAG eaves there stand at 14.6-18.8 m). */
const KADE_PANDS = new Set(['0363100012156315', '0363100012164289', '0363100012152598', '0363100012158833', '0363100012160713']);
/** Van Reigersbergenstraat 65, a front of its own (w01-295). */
const R65 = '0363100012153418';
/** Van Houweningenstraat 64-66: its 2.6 m piece north of no. 62's front is the gateway bay (thumb w05-118 / w02-114). */
const GATE_PAND = '0363100012152351';

const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.15, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h - 0.5]});
/** a window under its segmental arch, the ring's voussoirs yellow and red-brown */
function archWin(s: number, w: number, r: [number, number, number], cols = 2): Win[] {
  const [y0, ys, yc] = r;
  return [{s, w, y: [y0, yc], o: {...SASH(ys - y0, cols), cols: 1, colsAt: cols > 1 ? [w / 2] : [], bars: [ys - y0]},
    head: {spring: ys, seg: 2, segmental: true, ring: {th: 0.2, out: 0.07, c: C.brick, alt: C.yellow}}}];
}
/** a round-arched window (Van Reigersbergenstraat 65): a semicircle over the springing */
function roundWin(s: number, w: number, y0: number, ys: number, cols = 2): Win[] {
  return [{s, w, y: [y0, ys + w / 2], o: {...SASH(ys - y0, cols), cols: 1, colsAt: cols > 1 ? [w / 2] : [], bars: [ys - y0 - 0.6]},
    head: {spring: ys, seg: 4, segmental: true, ring: {th: 0.22, out: 0.07, c: C.yellow, alt: C.brick}}}];
}

function inRing(x: number, z: number, r: number[][]) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** The free stretches of [0, len] between the openings that cross height y (for the yellow bands, drawn between them). */
function freeAt(wins: Win[], len: number, y0: number, y1: number): [number, number][] {
  const busy = wins.filter(w => w.y[0] < y1 + 0.02 && w.y[1] + (w.head ? 0.22 : 0.02) > y0)
    .map(w => [w.s - w.w / 2 - (w.head ? 0.2 : 0.04), w.s + w.w / 2 + (w.head ? 0.2 : 0.04)] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let t = 0;
  for (const [a, b] of busy) { if (a - t > 0.12) out.push([t, Math.min(a, len)]); t = Math.max(t, b); }
  if (len - t > 0.12) out.push([t, len]);
  return out;
}

function build(b: BuildingTools, raw0: Src, part: Part) {
  const dd = dropBackToBack(raw0.surfaces as {type: string; rings: number[][][]}[], raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const ids = [raw0.bagId, ...raw0.extraBagIds];
  const pandAt = (w: WallGeom) => {
    const x = w.cx - w.n[0] * 0.4, z = w.cz - w.n[1] * 0.4, k = raw0.nativeRings.findIndex(r => inRing(x, z, r));
    return k < 0 ? '' : ids[k];
  };
  // a wall facing across the court: a member of the complex stands within 30 m along its normal
  const court = (w: WallGeom) => {
    for (let d = 3; d < 30; d += 2) if (raw0.complexRings.some(r => inRing(w.cx + w.n[0] * d, w.cz + w.n[1] * d, r))) return true;
    return false;
  };
  const facesMember = (w: WallGeom) => raw0.complexRings.some(r => inRing(w.cx + w.n[0] * 0.6, w.cz + w.n[1] * 0.6, r));

  /**
   * The stair axes: 3DBAG draws a double house's front as two ~4.3 m pieces with the stair bay between them, but the bay
   * itself comes as one 1.6 m piece or as slivers (Van Houweningenstraat 56-58: 0.76 + 0.85 m). The axis is the middle of
   * the gap between a pand's two window pieces on one line; every piece the stair column crosses cuts its part (`across`).
   */
  type Piece = {pand: number; n: P2; tg: P2; t0: number; t1: number; off: number};
  const pieces: Piece[] = [];
  src.surfaces.forEach((sf, i) => {
    if (sf.type !== 'WallSurface') return;
    const r = sf.rings[0];
    if (Math.min(...r.map(q => q[1])) > 1) return;
    let nx = 0, nz = 0;
    for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) return;
    const n: P2 = [nx / nl, nz / nl], tg: P2 = [n[1], -n[0]], ts = r.map(q => q[0] * tg[0] + q[2] * tg[1]);
    pieces.push({pand: src.surfacePand![i], n, tg, t0: Math.min(...ts), t1: Math.max(...ts), off: r.reduce((a, q) => a + q[0] * n[0] + q[2] * n[1], 0) / r.length});
  });
  const axes: {pt: P2; n: P2}[] = [];
  const pairs = pieces.filter(q => q.t1 - q.t0 >= 3.2 && q.t1 - q.t0 <= 4.8);
  for (const a of pairs) for (const c of pairs) {
    if (a === c || a.pand !== c.pand || a.n[0] * c.n[0] + a.n[1] * c.n[1] < 0.99 || Math.abs(a.off - c.off) > 0.6) continue;
    const gap = c.t0 - a.t1;
    if (gap < 1.0 || gap > 3.4) continue;
    const t = (a.t1 + c.t0) / 2, off = (a.off + c.off) / 2;
    axes.push({pt: [a.n[0] * off + a.tg[0] * t, a.n[1] * off + a.tg[1] * t], n: a.n});
  }
  // the kit's frame of a wall starts at its ring's least t along (n.z, -n.x) (eldering-dacosta-builder noteOf)
  const rings = new Map<string, number[][]>();
  for (const sf of src.surfaces) if (sf.type === 'WallSurface') {
    const r = sf.rings[0];
    rings.set(`${(r.reduce((a, q) => a + q[0], 0) / r.length).toFixed(4)},${(r.reduce((a, q) => a + q[2], 0) / r.length).toFixed(4)}`, r);
  }
  const axesOn = (w: WallGeom): number[] => {
    const tg: P2 = [w.n[1], -w.n[0]], r = rings.get(`${w.cx.toFixed(4)},${w.cz.toFixed(4)}`);
    const t0 = r ? Math.min(...r.map(q => q[0] * tg[0] + q[2] * tg[1])) : w.cx * tg[0] + w.cz * tg[1] - w.len / 2, off = w.cx * w.n[0] + w.cz * w.n[1];
    return axes.filter(A => A.n[0] * w.n[0] + A.n[1] * w.n[1] > 0.99 && Math.abs(A.pt[0] * w.n[0] + A.pt[1] * w.n[1] - off) < 0.6)
      .map(A => A.pt[0] * tg[0] + A.pt[1] * tg[1] - t0).filter(s => s > -0.65 && s < w.len + 0.65);
  };

  /** the bands, windows and doors of one street piece */
  const street = (w: WallGeom): Zone => {
    const p = pandAt(w), R = KADE_PANDS.has(p) ? KADE : STD;
    const fits = (yc: number) => yc < w.yt - 0.3;
    const wins: Win[] = [];
    const L = w.len;
    let kind: 'pair' | 'stair' | 'gate' | 'r65' | 'grid' = 'grid';
    if (p === R65) kind = 'r65';
    else if (p === GATE_PAND && Math.abs(L - 2.6) < 0.25 && w.yt > 15.5) kind = 'gate';
    else if (L >= 3.2 && L <= 4.8) kind = 'pair';
    else if (L >= 1.35 && L <= 1.85) kind = 'stair';
    const ax = kind === 'pair' || kind === 'r65' || kind === 'gate' ? [] : axesOn(w);
    if (ax.length) kind = 'stair';
    /** the stair axis this piece draws the extras for (the door, the dakhuis): the one whose centre it holds */
    const own = ax.length ? ax.find(s => s >= 0 && s < L) : kind === 'stair' ? L / 2 : undefined;
    const cols: number[] = kind === 'pair' ? [L / 2 - 0.8, L / 2 + 0.8] : kind === 'stair' ? (ax.length ? ax : [L / 2])
      : kind === 'grid' ? (() => { const n = Math.round(L / 1.9); const pp = L / Math.max(n, 1); return n >= 1 ? Array.from({length: n}, (_, k) => (k + 0.5) * pp) : []; })() : [];
    const ww = kind === 'stair' ? 1.1 : 1.15;
    if (kind === 'r65') {
      // the round-arched front (w01-295 and its aimed view): axes every ~2.4 m, round-arched door and windows in the ground
      // storey, square first-storey sashes, tall round-arched second-storey windows over a stone ledge on consoles, the
      // gable over the eaves
      const n = Math.max(1, Math.round((L - 0.3) / 2.4)), pp = L / n;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) * pp, wd = Math.min(1.3, pp - 0.6);
        if (wd < 0.6) continue;
        wins.push(...roundWin(t, wd, 0.6, 2.6), {s: t, w: wd, y: [4.6, 6.9], o: SASH(2.3)});
        if (fits(12.2)) wins.push(...roundWin(t, wd, 8.4, 11.1));
      }
    } else if (kind === 'gate') {
      // the gateway: a round-arched passage 2.4 m wide to 3.3 m, a window a storey over it
      wins.push({s: L / 2, w: 2.3, y: [0.12, 3.3], o: {depth: 0.6, edge: 0.1, frame: C.stone, back: C.iron, cols: 6, bar: 0.03}, head: {spring: 2.15, seg: 4, segmental: true}});
      for (const r of R.upper.slice(1)) if (fits(r[2])) wins.push(...archWin(L / 2, 1.3, r));
    } else {
      const across = ax.length > 0;
      for (const t of cols) {
        if (!across && (t - ww / 2 < 0.08 || t + ww / 2 > L - 0.08)) continue;
        for (const r of R.upper) if (fits(r[2])) wins.push(...archWin(t, ww, r, kind === 'stair' ? 1 : 2));
        if (kind === 'stair') {
          // the portiek door: green leaves under a four-light transom
          wins.push({s: t, w: 1.25, y: [R.door[0], R.door[1] - 0.45], o: {depth: 0.2, edge: 0.07, frame: C.frame, back: C.door, cols: 1}, across});
          wins.push({s: t, w: 1.25, y: [R.door[1] - 0.38, R.door[1]], o: {depth: 0.14, edge: 0.05, frame: C.frame, cols: 4, bar: 0.04}, across});
        } else if (fits(R.ground[1])) wins.push({s: t, w: ww, y: R.ground, o: SASH(R.ground[1] - R.ground[0])});
      }
    }
    // a stair column across piece ends: each piece cuts its own part, the arch drawn whole and clipped (as hand-block-kit's
    // frontWall does for fronts; zonedWall cuts as given)
    if (ax.length) for (let i = wins.length - 1; i >= 0; i--) {
      const x = wins[i], a = Math.max(0, x.s - x.w / 2), c = Math.min(L, x.s + x.w / 2);
      if (!x.across && !x.head) continue;
      if (c - a < 0.05) { wins.splice(i, 1); continue; }
      if (c - a > x.w - 1e-6) continue;
      const cols = x.o?.cols ? Math.max(1, Math.round(x.o.cols * (c - a) / x.w)) : undefined;
      wins[i] = {...x, s: (a + c) / 2, w: c - a, o: {...x.o, ...(cols ? {cols} : {}), colsAt: []}, across: true,
        ...(x.head ? {head: {...x.head, whole: {t: x.s, w: x.w}}} : {})};
    }
    const plinth = wins.some(x => x.y[0] < 0.5) ? 0.1 : 0.35;
    const bands: [number, Col][] = [[plinth, C.plinth], [99, C.brick]];
    return {bands, rows: [], wins, extra: (bb, F) => {
      // yellow bands between the openings: four a storey (Van Houweningenstraat w03-114); on the ground storey from 1 m
      const ys: number[] = [];
      for (let y = 1.0; y < R.band[0] - 0.2; y += 0.62) ys.push(y);
      for (const [s0, ys1] of R.upper) for (let k = 0; k < 4; k++) ys.push(s0 - 0.12 + k * (ys1 - s0 + 0.12) / 3);
      const band = kind === 'r65' ? R65_BAND : R.band;
      // no band under the stone band or into the eaves frieze (coplanar strips)
      const frieze = Math.min(w.yt, kind === 'r65' ? 13.0 : R === KADE ? 15.6 : 14.0) - 0.85;
      for (const y of ys) if (y < w.yt - 1.0 && y + 0.15 < frieze && !(y + 0.13 > band[0] - 0.02 && y < band[1] + 0.02)) for (const [a, c] of freeAt(wins, L, y, y + 0.13)) ledgeStrip(bb, F.f, (a + c) / 2, y, c - a, 0.13, 0.035, C.yellow);
      // the grey stone band and cornice over the ground storey
      slab(bb, F.f, L / 2, band[0], L, band[1] - band[0], 0.06, C.stone);
      ledgeStrip(bb, F.f, L / 2, band[1] - 0.1, L + 0.04, 0.12, 0.16, C.stone);
      if (kind === 'r65') {
        // the balcony ledge on consoles under the round-arched storey, the gable's light and yellow lunette panels (w01-295)
        ledgeStrip(bb, F.f, L / 2, 7.55, L, 0.25, 0.3, C.stone);
        if (w.yt > 18.5) slab(bb, F.f, L / 2, 14.0, L, 2.0, 0.05, C.iron, 0.02);
        else if (w.yt > 16.8) slab(bb, F.f, L / 2, 14.1, Math.min(1.5, L - 0.3), 0.9, 0.04, C.yellow, 0.02);
      }
      if (w.yt > 12.5) {
        // the yellow dentil frieze and the white gutter cornice at the eaves (3DBAG's wall top)
        const ye = Math.min(w.yt, kind === 'r65' ? 13.0 : R === KADE ? 15.6 : 14.0);
        ledgeStrip(bb, F.f, L / 2, ye - 0.85, L, 0.4, 0.05, C.yellow);
        slab(bb, F.f, L / 2, ye - 0.3, L + 0.1, 0.3, 0.3, C.paint, -0.05);
        if (kind === 'stair' && own !== undefined) {
          const X = own;
          // the dakhuis over the stair bay: stepped, stone copings, a round-arched attic light; on the kade a white
          // bracket cornice breaks forward over the bay (w03-162)
          const g = 0;
          const brickG = R === KADE ? C.stone : C.brick;
          if (R === KADE) slab(bb, F.f, X, ye - 0.35, 2.9, 0.4, 0.55, C.paint, -0.05);
          // where 3DBAG already stands the stair bay up past the eaves (Van Houweningenstraat 60-74, 16.4 m) its wall is the
          // gable: only the copings and the light go on it
          const low = w.yt < ye + 1.0;
          if (low) {
            slab(bb, F.f, X, ye, 2.5, 1.3 + g, 0.25, brickG);
            slab(bb, F.f, X, ye + 1.3 + g, 1.7, 0.8, 0.25, brickG);
            slab(bb, F.f, X, ye + 2.1 + g, 0.9, 0.45, 0.25, brickG);
          } else if (R === KADE) slab(bb, F.f, X, ye, 2.4, Math.min(w.yt, ye + 2.5) - ye - 0.1, 0.05, C.stone);
          {
            const oo = low ? 0.36 : 0.12, top = low ? ye + 2.5 + g : Math.min(w.yt - 0.3, ye + 2.5) - 0.1;
            for (const [wd, y] of [[2.6, Math.min(ye + 1.25 + g, top - 1.25)], [1.8, Math.min(ye + 2.05 + g, top - 0.45)], [1.0, top]] as [number, number][]) slab(bb, F.f, X, y, wd, 0.1, oo, C.stone, -0.06);
            // the attic light in dark and stone (glass and frame colours over a wall top read to the openings gate as a
            // window past the wall)
            slab(bb, F.f, X, ye + 0.25, 0.75, 0.9 + g, 0.06, C.iron, low ? 0.25 : R === KADE ? 0.05 : 0.0);
          }
        }
      }
      if (kind === 'gate') {
        // grey stone pilasters with ball finials and the society's lettered cartouche over the arch
        for (const s of [-1, 1]) { slab(bb, F.f, L / 2 + s * 1.35, 0, 0.4, 4.1, 0.2, C.stone); slab(bb, F.f, L / 2 + s * 1.35, 4.1, 0.25, 0.45, 0.2, C.stone); }
        slab(bb, F.f, L / 2, 3.45, 3.1, 0.65, 0.12, C.stone);
        slab(bb, F.f, L / 2, 4.3, 2.4, 0.55, 0.06, C.yellow);
      }
    }};
  };
  const courtZone = (w: WallGeom): Zone => {
    const n = Math.max(1, Math.round(w.len / 3.0)), p = w.len / n, ww = Math.min(1.1, p - 0.6), wins: Win[] = [];
    const R = w.yt > 14.4 ? KADE : STD;
    if (ww >= 0.45 && w.len >= 3.0) for (let k = 0; k < n; k++) {
      // court windows: plain single lights (nobody rides the court; the budget goes to the street fronts)
      const plain: OpenOpts = {depth: 0.12, edge: 0.06, frame: C.frame, cols: 1, bars: []}; // upper storeys only (the court is gardens and sheds)
      for (const r of R.upper) if (r[1] < w.yt - 0.5) wins.push({s: (k + 0.5) * p, w: ww, y: [r[0], r[1]], o: plain});
    }
    return {bands: [[99, C.brick]], rows: [], wins};
  };

  buildHandBlock(b, {
    src, fronts: [], wall: C.brick, roof: C.roof, ledge: C.paint, setbackAbove: 13.5, setbackColour: C.roof,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: () => C.brick,
    roofFor: () => C.roof,
    zoned: w => (w.yb > 1 ? null : court(w) ? courtZone(w) : street(w)),
    plain: w => w.yt - w.yb < 2.6 || (w.len < 0.9 && !(w.yb < 1 && !court(w) && axesOn(w).length)) || facesMember(w),
  });
  flushFaces(b);
  void part;
}

const PARTS: Record<string, {part: Part; src: unknown}> = {
  'looy-hugo-de-grootkade': {part: 'kade', src: kadeSource},
  'looy-van-reigersbergenstraat': {part: 'vrs', src: vrsSource},
  'looy-van-houweningenstraat': {part: 'vhs', src: vhsSource},
};
export const LOOY_IDS = ['looy-hugo-de-grootkade', 'looy-van-reigersbergenstraat', 'looy-van-houweningenstraat'] as const;
export const buildLooy = (id: string) => (_w: number, _d: number, b: BuildingTools) => {
  const P = PARTS[id];
  build(b, P.src as Src, P.part);
};
