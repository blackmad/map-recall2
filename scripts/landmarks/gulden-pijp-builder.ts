import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, poly, put, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, chevronOutline, longBand, roofSlope, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {fitOn, pandSpans, partRuns, windowAxes, type Src} from './gratama-haga-builder';
import {dormer, PALETTE} from './de-bazel-block-kit';
import helstNoord from './gulden-helst-noord-footprints.json';
import mesdagNoord from './gulden-mesdag-noord-footprints.json';
import helstZuid from './gulden-helst-zuid-footprints.json';
import mesdagZuid from './gulden-mesdag-zuid-footprints.json';

/**
 * Z.D.J.W. Gulden and M. Geldmaker's two housing blocks in the Nieuwe Pijp, Amsterdam (1921-23, for the woningbouwverenigingen
 * Amsterdam-Zuid and Rochdale; gemeentelijk monument 222012; ordekaart orde 1, objects 10752 and 10751 in
 * artifacts/blocks/candidates.json). The north block lies between the Tweede Van der Helststraat, Lutmastraat, Mesdagstraat and
 * Pastelstraat, the south block between the Pastelstraat, Tweede Van der Helststraat, Mesdagstraat and the Jozef Israëlskade.
 * Each block is two parts (block-complex-prepare.ts --complex --surface-pand, the whole block's frame): gulden-helst-noord /
 * -zuid the Tweede Van der Helststraat front with the Lutmastraat / Pastelstraat end, gulden-mesdag-noord / -zuid the
 * Mesdagstraat front with the Pastelstraat end / the curved kade wing. The court sheds (2-3 m, 66 panden) stay with the tiles.
 *
 * Register 222012 (data.amsterdam.nl, quoted in gulden-helst-noord-brief.md): four storeys, three on the Mesdagstraat, an attic
 * under red-pantiled mansard roofs with wooden dormers; red-brown brick, plinths of upright dark red brick; portieken inside
 * dark-red ornamental brickwork with canted reveals; over them paired stair windows with chevron heads and sills (here
 * elongated hexagons), elsewhere square stair windows; on the Tweede Van der Helststraat clapboarded piers between the windows;
 * three-sided oriels from the first floor to the eaves at the corners and at regular bays, carrying prow-like gables.
 * Heights as fractions of each wall's 3DBAG top, read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 * gulden-helst-noord w01-258 (recording_2025-09-29_06-46-33_00019, wall top 15.0 m: rows 0.9-2.9, 4.3-6.3, 7.8-9.8, 11.2-13.2,
 * hexagon pairs at 5.5, 8.8, 12.3 m, the portiek's pointed surround 4.3 m wide, shoulders 2.9 m, peak 5.1 m), gulden-mesdag-noord
 * w01-78 (wall top 12.3 m: rows 1.2-3.1, 4.8-6.9, 8.6-10.6), gulden-helst-zuid w04-257 / w05-258 / w06-257 (the recessed
 * portiek bays between oriel stacks).
 * The oriels and gables come from the 3DBAG shell (the BAG outline is the top view, so the oriels stand to the ground: their
 * ground storey is drawn as wall with a window under a white canopy band).
 * Not modelled: the canted reveals of the portieken, the brick steps with bluestone caps, the house numbers, letterboxes,
 * downpipes, the carved door leaves, the gable's attic windows (the 3DBAG gable faces take the inferred grid or stay plain).
 */
type Style = 'four' | 'three';
export type Part = {/** clapboard piers between the windows of the long street fronts facing this bearing */ boards: number | null; door: Col;
  /** pointed portieken with hexagon lights (the Tweede Van der Helststraat parts); the Mesdagstraat parts have door pairs under
   * square stair lights (crops w01-78 of gulden-mesdag-noord, w77 / w258 of the gulden-mesdag-zuid sheet) */ portiek: boolean};
const C = {brick: 'brick', plinth: 'greyBrick', ornament: 'pink', white: 'stone', frame: 'frame', door: 'dark', doorGreen: 'green',
  board: 'blue', tile: 'red', flat: 'slate', glass: 'glass'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.06, frame: C.frame, ...o});

/** Storey rows as fractions of the wall top: four storeys (Tweede Van der Helststraat w01-258, top 15.0 m) and three
 * (Mesdagstraat w01-78, top 12.3 m). */
export const ROWS: Record<Style, [number, number][]> = {
  four: [[0.06, 0.193], [0.287, 0.42], [0.52, 0.653], [0.747, 0.88]],
  three: [[0.1, 0.25], [0.39, 0.56], [0.7, 0.86]],
};
/** The four-storey rows are measured on a 15.0 m wall; a higher gable piece keeps them (its top storey is the attic). */
const REF_FOUR = 15.2, PLINTH = 0.55;
export const styleOf = (h: number): Style => (h >= 13.5 ? 'four' : 'three');
const bearing = (n: P2) => (Math.atan2(n[0], -n[1]) * 180 / Math.PI + 360) % 360;
const near = (a: number, b: number, tol: number) => Math.abs(((a - b + 540) % 360) - 180) < tol;

/** A chevron-ended stair light: the white frame round a dark pane, both solid to the wall (7 / 4.5 cm), a bar across. */
function hexLight(b: BuildingTools, F: Frame, s: number, yc: number, W = 0.62, H = 1.25) {
  const sh = (pts: [number, number][]) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  const outer = chevronOutline(W, H, 0.3), inner = chevronOutline(W - 0.14, H - 0.16, 0.25);
  const ring = sh(outer);
  ring.holes.push(new T.Path(inner.map(([x, y]) => new T.Vector2(x, y)).reverse()));
  put(b, F, new T.ExtrudeGeometry(ring, {depth: 0.07, bevelEnabled: false}), s, yc, 0, C.frame);
  put(b, F, new T.ExtrudeGeometry(sh(inner), {depth: 0.045, bevelEnabled: false}), s, yc, 0, C.glass);
  // the glazing bar across the middle
  slab(b, F, s, yc - 0.03, W - 0.16, 0.06, 0.06, C.frame);
}

/**
 * The pointed portiek surround of dark-red brick (crop w01-258 of gulden-helst-noord): `W` wide, vertical sides to the shoulders,
 * a point over the door, notched round the door opening (`dw` x `dh`). Outline (x, y) about the axis, counter-clockwise.
 */
export function portiekOutline(W: number, shoulder: number, peak: number, dw: number, dh: number): [number, number][] {
  const h = W / 2, d = dw / 2;
  return [[-h, 0], [-d, 0], [-d, dh], [d, dh], [d, 0], [h, 0], [h, shoulder], [0, peak], [-h, shoulder]];
}

function front(i: number, e: Run, rings: number[][][], part: Part, short: boolean, stairs: {n: number}): Front {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
  const wins: Win[][] = pieces.map(() => []), extras: ((b: BuildingTools, F: FR) => void)[] = [], doors: [number, number][] = [];
  const put2 = (s: number, w: number, y: [number, number], o: OpenOpts, slide = 0.4) => {
    const f = fitOn(pieces, s, w, slide);
    const clash = f && wins[f.k].some(o2 => Math.abs(o2.s - f.s) < (o2.w + w) / 2 + 0.05 && o2.y[0] < y[1] && o2.y[1] > y[0]);
    if (f && !clash && y[1] < pieces[f.k].h - 0.3) { wins[f.k].push({s: f.s, w, y, o}); return f.s; }
    return null;
  };
  const rowsAt = (h: number): [number, number][] => {
    const st = styleOf(h), ref = st === 'four' ? Math.min(h, REF_FOUR) : h;
    return ROWS[st].map(([a, c]): [number, number] => [a * ref, c * ref]);
  };
  const door = (s: number, w: number, top: number) => {
    const x = put2(s, w, [0.05, top], {depth: 0.24, frame: C.frame, edge: 0.08, back: part.door, bars: [top - 0.55]}, 0.3);
    if (x !== null) doors.push([x - w / 2 - 0.05, x + w / 2 + 0.05]);
    return x;
  };
  const boards = part.boards !== null && near(bearing(e.n), part.boards, 20) && e.len >= 11;
  /** A row of windows on `axes`, clapboard between neighbours closer than 1.2 m. */
  const windowsOn = (axes: number[], w: number, rows: [number, number][], cols: number) => {
    const placed: number[] = [];
    for (const s of axes) {
      let ok = false;
      rows.forEach((y, k) => { if (put2(s, w, y, WIN({cols, bars: k ? [0.72 * (y[1] - y[0])] : []})) !== null) ok = true; });
      if (ok) placed.push(s);
    }
    if (boards) extras.push((b, F) => {
      for (let k = 0; k + 1 < placed.length; k++) {
        const g0 = placed[k] + w / 2, g1 = placed[k + 1] - w / 2;
        if (g1 - g0 < 0.3 || g1 - g0 > 1.2) continue;
        for (const y of rows.slice(1)) slab(b, F.f, (g0 + g1) / 2, y[0] - 0.05, g1 - g0, y[1] - y[0] + 0.1, 0.05, C.board);
      }
    });
  };
  // the pointed portiek with its hexagon stair-light pairs (variant 'P'), or a door pair under square stair lights ('D')
  const stair = (c: number, h: number, kind: 'P' | 'D') => {
    const rows = rowsAt(h), st = styleOf(h), ref = st === 'four' ? Math.min(h, REF_FOUR) : h;
    if (kind === 'P' && st === 'four') {
      const x = door(c, 1.2, 0.16 * ref);
      if (x === null) return;
      for (const y of [0.362, 0.58, 0.81]) if (y * ref + 0.7 < h - 0.4) extras.push((b, F) => { for (const sg of [-1, 1]) hexLight(b, F.f, x + sg * 0.55, y * ref); });
      extras.push((b, F) => poly(b, F.f, x, 0, portiekOutline(4.2, 0.193 * ref, 0.34 * ref, 1.4, 0.16 * ref + 0.1), 0.12, C.ornament));
      return;
    }
    for (const sg of [-1, 1]) door(c + sg * 0.62, 0.95, rows[0][1] - 0.05);
    for (const y of rows.slice(1)) for (const sg of [-1, 1]) put2(c + sg * 0.42, 0.48, [y[1] - 0.62, y[1] - 0.14], WIN({edge: 0.06}), 0.2);
  };
  const hAt = (s: number) => (pieces.find(pc => s >= pc.p - 0.01 && s <= pc.q + 0.01) ?? pieces[0])?.h ?? 0;
  if (short) {
    // an oriel facet or a short return: a window on every storey, the white canopy over the ground storey
    // on its longest 3DBAG piece (a run's chord can bridge two facets of an oriel)
    const pc = pieces.reduce((m, x) => (x.q - x.p > m.q - m.p ? x : m), pieces[0] ?? {p: 0, q: e.len, h: 0});
    const h = pc.h, rows = rowsAt(h), w = Math.min(pc.q - pc.p - 0.5, 2.2);
    // (a facet under 2.4 m stays plain: the openings gate merges it with the jogged wall beside it, mesdag-noord x 1.9 z -46.6)
    if (w >= 0.6 && pc.q - pc.p >= 2.4) rows.forEach((y, k) => put2((pc.p + pc.q) / 2, w, y, WIN({cols: w > 1.5 ? 3 : w > 0.95 ? 2 : 1, bars: k ? [0.72 * (y[1] - y[0])] : []}), 0.2));
    extras.push((b, F) => longBand(b, F, 0.02, F.len - 0.02, rows[0][1] + 0.3, rows[0][1] + 0.52, 0.3, C.white));
  } else {
    const spans = pandSpans(e, rings);
    for (const [p, q] of spans.length ? spans : pieces.map(pc => [pc.p, pc.q] as [number, number])) {
      const L = q - p, h = hAt((p + q) / 2), rows = rowsAt(h), st = styleOf(h);
      if (h < 6) continue;
      if (L >= 7) {
        // one stair per house on its axis; the recessed bays between oriel stacks (7-11 m runs) carry the pointed portiek
        const c = (p + q) / 2, kind: 'P' | 'D' = part.portiek && (e.len < 11 || stairs.n++ % 2 === 0) ? 'P' : 'D';
        stair(c, h, kind);
        const first = kind === 'P' && st === 'four' ? 2.6 : 2.3;
        windowsOn(windowAxes(p, q, c, first, boards ? 2.4 : 2.6, 0.9), boards ? 1.6 : 1.5, rows, 2);
      } else if (L >= 2.4) {
        windowsOn(windowAxes(p, q, null, 0, 2.6, 0.7), Math.min(1.5, L - 0.6), rows, 2);
      }
    }
  }
  const segs: Seg[] = pieces.map((pc, k) => ({s: [pc.p, pc.q], bands: [[99, C.brick]], wins: wins[k]}));
  extras.push((b, F) => {
    for (const pc of pieces) {
      const t0 = Math.max(0.03, pc.p), t1 = Math.min(F.len - 0.03, pc.q);
      if (t1 - t0 < 0.3) continue;
      // the white eaves board, and the plinth of upright dark brick (broken at the doors)
      longBand(b, F, t0, t1, pc.h - 0.3, pc.h + 0.04, 0.3, C.white);
      let x = t0;
      for (const [d0, d1] of [...doors.filter(d => d[1] > t0 && d[0] < t1).sort((m, n) => m[0] - n[0]), [t1, t1] as [number, number]]) {
        if (d0 - x > 0.2) ledgeStrip(b, F.f, (x + d0) / 2, 0, d0 - x, PLINTH, 0.06, C.plinth);
        x = Math.max(x, d1);
      }
    }
  });
  if (!segs.length) segs.push({s: [0, e.len], bands: [[99, C.brick]], wins: []});
  return {tag: `g${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))};
}

/** The court sides (private gardens behind the sheds, no public view): a plain grid of two-light windows. */
const court = (yt: number): Zone => {
  const st = styleOf(yt), ref = st === 'four' ? Math.min(yt, REF_FOUR) : yt;
  return {bands: [[99, C.brick]], rows: ROWS[st].map(([a, c]): [number, number] => [a * ref, c * ref]).filter(y => y[1] < yt - 0.5)
    .map(y => ({y, pitch: 2.8, w: 1.3, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}}))};
};

function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/**
 * Interior walls kept by dropPartyWalls as an "unbacked" stretch, dropped by the centre of their foot (native x, z; 0.5 m):
 *  - mesdag-noord (28.3, 34.25): 2.7 m of 0363100012093626's south wall on its seam with 0363100012102210. The neighbour's two
 *    wall pieces on that line meet 0.6 m short of its end, so the stretch counts as unbacked; standing alone inside the block
 *    its free edge closed a 38 m open loop with the two roofs (audit:glb holes).
 */
const INTERIOR_HOLDOUTS: Record<string, [number, number][]> = {'gulden-mesdag-noord': [[28.3, 34.25]]};

function build(b: BuildingTools, raw: Src, part: Part) {
  const hold = INTERIOR_HOLDOUTS[(raw as unknown as {id: string}).id] ?? [];
  const isHeld = (f: {type: string; rings: number[][][]}) => f.type === 'WallSurface' && hold.some(([x, z]) => {
    const foot = f.rings[0].filter(p => p[1] < 0.35);
    return foot.length >= 2 && Math.hypot(foot.reduce((m, p) => m + p[0], 0) / foot.length - x, foot.reduce((m, p) => m + p[2], 0) / foot.length - z) < 0.5;
  });
  const keep = raw.surfaces.map(f => !isHeld(f));
  raw = {...raw, surfaces: raw.surfaces.filter((_, i) => keep[i]), surfacePand: raw.surfacePand.filter((_, i) => keep[i])};
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f])), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const all = raw.complexRings, own = raw.nativeRings, ownIds = new Set([raw.bagId, ...raw.extraBagIds]);
  const inOther = (x: number, z: number) => all.some((r, k) => !ownIds.has(raw.complexBagIds[k]) && inRing(r, x, z));
  // walls against the block's other part stay plain (each part stands closed on its own)
  const runs = partRuns({...raw, surfaces: split.flat()} as Src, {inner: [], gates: [], shops: 0}).runs
    .filter(e => !inOther((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.3, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.3));
  const stairs = {n: 0};
  const fronts = runs.map((e, i) => front(i, e, own, part, e.len < 4.2, stairs));
  buildHandBlock(b, {
    src, fronts, wall: C.brick, roof: C.flat, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    // the register: the mansards are covered in red pantiles, the shallow upper slopes too; only the flat decks stay dark
    roofFor: s => (roofSlope(s) > 4 ? C.tile : C.flat),
    zoned: w => (w.yt - w.yb > 6 && w.len > 2.2 ? court(w.yt) : null),
    plain: w => w.yt - w.yb < 4 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3),
  });
  // wooden dormers on the mansard's lower slope over the long street fronts, two per house
  fronts.forEach((F, i) => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), hs = (runs[i].pieces ?? []).map(p => p[2]);
    if (L < 7 || !hs.length) return;
    const u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L], FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
    const top = Math.min(...hs);
    for (let s = 3.2; s < L - 2.5; s += 6.4) {
      // only on the mansard's lower slope over the eaves line, never on an oriel's gable roof
      const o = -1.6 - 0.9 - 2.0, y = roofHeightAt(src.surfaces as never, F.a[0] + u[0] * s + F.n[0] * o, F.a[1] + u[1] * s + F.n[1] * o);
      if (y === null || y > top + 4.0) continue;
      dormer(b, FR, src as never, s, top, {...PALETTE, white: C.white, roof: C.tile, glass: C.glass}, {hw: 0.85, back: -0.9});
    }
  });
}

const BOARDS_WEST = 258;
export const GULDEN_PARTS: Record<string, [Src, Part]> = {
  'gulden-helst-noord': [helstNoord as unknown as Src, {boards: BOARDS_WEST, door: C.door, portiek: true}],
  'gulden-mesdag-noord': [mesdagNoord as unknown as Src, {boards: null, door: C.door, portiek: false}],
  'gulden-helst-zuid': [helstZuid as unknown as Src, {boards: null, door: C.doorGreen, portiek: true}],
  'gulden-mesdag-zuid': [mesdagZuid as unknown as Src, {boards: null, door: C.doorGreen, portiek: false}],
};
export const buildGuldenPijp = (id: string, b: BuildingTools) => { const [src, part] = GULDEN_PARTS[id]; build(b, src, part); };
