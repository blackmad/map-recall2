import type {BuildingTools} from './cultural-builders';
import {archBand, poly, roofHeightAt, slab} from './nearbar-kit';
import {addPolys, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';
import {outerRuns, type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {fitOn, pandSpans} from './gratama-haga-builder';
import {cantedBayOn} from './canted-bay-kit';
import {dormer, PALETTE} from './de-bazel-block-kit';
import {roundLight, type Tri} from '../../src/canalRecall/landmarks/roundLight';
import vaartSource from './kuipers-vaartstraat-footprints.json';
import vlietSource from './kuipers-vlietstraat-footprints.json';
import lutmaSource from './kuipers-lutmastraat-footprints.json';
import talmaSource from './kuipers-talmastraat-footprints.json';

/**
 * Two housing complexes by T. Kuipers and A.U. Ingwersen (ordekaart orde 1 and 2; artifacts/blocks/candidates.json objects 9986
 * and 10762), each a closed ring of houses round a court of garden sheds (2-6 m2 panden, left with the building tiles), split
 * per long front to stay in budget. Each part is a 3DBAG LoD2.2 shell of its BAG panden in the whole complex's frame
 * (block-complex-prepare.ts --complex --surface-pand), its pand seams snapped and welded.
 *
 * 1. Schinkelbuurt, 1912-14 (gemeentelijk monument 222106, for the gereformeerde woningbouwvereniging Patrimonium):
 *    kuipers-vaartstraat (the Vaartstraat front, the Veerstraat and Baarsstraat ends' northern halves) and kuipers-vlietstraat
 *    (the Vlietstraat front and the southern halves). Register text (verbatim in kuipers-vaartstraat-brief.md): rose-brown brick,
 *    mainly four storeys with three-storey stretches on the long sides, attics under saddle roofs of red pantiles with rows of
 *    dormers with little saddle roofs in pairs, gables and dakhuizen; the ground storey closed by a profiled cordon; portieken
 *    under round arches with keystones and blue glazed reveals, marked by upright oval lights; shutters.
 *    Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 50 px/m) recording_2025-07-30_12-07-02_00742 (w01-335)
 *    and _00929 (w03-282, Veerstraat): ground windows 0.5-2.5 m, the white cordon 3.05-3.35, upper rows 3.5-5.6, 6.7-8.8,
 *    9.9-12.0, white eaves at the 3DBAG top (13.8); a house of ~12 m is wide / narrow / portiek / narrow / wide, the narrow
 *    upper lights with red-and-white hourglass shutters, the portiek a round-arched opening 2.3 m wide with white imposts and
 *    the stair inside, the oval light over it at 4.4 m under a white hood; the corner dakhuizen end in a stepped bell gable.
 *
 * 2. De Pijp, 1922 (no register entry): kuipers-lutmastraat (the Lutmastraat front, both short ends' northern halves) and
 *    kuipers-talmastraat (the Talmastraat front and the southern halves). Read off recording_2025-09-29_06-46-33_00520 (w01-348)
 *    and the 2024 view recording_2024-09-04_09-37-25_01859 of the Talmastraat (w01-168, 27.9 px/m): brown brick, three storeys
 *    to the 3DBAG top of 9.7 m under a slate mansard with small square attic lights (12.0-12.8 m), the fourth storey's windows
 *    in the mansard; raised five-storey blocks (15.2 m) flank each front's middle, each with a pair of bowed white oriels over
 *    storeys one to three under white canopies, a row of small square attic lights at 12.7-13.4 m, a sawtooth course under a
 *    slate-hung coping; wide four-light windows (2.75 m) on a 3.8 m pitch at 0.8-2.1, 3.6-5.1, 6.6-8.1 m; portieken with
 *    paired dark doors under a concrete lintel.
 *
 * Not modelled: the bowed oriels' curve (canted, three facets), the glazed-brick reveals' blue, the iron grilles in the ovals,
 * the Vaartstraat/Baarsstraat corner's roof turret and text band (scaffolded in every 2025 view), the vertical brick relief
 * strips beside the De Pijp windows, downpipes, house numbers. The court sides (no public view) take an inferred grid.
 */
const C = {brick: 'brick', dark: 'dark', white: 'stone', frame: 'frame', door: 'bronze', roof: 'red', slate: 'slate', blue: 'blue',
  shutter: 'pink', shutterFrame: 'green', arch: 'greyBrick', glass: 'glass', concrete: 'concrete', orange: 'ochre'} as const satisfies Record<string, Col>;
type Style = 'veer' | 'talma';
type Src = Shell & {complexRings: number[][][]; complexBagIds: string[]; bagId: string; extraBagIds: string[]};

/** Schinkelbuurt storeys (w03-282). */
const VEER = {ground: [0.5, 2.5] as [number, number], cordon: [3.05, 3.35] as [number, number], rows: [[3.5, 5.6], [6.7, 8.8], [9.9, 12.0]] as [number, number][], oval: 4.45, porchW: 2.3, porchH: 2.75};
/** De Pijp storeys (w01-168 alt). */
const TALMA = {ground: [0.8, 2.1] as [number, number], rows: [[3.6, 5.1], [6.6, 8.1], [9.6, 11.1]] as [number, number][], low: 11.0, attic: [12.7, 13.4] as [number, number], saw: 13.9};

const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.06, frame: C.frame, ...o});

/**
 * Points in the complex's court: rays in eight directions from (x, z) all meet one of the rings within `reach` m. The De Pijp
 * courts run 140 m long, past the 80 m rays of harmoniehof's `enclosed`, which read their back walls as street fronts.
 */
export function inCourt(rings: number[][][], x: number, z: number, reach = 250): boolean {
  if (rings.some(r => inRing(r, x, z))) return false;
  for (let k = 0; k < 8; k++) {
    const c = Math.cos(k * Math.PI / 4), sn = Math.sin(k * Math.PI / 4);
    let hit = false;
    for (let d = 0.5; d <= reach && !hit; d += 0.5) hit = rings.some(g => inRing(g, x + c * d, z + sn * d));
    if (!hit) return false;
  }
  return true;
}
function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/**
 * A Schinkelbuurt house front on [p, q] (metres along its run): the portiek in the middle, then a narrow light 1.75 m and a wide
 * one 4.0 m either side, further wide lights every 2.3 m out to 0.7 m from the house's ends. Positions on the run, portiek first.
 */
export function veerModule(p: number, q: number): {porch: number | null; narrow: number[]; wide: number[]} {
  const L = q - p, c = (p + q) / 2;
  if (L < 3) return {porch: null, narrow: [], wide: []};
  if (L < 7.5) {
    const n = Math.max(1, Math.round((L - 0.6) / 2.3));
    return {porch: null, narrow: [], wide: Array.from({length: n}, (_, k) => p + (k + 0.5) * L / n)};
  }
  const wide: number[] = [];
  for (const sg of [-1, 1]) for (let x = c + sg * 4.0; x > p + 0.95 && x < q - 0.95; x += sg * 2.3) wide.push(x);
  return {porch: c, narrow: [c - 1.75, c + 1.75], wide: wide.sort((x, y) => x - y)};
}

/** De Pijp window axes on [p, q]: a 3.8 m pitch centred on the span, 1.6 m clear of its ends. */
export function talmaAxes(p: number, q: number, pitch = 3.8): number[] {
  const n = Math.max(0, Math.floor((q - p - 3.2) / pitch) + 1), s0 = (p + q) / 2 - (n - 1) * pitch / 2;
  return Array.from({length: n}, (_, k) => s0 + k * pitch);
}

/** Contiguous pieces (sorted, touching within 0.3 m) of one kind merged into [p, q] groups. */
export function pieceGroups<K>(pieces: {p: number; q: number; k: K}[]): {p: number; q: number; k: K}[] {
  const out: {p: number; q: number; k: K}[] = [];
  for (const pc of [...pieces].sort((x, y) => x.p - y.p)) {
    const last = out[out.length - 1];
    if (last && last.k === pc.k && pc.p - last.q < 0.3) last.q = Math.max(last.q, pc.q);
    else out.push({p: pc.p, q: pc.q, k: pc.k});
  }
  return out;
}

type Extra = (b: BuildingTools, F: FR) => void;
const put = (b: BuildingTools, F: FR, t: number, y: number, tris: Tri[], c: Col) =>
  addPolys(b, F.f, tris.map(tri => ({pts: tri.map(p => [t + p[0], y + p[1], p[2]] as [number, number, number])})), c);

/** The red-and-white hourglass shutters either side of a light: a dark frame, a white field, two red triangles. */
function shutters(extras: Extra[], s: number, w: number, y: [number, number]) {
  const sw = w / 2 - 0.02, h = y[1] - y[0] - 0.1;
  extras.push((b, F) => {
    for (const sg of [-1, 1]) {
      const t = s + sg * (w / 2 + sw / 2 + 0.05);
      // 6 cm off the run's mean plane (the run's 3DBAG faces jog up to 4 cm ahead of it); frame, field and hourglass in one
      // plane side by side, none over another (stacked 2 cm apart they z-fought: 70 m2 per block in audit:glb)
      const fw = sw - 0.12, x = fw / 2, y0 = y[0] + 0.13, y1 = y0 + h - 0.16, ym = (y0 + y1) / 2, O = 0.06, D = 0.05;
      slab(b, F.f, t - sw / 2 + 0.03, y[0] + 0.05, 0.06, h, D, C.shutterFrame, O);
      slab(b, F.f, t + sw / 2 - 0.03, y[0] + 0.05, 0.06, h, D, C.shutterFrame, O);
      slab(b, F.f, t, y[0] + 0.05, fw, 0.08, D, C.shutterFrame, O);
      slab(b, F.f, t, y1, fw, 0.08, D, C.shutterFrame, O);
      poly(b, F.f, t, 0, [[-x, y0], [x, y0], [0, ym - 0.05]], D, C.roof, O);
      poly(b, F.f, t, 0, [[0, ym + 0.05], [x, y1], [-x, y1]], D, C.roof, O);
      for (const sx of [-1, 1]) poly(b, F.f, t, 0, (sx < 0 ? [[-x, y0], [0, ym - 0.05], [0, ym + 0.05], [-x, y1]] : [[x, y1], [0, ym + 0.05], [0, ym - 0.05], [x, y0]]) as P2[], D, C.shutter, O);
    }
  });
}

/** The upright oval stair light at (s, y) under a white hood with a white keystone block below. */
function oval(wins: Win[], extras: Extra[], s: number, y: number) {
  const w = 0.78, h = 1.02;
  wins.push({s, w, y: [y - h / 2, y + h / 2], o: {depth: 0.2, frame: C.dark, edge: 0, back: C.glass}});
  const r = roundLight({w, h, depth: 0.18, frame: 0.05, segments: 12});
  extras.push((b, F) => {
    put(b, F, s, y, r.front.map(t => t.map(p => [p[0], p[1], p[2] - 0.004]) as Tri), C.brick);
    put(b, F, s, y, r.reveal, C.brick);
    put(b, F, s, y, r.ring, C.dark);
    archBand(b, F.f, s, y - 0.05, w + 0.34, h / 2 + 0.22 + 0.05, 0.11, 0.05, C.white, 0, 8);
    slab(b, F.f, s, y - h / 2 - 0.2, 0.5, 0.2, 0.06, C.white);
  });
}

/** The round-arched portiek at s: the opening into the stair hall, brick steps rounding its head, white imposts and keystone. */
function portiek(wins: Win[], extras: Extra[], s: number) {
  const w = VEER.porchW, top = VEER.porchH;
  wins.push({s, w, y: [0.05, top], o: {depth: 0.9, edge: 0, back: C.dark, reveal: C.blue}});
  extras.push((b, F) => {
    for (const sg of [-1, 1]) for (const [ww, y] of [[0.42, 0.28], [0.2, 0.62]] as const) slab(b, F.f, s + sg * (w / 2 - ww / 2), top - y, ww, y - (y === 0.28 ? 0 : 0.28), 0.3, C.brick, -0.3);
    archBand(b, F.f, s, top - w / 2, w + 0.36, w / 2 + 0.2, 0.18, 0.05, C.arch, 0, 8);
    for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + 0.12), top - w / 2 - 0.25, 0.4, 0.3, 0.08, C.white);
    slab(b, F.f, s, top + 0.05, 0.3, 0.3, 0.07, C.white);
  });
}

/**
 * The Vaartstraat/Veerstraat corner (kuipers-vaartstraat, native x, z of the corner): a canted oriel over storeys one to three
 * on a white corbel over the cordon, its front facet on the Veerstraat 0.25-3.25 m from the corner, under a bell gable
 * (w03-282, recording_2025-07-30_12-07-02_00929; thumb at about 43 px/m: front facet 1.6 m, 45-degree side facets, about 0.7 m
 * out, the gable 4.4 m wide over the oriel and the drainpipe beside it). Lane gap-bays2-20261208: before, its lights stood in
 * the wall plane and no gable stood on the corner. The Vlietstraat end of the Veerstraat has no usable photo of a corner oriel.
 */
const VEER_CORNERS: [number, number][] = [[-70.79, 6.61]];
const CORNER_BAY = {from: 1.75, base: 3.0, front: 1.6, out: 0.7, gable: 4.4, gableFrom: 2.2};

type Kind = 'four' | 'three' | 'raised' | 'end' | 'low';
const kindOf = (st: Style, h: number): Kind => (st === 'veer' ? (h >= 12.9 ? 'four' : h >= 10.5 ? 'three' : 'low') : h >= 14 ? 'raised' : h >= 12 ? 'end' : h >= 8.5 ? 'three' : 'low');

function front(st: Style, i: number, e: Run, own: number[][][], gable: boolean[], holds: [number, number, number][] = []): {F: Front; dormers: [number, number][]; bays: number[]; corner?: {t: number; h: number}} {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
  const wins: Win[][] = pieces.map(() => []), extras: Extra[] = [], dormers: [number, number][] = [], bays: number[] = [];
  const hAt = (s: number) => (pieces.find(pc => s >= pc.p - 0.01 && s <= pc.q + 0.01) ?? pieces[0])?.h ?? 0;
  // the corner oriel: on the Veerstraat run (facing 250-310 degrees) that ends at a VEER_CORNERS corner
  const brg = (Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360;
  const cEnd = st === 'veer' && brg > 250 && brg < 310 ? VEER_CORNERS.map(([x, z]) => Math.hypot(e.a[0] - x, e.a[1] - z) < 0.6 ? 0 : Math.hypot(e.b[0] - x, e.b[1] - z) < 0.6 ? e.len : null).find(v => v !== null) ?? null : null;
  const cAt = (d: number) => (cEnd === 0 ? d : e.len - d), cornerT = cEnd === null ? null : cAt(CORNER_BAY.from);
  const held = (s: number, y: [number, number]) => (cornerT !== null && y[0] > 3 && Math.abs(s - cornerT) < CORNER_BAY.base / 2 + 0.6) || holds.some(([x, z, yy]) => Math.hypot(e.a[0] + u[0] * s - x, e.a[1] + u[1] * s - z) < 0.8 && yy > y[0] && yy < y[1]);
  const putWin = (s: number, w: number, y: [number, number], o: OpenOpts, slide = 0.4) => {
    const f = fitOn(pieces, s, w, slide);
    if (f && held(f.s, y)) return null;
    const clash = f && wins[f.k].some(o2 => Math.abs(o2.s - f.s) < (o2.w + w) / 2 + 0.05 && o2.y[0] < y[1] && o2.y[1] > y[0]);
    if (f && !clash && y[1] < pieces[f.k].h - 0.3) wins[f.k].push({s: f.s, w, y, o});
    return f && !clash ? f.s : null;
  };
  const spans = pandSpans(e, own);
  (spans.length ? spans : pieces.map(pc => [pc.p, pc.q] as [number, number])).forEach(([p, q], k) => {
    const over = pieces.filter(pc => pc.q > p + 0.5 && pc.p < q - 0.5), h = over.length ? Math.max(...over.map(pc => pc.h)) : hAt((p + q) / 2);
    const kind = kindOf(st, h);
    if (kind === 'low' || st !== 'veer') return;
    {
      const rows = kind === 'four' ? VEER.rows : VEER.rows.slice(0, 2), m = veerModule(p, q), shut = k % 2 === 0;
      if (m.porch !== null) {
        // the portiek and its oval slide as one, its imposts clear of the piece's ends
        const s = fitOn(pieces, m.porch, VEER.porchW + 0.4, 0.5)?.s ?? null;
        if (s !== null) {
          // each opening's dressing is drawn only where the opening itself was placed
          const pw: Win[] = [], pe: Extra[] = [], ow: Win[] = [], oe: Extra[] = [];
          portiek(pw, pe, s); oval(ow, oe, s, VEER.oval);
          if (putWin(s, pw[0].w, pw[0].y, pw[0].o!, 0) !== null) extras.push(...pe);
          if (putWin(s, ow[0].w, ow[0].y, ow[0].o!, 0) !== null) extras.push(...oe);
        }
      }
      for (const s of m.narrow) {
        putWin(s, 1.0, VEER.ground, WIN({reveal: C.dark, bars: [1.45]}));
        rows.forEach((y, j) => {
          const at = putWin(s, 1.0, y, WIN({reveal: C.dark, bars: [1.45]}));
          if (at !== null && shut && j > 0) shutters(extras, at, 1.0, y);
        });
      }
      for (const s of m.wide) {
        putWin(s, 1.75, VEER.ground, WIN({reveal: C.dark, cols: 3, bars: [1.45]}));
        for (const y of rows) putWin(s, 1.75, y, WIN({reveal: C.dark, cols: 3, bars: [1.45]}));
      }
      if (q - p >= 7.5) dormers.push(...(q - p >= 10 ? [m.narrow[0], m.narrow[1], ...m.wide.filter(x => Math.abs(x - (p + q) / 2) < 4.5)] : m.narrow).map((x): [number, number] => [x, h]));
    }
  });
  // De Pijp: contiguous pieces of one height class; a raised group of 9 m or more carries the oriel pair over a wide portiek
  // (the pair stands on the seam of its two panden), every other stretch the wide four-light rhythm
  if (st === 'talma') for (const g of pieceGroups(pieces.map(pc => ({...pc, k: kindOf(st, pc.h)})))) {
    const {p, q, k: kind} = g;
    if (kind === 'low') continue;
    if (kind === 'raised' && q - p >= 9) {
      const c = (p + q) / 2;
      bays.push(c - 1.6, c + 1.6);
      // the wide portiek under the oriels: its pair of doors either side of the pand seam on the axis, one concrete lintel
      const ds = [-1, 1].map(sg => putWin(c + sg * 1.35, 1.5, [0.05, 2.3], {depth: 0.6, edge: 0.05, frame: C.frame, back: C.dark, cols: 2}, 0.15));
      if (ds.some(d => d !== null)) extras.push((b, F) => slab(b, F.f, c, 2.35, 4.6, 0.32, 0.12, C.concrete));
      for (const x of talmaAxes(p, c - 3.0, 3.8).concat(talmaAxes(c + 3.0, q, 3.8))) for (const y of [TALMA.ground, ...TALMA.rows]) putWin(x, 2.75, y, WIN({cols: 4}));
    }
    if (kind === 'raised') {
      for (let x = p + 1.2; x < q - 0.8; x += 2.3) putWin(x, 0.6, TALMA.attic, WIN({edge: 0.07}), 0.2);
      if (q - p >= 9) continue;
    }
    const rows = kind === 'three' ? TALMA.rows.slice(0, 2) : TALMA.rows;
    talmaAxes(p, q).forEach((s, j) => {
      // a portiek every second axis: paired dark doors under a concrete lintel
      if (j % 2 === 1 && kind === 'three') {
        const at = putWin(s, 2.0, [0.05, 2.25], {depth: 0.5, edge: 0.05, frame: C.frame, back: C.dark, cols: 2}, 0.3);
        if (at !== null) extras.push((b, F) => slab(b, F.f, at, 2.3, 2.9, 0.3, 0.1, C.concrete));
      } else putWin(s, 2.75, TALMA.ground, WIN({cols: 4}));
      for (const y of rows) putWin(s, 2.75, y, WIN({cols: 4}));
    });
  }
  const segs: Seg[] = pieces.map((pc, k) => {
    const kind = kindOf(st, pc.h), {p, q, h} = pc;
    extras.push((b, F) => {
      const t0 = Math.max(0.05, p), t1 = Math.min(F.len - 0.05, q);
      if (t1 - t0 < 0.3 || kind === 'low') return;
      if (st === 'veer') {
        longBand(b, F, t0, t1, VEER.cordon[0], VEER.cordon[1], 0.1, C.white);                   // the profiled cordon
        longBand(b, F, t0, t1, h - 0.95, h - 0.85, 0.05, C.white);                                // the frieze line
        longBand(b, F, t0, t1, h - 0.45, h + 0.06, 0.45, C.white);                                // the white eaves
        if (gable[k] && q - p >= 2.4 && q - p <= 8) stepGable(b, F, (p + q) / 2, q - p, h);
      } else if (kind === 'raised') {
        for (let x = t0 + 0.15; x < t1 - 0.2; x += 0.5) poly(b, F.f, x, TALMA.saw, [[-0.2, 0], [0.2, 0], [0, -0.22]], 0.06, C.brick);
        longBand(b, F, t0, t1, TALMA.saw, h + 0.06, 0.12, C.slate);                               // the slate-hung coping
      } else {
        longBand(b, F, t0, t1, h - 0.25, h + 0.06, 0.25, C.slate);                                 // the mansard's foot
      }
    });
    return {s: [p, q], bands: [[99, C.brick]], wins: wins[k]};
  });
  if (!segs.length) segs.push({s: [0, e.len], bands: [[99, C.brick]], wins: []});
  const corner = cornerT === null ? undefined : {t: cornerT, h: hAt(cornerT)};
  if (corner) { const gt = cAt(CORNER_BAY.gableFrom); extras.push((b, F) => stepGable(b, F, gt, CORNER_BAY.gable, hAt(gt))); }
  return {F: {tag: `k${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true, segs, extra: (b, F) => extras.forEach(x => x(b, F))}, dormers, bays, ...(corner ? {corner} : {})};
}

/**
 * A toothed bell gable over a dakhuis front `w` wide at t (w03-282, the Veerstraat corner): the outline sweeps up from flat feet
 * to a 0.8 m neck in a bell curve ((1 - cos)/2 over the rise), cut into small brick teeth, each tread under a white coping; a
 * white cap and a brick finial pier on the neck, an oval light. Lane gap-bays2-20261208: before, three large steps (a stepped
 * gable, not the photo's bell).
 */
export function bellOutline(hw: number, rise: number, teeth = 6, neck = 0.4): {pts: [number, number][]; treads: [number, number, number][]} {
  const xs = Array.from({length: teeth + 1}, (_, k) => hw - (hw - neck) * k / teeth), ys = xs.map((_, k) => rise * (1 - Math.cos(Math.PI * k / teeth)) / 2);
  const right: [number, number][] = [[hw, 0]], treads: [number, number, number][] = [];
  for (let k = 1; k <= teeth; k++) { right.push([xs[k - 1], ys[k]], [xs[k], ys[k]]); treads.push([xs[k], xs[k - 1], ys[k]]); }
  const left = right.slice().reverse().map(([x, y]): [number, number] => [-x, y]);
  return {pts: [[-hw, 0], ...right, ...left.slice(0, -1)], treads};
}

function stepGable(b: BuildingTools, F: FR, t: number, w: number, h: number) {
  const hw = Math.min(w / 2 - 0.1, 2.6), rise = 3.0, {pts, treads} = bellOutline(hw, rise);
  poly(b, F.f, t, h, pts, 0.4, C.brick, -0.4);
  for (const [x0, x1, y] of treads.slice(0, -1)) for (const sg of [-1, 1]) slab(b, F.f, t + sg * (x0 + x1) / 2, h + y, x1 - x0 + 0.06, 0.08, 0.46, C.white, -0.42);
  slab(b, F.f, t, h + rise, 0.9, 0.12, 0.48, C.white, -0.42);
  slab(b, F.f, t, h + rise + 0.12, 0.3, 0.5, 0.3, C.brick, -0.3);
  archBand(b, F.f, t, h + rise * 0.45, 0.6, 0.6, 0.08, 0.03, C.white, 0, 8);
}

/**
 * De Pijp's mansard storey: 3DBAG draws the slate mansard over the three-storey stretches as a vertical wall 1 m behind the front
 * (9.3-15.4 m) over a narrow sloped strip. It is drawn in slate with the fourth storey's wide windows at its foot and a row of
 * small square attic lights above, on the fronts' 3.8 m pitch.
 */
const mansard = (): Zone => ({
  bands: [[99, C.slate]],
  rows: [{y: [9.85, 11.2], pitch: 3.8, w: 2.5, o: {depth: 0.14, frame: C.frame, edge: 0.07, cols: 3}}, {y: [12.3, 12.95], pitch: 3.8, w: 0.65, o: {depth: 0.12, frame: C.frame, edge: 0.06}}],
});

/**
 * Court walls left plain (native x, z of the wall's centre): kuipers-vlietstraat's two court walls behind Vlietstraat 60-64, whose
 * 3DBAG faces stand a few centimetres apart on two planes, so the openings gate reads their ground-floor windows as past the wall.
 * Not seen from any street.
 */
const PLAIN_HOLDOUTS: [number, number][] = [[28.49, 1.24], [26.47, 3.12]];

/**
 * Openings left out (native x, z and a height inside the opening), by the part's first pand: on kuipers-lutmastraat the
 * Mauvestraat corner block's three attic lights over the oriels, the west door of the portiek under them and the first portiek west of it, where the corner block's
 * 15.0 m run and the 121 m Lutmastraat run meet end to end on one plane 10 cm apart (the openings gate reads them as past the
 * wall). Every other opening of the front stands.
 */
const GATE_HOLDOUTS: Record<string, [number, number, number][]> = {
  [String((lutmaSource as {bagId: string}).bagId)]: [[45.41, -32.08, 13.05], [47.66, -32.57, 13.05], [49.91, -33.07, 13.05], [37.82, -30.05, 1.15], [49.27, -32.47, 1.17]],
};

/** The court sides (gardens and sheds, no public view): a plain grid on the style's storeys. */
const court = (st: Style, yt: number): Zone => ({
  bands: [[99, C.brick]],
  rows: (st === 'veer' ? [VEER.ground, ...VEER.rows] : [TALMA.ground, ...TALMA.rows]).filter(y => y[1] < yt - 0.4)
    .map(y => ({y, pitch: 2.8, w: 1.3, o: {depth: 0.16, frame: C.frame, edge: 0.06, cols: 2}})),
});

/**
 * De Pijp's mansard walls: 3DBAG gives their feet a slope of up to 0.32 m along 7.5 m (9.15 -> 9.47), which fails the
 * hand-block kit's rectangle test, so they stayed raw shell in the front's brick with no windows. A wall whose foot lies
 * above `above` and whose foot vertices (within 0.45 m of its lowest point) spread less than 0.45 m has them squared to the
 * lowest; the 0.3 m it gains below runs into the roof strip in front of it.
 */
export function squareUpperFeet<T extends {type?: string; rings: number[][][]}>(surfaces: T[], above = 8.5): T[] {
  return surfaces.map(f => {
    if (f.type !== 'WallSurface') return f;
    const r = f.rings[0], yb = Math.min(...r.map(p => p[1])), foot = r.filter(p => p[1] < yb + 0.45);
    if (yb <= above || foot.length < 2 || Math.max(...foot.map(p => p[1])) - yb < 0.01) return f;
    return {...f, rings: [r.map(p => (p[1] < yb + 0.45 ? [p[0], yb, p[2]] : p)), ...f.rings.slice(1)]};
  });
}

function build(b: BuildingTools, raw: Src, st: Style) {
  const feet0 = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const feet = st === 'talma' ? squareUpperFeet(feet0 as never) as typeof feet0 : feet0;
  const split = feet.map(f => splitSteppedWalls([f])), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, raw === (vlietSource as unknown) ? 0.22 : 0.08) as never) as never}; // Vlietstraat: 3DBAG leaves a 0.2 m slit between two panden, ground to ridge (a 30.8 m open loop)
  const all = raw.complexRings, own = raw.nativeRings, ownIds = new Set([raw.bagId, ...raw.extraBagIds]);
  const isCourt = (x: number, z: number) => inCourt(all, x, z);
  const runs = outerRuns({...raw, surfaces: split.flat(), nativeRings: all} as never, isCourt).filter(e => e.len >= 1.6);
  const made = runs.map((e, i) => {
    const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
    // a dakhuis: a piece standing 1.2 m or more over both neighbours on its run
    const ps = (e.pieces ?? []).map(([p, q, h]) => ({s: (p[0] - e.a[0]) * u[0] + (p[1] - e.a[1]) * u[1], h})).sort((x, y) => x.s - y.s);
    const gable = ps.map((x, k) => x.h >= 14.5 && (ps[k - 1]?.h ?? 0) < x.h - 1.2 && (ps[k + 1]?.h ?? 0) < x.h - 1.2);
    return front(st, i, e, own, gable, GATE_HOLDOUTS[raw.bagId] ?? []);
  });
  const inOther = (x: number, z: number) => all.some((r, k) => !ownIds.has(raw.complexBagIds[k]) && inRing(r, x, z));
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: st === 'veer' ? C.roof : C.slate, ledge: C.brick, setbackAbove: st === 'veer' ? 99 : 8.9, // the mansard walls' feet sit at 9.1-9.3 m setbackColour: C.slate,
    gridDefaults: {depth: 0.16, edge: 0.06, frame: C.frame},
    // the Schinkelbuurt roofs all in red pantile: 3DBAG's flat shards along the ridges and over the dakhuizen read as notched grey
    // slabs from above in slate
    roofFor: () => (st === 'veer' ? C.roof : C.slate),
    zoned: w => (st === 'talma' && w.yb > 8.5 && w.yt - w.yb > 2 ? mansard() : w.yt - w.yb > 5 && w.len > 3.0 && isCourt(w.cx + w.n[0] * 1.5, w.cz + w.n[1] * 1.5) ? court(st, w.yt) : null),
    plain: w => w.yt - w.yb < 2.5 || w.len < 2.2 || inOther(w.cx + w.n[0] * 0.3, w.cz + w.n[1] * 0.3) || PLAIN_HOLDOUTS.some(([x, z]) => raw === (vlietSource as unknown) && Math.hypot(w.cx - x, w.cz - z) < 1.6),
  });
  made.forEach(({F, dormers, bays, corner}) => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
    const FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
    // a dormer only where the roof behind it is one plane across its width (not over a hip or a dakhuis's cheek, where its pane
    // ran through the next roof face)
    const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FR.f.origin[0] + u[0] * t + F.n[0] * o, FR.f.origin[1] + u[1] * t + F.n[1] * o);
    const even = (t: number) => [-0.7, -1.7, -2.7].every(o => { const c = roofAt(t, o); return c !== null && [-0.8, 0.8].every(d => { const y = roofAt(t + d, o); return y !== null && Math.abs(y - c) < 0.25; }); });
    if (st === 'veer') for (const [s, h] of dormers.filter(([x]) => even(x))) dormer(b, FR, src as never, s, h - 0.8, {...PALETTE, white: C.white, roof: C.white, glass: C.glass}, {hw: 0.6, back: -0.9, rise: 0.6});
    for (const t of bays) cantedBayOn(b, FR.f, {plan: {t, base: 2.6, front: 1.8, out: 0.5}, body: [3.3, 11.55],
      windows: TALMA.rows.map(([y0, y1]) => ({y0, y1, cols: 3, rows: 1, margin: 0.2, out: 0.02})),
      bands: [{y: 11.55, h: 0.3, d: 0.15, colour: C.white}, ...TALMA.rows.map(([y0]) => ({y: y0 - 0.12, h: 0.12, d: 0.05, colour: C.white}))],
      corbel: {y0: 2.75, foot: 0.3, colour: C.brick}, colours: {wall: C.brick, trim: C.white, glass: C.glass, frame: C.frame}});
    if (corner) cantedBayOn(b, FR.f, {plan: {t: corner.t, base: CORNER_BAY.base, front: CORNER_BAY.front, out: CORNER_BAY.out}, body: [VEER.cordon[1] + 0.05, corner.h - 0.5],
      windows: VEER.rows.filter(([, y1]) => y1 < corner.h - 0.7).map(([y0, y1]) => ({y0, y1, cols: 1, rows: 2, rowWeights: [0.25, 0.75], sideCols: 1, margin: 0.25, out: 0.02})),
      bands: [{y: corner.h - 0.5, h: 0.2, d: 0.08, colour: C.white}], corbel: {y0: 2.6, foot: 0.3, colour: C.white},
      colours: {wall: C.brick, trim: C.white, glass: C.glass, frame: C.frame}});
  });
}

export const KUIPERS_PARTS = {'kuipers-vaartstraat': [vaartSource, 'veer'], 'kuipers-vlietstraat': [vlietSource, 'veer'],
  'kuipers-lutmastraat': [lutmaSource, 'talma'], 'kuipers-talmastraat': [talmaSource, 'talma']} as unknown as Record<string, [Src, Style]>;
export const buildKuipers = (id: string) => (_w: number, _d: number, b: BuildingTools) => { const [src, st] = KUIPERS_PARTS[id]; build(b, src, st); };
