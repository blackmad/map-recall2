import type {BuildingTools} from './cultural-builders';
import {ledgeStrip, roofHeightAt, slab} from './nearbar-kit';
import {face, fabricAwning, flushFaces, geom, opening, strut, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import type {Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls, toRing} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import amstelSource from './loogman-amstelkade-footprints.json';
import maasSource from './loogman-maasstraat-footprints.json';
import slingerSource from './loogman-slingerbeekstraat-footprints.json';
import churchillSource from './loogman-churchill-laan-footprints.json';

/**
 * G.A.M. Loogman's 1923 housing round the block of the Amstelkade, Slingerbeekstraat, Churchill-laan and Maasstraat
 * (Rivierenbuurt, Plan Zuid; ordekaart object 11133, orde 1, 35 BAG panden). Six three-storey rows round a court, open at the
 * corners and in the middle of the Amstelkade and Churchill-laan sides. Four models on the whole complex's frame
 * (block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground), one per street (BAG addresses):
 *  - loogman-amstelkade: Amstelkade 95-105 (6 panden, two rows either side of the lane into the court);
 *  - loogman-maasstraat: Maasstraat 1-23 odd (8 panden);
 *  - loogman-slingerbeekstraat: Slingerbeekstraat 2-28 even (14 panden, a curved row of 12 and a pair);
 *  - loogman-churchill-laan: Churchill-laan 110-132 even (7 panden, two rows).
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/loogman-*-brief.md (50 px per metre),
 * positions in `LAYOUTS` in metres from each crop's left end, heights on the Amstelkade crops (their eaves match 3DBAG):
 *  - a deep cream eaves round every roof: the soffit rises from the wall head (0.85 m under the roof) to a slim fascia 1 m out,
 *    on small struts, stepping with the panden's roof heights;
 *  - three storeys of brown brick over a greyer ground storey under a dark course at 2.5 m; cream-framed window groups, the
 *    wide ones split by a cream boarded panel; brown doors in cream frames, the pairs beside a cream panel;
 *  - the Slingerbeekstraat bays (a brick box over the door pair from 2.85 m to the eaves, on a corbelled apron, a concrete
 *    canopy under it), the Maasstraat canted oriels, brick balcony boxes on the end walls, shop fronts on the Maasstraat.
 * Walls no crop was read for (the court, the short end and corner pieces) take the storey rows on an even pitch.
 */
const C = {brick: 'brick', plinth: 'greyBrick', course: 'bronze', frame: 'frame', eaves: 'stone', canopy: 'concrete', door: 'red',
  roof: 'slate', glass: 'glass', dark: 'dark', awning: 'copper'} as const satisfies Record<string, Col>;
type Src = Shell & {bagId: string; extraBagIds: string[]; surfacePand: number[]; complexRings: number[][][]};
type Surf = {type: string; rings: number[][][]};
type Row = [number, number];

/** Storey rows over the pavement (Amstelkade w01-5 / w02-347, the pavement at the crop's py 595). */
const G: Row = [0.8, 2.45], DOOR: Row = [0.1, 2.42], S1: Row = [4.15, 5.6], S2: Row = [7.15, 8.6], SHOP: Row = [0.3, 3.0];
const BANDS: [number, Col][] = [[2.5, C.plinth], [2.78, C.course], [99, C.brick]];
/** The eaves: soffit from (wall, roof - DROP) up to (OUT, roof - FASCIA), fascia to roof + LIP. */
const DROP = 0.8, FASCIA = 0.35, OUT = 1.0, LIP = 0.05;
const BOX: Row = [2.85, 4.45];
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, ...o});
/** The panel between the two halves of a window group (the crops: 0.62 m in the 4.9 m groups, 0.55 m in the 2.7 m ones). */
const panelW = (w: number) => (w > 3.5 ? 0.62 : 0.55);
/** Glazing bars of a panelled group: each half split in two (three lights with a narrow side light in the wide halves). */
function panelCols(w: number): number[] {
  const p = panelW(w), h = (w - p) / 2, half = h > 1.6 ? [h * 0.17, h * 0.585] : h > 0.95 ? [h / 2] : [];
  return [...half, h, h + p, ...half.map(x => w - x).reverse()];
}

/**
 * Elements of an explicit front, `kind:s[:...]` with s in metres from the crop's left end:
 *  w:s:w[:p|n]   a window on both upper storeys (p: a panelled group; n lights, default by width); w1 / w2 one storey only;
 *  g:s:w[:n]     a ground window; d:s:w a door; dd:s:w a door pair beside a cream panel; S:s:w[:top] a shop window (an open retail bay; its top when a canopy slab hangs under 3 m);
 *  aw:s0:s1      a striped drop-arm awning over the shop windows; K:s0:s1:y[:out] a canopy slab with its top at y;
 *  bb:s:w:o:ww   a brick bay box from the apron to the eaves, its windows ww wide (panelled) on both upper storeys;
 *  ap:s:w:o      the corbelled brick apron under a bay (2.85-4.45 m); bx:s:w:o a brick balcony box over the ground storey;
 *  cb:s:w:o      a canted oriel from 3.0 m to the eaves, front facet w, cheeks at 45 deg o deep, a panelled group per storey;
 *  fp:s:w:y0:y1  a framed blind panel (a shop's sign field).
 */
type Layout = {tag: string; a: P2; b: P2; els: string};
const LAYOUTS: Record<string, Layout[]> = {
  'loogman-amstelkade': [
    /** w01-5 (recording_2025-09-29_08-04-19_00040): Amstelkade 100-105, two mirrored houses a side of the door pair. */
    {tag: 'w01', a: [-13, -29.13], b: [-32.68, -30.93], els: 'w:1.0:0.9 w:4.97:4.86:p w:9.82:2.64:p w:14.65:4.9:p w:18.6:0.88 '
      + 'd:0.98:0.96 g:3.68:1.44 g:6.28:1.36 dd:9.67:2.06 g:13.23:1.34 g:15.82:1.3 d:18.45:0.75'},
    /** w02-347 (_00044): Amstelkade 95-99. */
    {tag: 'w02', a: [17.54, -31.26], b: [3.08, -28.04], els: 'w:1.3:0.8 w:5.5:4.86:p w:10.2:2.68:p w:13.37:1.54 '
      + 'd:1.4:0.8 g:4.06:1.4 g:6.66:1.4 dd:10.15:2.22 g:13.28:1.36'},
  ],
  'loogman-maasstraat': [
    /** w01-275 (recording_2025-07-15_08-32-06_03312): Maasstraat 1-23, shops on the ground storey, two canted oriels. The shop
     * window at 28.1 is 3.2 m (read 3.3: it touched the door at 25.9 and the kit dropped it); the one at 37.9 is still not cut. */
    {tag: 'w01', a: [-57.8, -23.75], b: [-61.27, 15.61], els: 'w:1.6:1.6 cb:5.0:2.2:0.4 w:9.93:5.14:p w:15.0:2.74:p w:20.1:5.12:p '
      + 'w:25.1:2.72:p w:30.2:5.14:p cb:35.05:2.2:0.4 w:38.5:1.6 S:2.0:3.3 d:4.3:0.8 S:8.2:2.8 S:12.0:3.2 d:14.05:0.7 d:15.8:0.8 '
      + 'g:18.75:1.5 g:21.5:1.4 d:24.35:0.9 d:25.9:1.0 S:28.1:3.2:2.75 S:32.0:2.8:2.55 d:35.8:0.8 S:37.9:3.0:2.7 aw:8.6:16.6 '
      + 'K:26.6:30.2:2.95:0.6 K:30.3:33.7:2.75:0.6 K:37.2:39.4:2.9:0.6'},
    /** w02-185 (recording_2025-07-14_12-49-24_01683): the Churchill-laan end of Maasstraat 21-23, a shop window, a framed sign
     * field, the brick balcony box under the middle column. */
    {tag: 'w02', a: [-62.98, 25.84], b: [-52.83, 26.68], els: 'w:4.95:0.95 w:8.2:0.85 bx:4.98:2.15:0.5 S:2.25:3.0 fp:5.8:2.6:1.05:2.4 g:8.5:1.6'},
  ],
  'loogman-slingerbeekstraat': [
    /** w01-82 (recording_2025-07-15_08-32-06_03268): Slingerbeekstraat 2-12, the bay over the door pair of 6-8. */
    {tag: 'w01', a: [45.28, -0.91], b: [41.64, -26.86], els: 'w:0.75:0.9 w:4.45:4.6:p w:14.95:5.3:p w:20.03:2.66:p w:23.45:2.1:3 '
      + 'd:0.5:0.8 g:3.68:1.16 g:6.1:1.2 dd:9.85:2.2 g:13.5:1.44 g:16.3:1.4 dd:19.9:2.06 g:23.3:1.8:3 bb:9.95:2.9:0.45:2.3 ap:9.65:3.7:0.55 K:7.9:11.8:2.85:0.8'},
    /** w02-91 (_03273): Slingerbeekstraat 14-24, the bay over the door pair of 18-20. */
    {tag: 'w02', a: [44.96, 25.12], b: [45.28, -0.91], els: 'w:2.18:1.96:3 w:5.5:2.6:p w:10.67:5.26:p w:20.98:4.84:p w:25.3:0.9 '
      + 'g:2.38:1.64:3 dd:5.8:2.06 g:9.22:1.44 g:12.07:1.46 dd:15.9:2.2 g:19.7:1.44 g:22.6:1.44 d:25.5:0.8 bb:15.85:2.9:0.45:2.28 ap:15.93:3.54:0.55 '
      + 'K:14.1:17.8:2.85:0.8'},
    /** w03-347 (_03255): the Amstelkade end of Slingerbeekstraat 2, a near-blank brick end with a balcony box. */
    {tag: 'w03', a: [41.84, -37.43], b: [28.6, -34.41], els: 'w:1.0:0.85 w:5.4:0.85 w2:8.6:0.85 w1:9.7:0.85 w:12.9:0.85 bx:5.35:2.1:0.5 g:1.1:0.6:1 g:9.7:0.85:1'},
  ],
  'loogman-churchill-laan': [
    /** w01-185 (recording_2025-07-14_12-49-24_01677): Churchill-laan 122-130. */
    {tag: 'w01', a: [-37.91, 27.34], b: [-18.09, 29.03], els: 'w:0.45:0.78 w:4.65:5.18:p w:9.8:2.8:p w:14.92:5.24:p w:19.15:0.86 '
      + 'd:0.5:0.8 g:3.27:1.46 g:6.09:1.54 dd:9.78:2.36 g:13.39:1.42 g:16.26:1.4 d:19.04:0.8'},
    /** w02-185 (_01669): Churchill-laan 110-120. */
    {tag: 'w02', a: [2, 30.84], b: [21.68, 32.64], els: 'w:0.45:0.8 w:4.66:5.2:p w:9.78:2.76:p w:14.8:5.12:p w:18.98:0.84 '
      + 'd:0.48:0.84 g:3.25:1.5 g:6.07:1.46 dd:9.78:2.28 g:13.32:1.36 g:16.1:1.4 d:18.9:0.8'},
  ],
};

/** The roof height just behind a point of a front (s along it). */
type Ctx = {src: Shell; L: Layout; u: P2; n: P2};
const roofBehind = (c: Ctx, s: number) => {
  const x = c.L.a[0] + c.u[0] * s, z = c.L.a[1] + c.u[1] * s;
  for (const o of [0.3, 0.6, 1.0, 1.5]) { const y = roofHeightAt(c.src.surfaces as never, x - c.n[0] * o, z - c.n[1] * o); if (y !== null) return y; }
  return 10.4;
};

/** A facet face of a bay from plan point p to q (front-local t, o), seen from outside with p on the left. */
function facet(F: FR, p: P2, q: P2): FR {
  const ax = F.f.origin[0] + F.f.tangent[0] * p[0] + F.f.n[0] * p[1], az = F.f.origin[1] + F.f.tangent[1] * p[0] + F.f.n[1] * p[1];
  const cx = F.f.origin[0] + F.f.tangent[0] * q[0] + F.f.n[0] * q[1], cz = F.f.origin[1] + F.f.tangent[1] * q[0] + F.f.n[1] * q[1];
  const len = Math.hypot(cx - ax, cz - az), tx = (cx - ax) / len, tz = (cz - az) / len;
  return {f: {origin: [ax, az], tangent: [tx, tz], n: [-tz, tx]}, len};
}
const world = (F: FR, t: number, y: number, o: number): [number, number, number] =>
  [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * o, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * o];
/** A planar polygon (world points) with its winding turned to face `want` (a direction the normal should agree with). */
function polyFacing(pts: [number, number, number][], want: [number, number, number]): number[] {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], c = pts[(i + 1) % pts.length];
    nx += (a[1] - c[1]) * (a[2] + c[2]); ny += (a[2] - c[2]) * (a[0] + c[0]); nz += (a[0] - c[0]) * (a[1] + c[1]);
  }
  const v = nx * want[0] + ny * want[1] + nz * want[2] >= 0 ? pts : [...pts].reverse();
  const out: number[] = [];
  for (let i = 1; i + 1 < v.length; i++) out.push(...v[0], ...v[i], ...v[i + 1]);
  return out;
}

/**
 * A bay prism on front F: plan from (t0, 0) through `plan` to (t1, 0) in front-local (t, o), walls y0-y1 with openings per
 * facet (`wins(k, len)`: [t, y, w, h, opts] on facet k), a brick soffit under it and a flat brick cap.
 */
function bay(b: BuildingTools, F: FR, plan: P2[], y0: number, y1: number, wins: (k: number, len: number) => [number, number, number, number, OpenOpts][], top = true) {
  for (let k = 0; k + 1 < plan.length; k++) {
    const fr = facet(F, plan[k], plan[k + 1]), fc = face(fr, y0, y1, C.brick);
    for (const [t, y, w, h, o] of wins(k, fr.len)) opening(b, fc, t, y, w, h, o);
  }
  const ring = plan.map(p => world(F, p[0], 0, p[1]));
  const at = (y: number) => ring.map(p => [p[0], y, p[2]] as [number, number, number]);
  b.add(geom([...polyFacing(at(y0), [0, -1, 0]), ...(top ? polyFacing(at(y1), [0, 1, 0]) : [])]), C.brick);
}

type Made = {F: Front; dress: ((b: BuildingTools, F: FR) => void)[]};
function makeFront(L: Layout, src: Shell): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len], n: P2 = [-u[1], u[0]];
  const ctx: Ctx = {src, L, u, n};
  const wins: Win[] = [], dress: Made['dress'] = [], panels: [number, number, Row][] = [];
  const win = (s: number, w: number, y: Row, k: string | undefined) => {
    if (k === 'p') { wins.push({s, w, y, o: WIN({colsAt: panelCols(w)})}); panels.push([s, w, y]); return; }
    const cols = k ? Number(k) : w < 1.0 ? 1 : w < 2.0 ? 2 : w < 2.6 ? 3 : 4;
    wins.push({s, w, y, o: WIN({cols})});
  };
  const doorO = (cols: number[] = []): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.07, frame: C.frame, back: C.door, colsAt: cols});
  for (const tok of L.els.split(/\s+/).filter(Boolean)) {
    const [k, ...v] = tok.split(':'), q = v.map(Number), s = q[0];
    if (k === 'w') { win(s, q[1], S1, v[2]); win(s, q[1], S2, v[2]); }
    else if (k === 'w1') win(s, q[1], S1, v[2]);
    else if (k === 'w2') win(s, q[1], S2, v[2]);
    else if (k === 'g') wins.push({s, w: q[1], y: G, o: WIN({cols: q[2] || (q[1] < 1 ? 1 : q[1] < 1.7 ? 2 : 3), bars: [(G[1] - G[0]) * 0.74]})});
    else if (k === 'd') wins.push({s, w: q[1], y: DOOR, o: doorO()});
    else if (k === 'dd') { const p = 0.3, h = (q[1] - p) / 2; wins.push({s, w: q[1], y: DOOR, o: doorO([h, h + p])}); panels.push([s, q[1], DOOR]); }
    // a shop window: an open retail bay (live retail, 2D sweep 2026-12-17)
    else if (k === 'S') wins.push(retailBay(s, q[1], q[2] ? [SHOP[0], q[2]] : SHOP));
    else if (k === 'fp') wins.push({s, w: q[1], y: [q[2], q[3]], o: {depth: 0.06, edge: 0.08, frame: C.frame, back: C.brick}});
    else if (k === 'aw') dress.push((b, F) => fabricAwning(b, F, s, q[1] - s, 2.95, 1.4, 0.55, C.awning, C.dark));
    else if (k === 'K') dress.push((b, F) => slab(b, F.f, (s + q[1]) / 2, q[2] - 0.18, q[1] - s, 0.18, q[3] ?? 0.6, C.canopy));
    else if (k === 'ap' || k === 'bx') {
      const w = q[1], o = q[2];
      dress.push((b, F) => {
        // the cream cap closes the box (no brick lid under it)
        bay(b, F, [[s - w / 2, 0], [s - w / 2, o], [s + w / 2, o], [s + w / 2, 0]], BOX[0], BOX[1], () => [], false);
        slab(b, F.f, s, BOX[1], w + 0.08, 0.07, o + 0.04, C.eaves, 0);
      });
    } else if (k === 'bb') {
      const w = q[1], o = q[2], ww = q[3];
      dress.push((b, F) => {
        const top = roofBehind(ctx, s) - DROP + (DROP - FASCIA) * o / OUT;
        bay(b, F, [[s - w / 2, 0], [s - w / 2, o], [s + w / 2, o], [s + w / 2, 0]], BOX[1], top,
          (fk, fl) => (fk === 1 ? [S1, S2].map(y => [fl / 2, y[0], ww, y[1] - y[0], WIN({colsAt: panelCols(ww)})] as [number, number, number, number, OpenOpts]) : []));
        for (const y of [S1, S2]) panelAt(b, F, s, ww, y, o);
      });
    } else if (k === 'cb') {
      const w = q[1], o = q[2], ww = w - 0.3;
      dress.push((b, F) => {
        const top = roofBehind(ctx, s) - DROP + (DROP - FASCIA) * o / OUT, ch = o * Math.SQRT2;
        bay(b, F, [[s - w / 2 - o, 0], [s - w / 2, o], [s + w / 2, o], [s + w / 2 + o, 0]], 3.0, top, (fk, fl) => {
          const out: [number, number, number, number, OpenOpts][] = [];
          for (const y of [S1, S2]) {
            if (fk === 1) out.push([fl / 2, y[0], ww, y[1] - y[0], WIN({colsAt: panelCols(ww)})]);
            else if (ch > 0.45) out.push([fl / 2, y[0], ch - 0.2, y[1] - y[0], WIN()]);
          }
          return out;
        });
        for (const y of [S1, S2]) panelAt(b, F, s, ww, y, o);
        // the corbel under the oriel: two brick courses stepping out
        slab(b, F.f, s, 2.78, w + 2 * o - 0.3, 0.22, o * 0.5, C.brick, 0);
      });
    }
  }
  // the cream panels inside the groups and between the door pairs, on the wall piece's own plane (the Slingerbeekstraat chords
  // run 0.1-0.2 m off the curved row's facets)
  dress.push((b, F) => {
    const mean = (F.f.origin[0] - L.a[0]) * n[0] + (F.f.origin[1] - L.a[1]) * n[1];
    for (const [s, w, y] of panels) {
      const pw = y === DOOR ? 0.3 : panelW(w), depth = y === DOOR ? 0.22 : 0.16;
      // a panel over a kink between two facets of the curved row is drawn in two parts, each on its own facet
      for (const [a, c] of pieceSpans(src, L, u, n, s - pw / 2, s + pw / 2)) {
        const m = (a + c) / 2;
        panelAt(b, F, m, w, y, planeAt(src, L, u, n, m, mean) - mean, c - a - 0.02, depth);
      }
    }
  });
  return {F: {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs: [{s: [0, len], bands: BANDS, wins}]}, dress};
}
/** [s0, s1] cut at the ends of the street wall pieces standing on the ground (the facets of a curved row). */
function pieceSpans(src: Shell, L: Layout, u: P2, n: P2, s0: number, s1: number): [number, number][] {
  const cuts = new Set<number>();
  for (const sf of src.surfaces as unknown as Surf[]) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], os = r.map(p => (p[0] - L.a[0]) * n[0] + (p[2] - L.a[1]) * n[1]);
    if (Math.abs(os[0]) > 1.2 || Math.min(...r.map(p => p[1])) > 1) continue;
    for (const p of r) { const t = (p[0] - L.a[0]) * u[0] + (p[2] - L.a[1]) * u[1]; if (t > s0 + 0.05 && t < s1 - 0.05) cuts.add(+t.toFixed(3)); }
  }
  const xs = [s0, ...[...cuts].sort((x, y) => x - y), s1];
  return xs.slice(0, -1).map((x, i) => [x, xs[i + 1]] as [number, number]).filter(([x, y]) => y - x > 0.06);
}
/** The offset (along n from the crop line) of the street wall piece standing on the ground at s, else `dflt`. */
function planeAt(src: Shell, L: Layout, u: P2, n: P2, s: number, dflt: number): number {
  let best: number | null = null, bestTop = -1;
  for (const sf of src.surfaces as unknown as Surf[]) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], ss = r.map(p => (p[0] - L.a[0]) * u[0] + (p[2] - L.a[1]) * u[1]), os = r.map(p => (p[0] - L.a[0]) * n[0] + (p[2] - L.a[1]) * n[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss), i0 = ss.indexOf(s0), i1 = ss.indexOf(s1);
    // a facet within ~6 deg of the chord, standing on the ground, over s: its offset there by its two ends
    if (s1 - s0 < 0.3 || Math.abs(os[i1] - os[i0]) > 0.1 * (s1 - s0) || Math.abs(os[i0]) > 1.2 || Math.min(...r.map(p => p[1])) > 1) continue;
    if (s < s0 - 0.02 || s > s1 + 0.02) continue;
    const top = Math.max(...r.map(p => p[1]));
    if (top > bestTop) { bestTop = top; best = os[i0] + (os[i1] - os[i0]) * (s - s0) / (s1 - s0); }
  }
  return best ?? dflt;
}
/** The cream panel in the middle of a group of width w centred at s (in a bay standing `o` out), inside the reveal. */
function panelAt(b: BuildingTools, F: FR, s: number, w: number, y: Row, o = 0, pw = panelW(w), depth = 0.16) {
  const f = o ? {...F.f, origin: [F.f.origin[0] + F.f.n[0] * o, F.f.origin[1] + F.f.n[1] * o] as P2} : F.f;
  ledgeStrip(b, f, s, y[0] + 0.07, pw, y[1] - y[0] - 0.14, 0.1, C.frame, -depth);
}

/**
 * The deep eaves round every roof (the crops: a soffit rising from the brick head to a slim cream fascia about 1 m out, on small
 * struts every ~3 m; it steps with the panden's roofs). Drawn on each roof polygon's outer edges: an edge is outer when no roof
 * stands within 0.35 m beyond it (court and street sides alike); a roof beyond it (a higher or lower neighbour) is a party line
 * and takes none. Corners between outer edges are mitred; an eaves run that stops is closed by an end cap.
 */
function eaves(b: BuildingTools, src: Shell) {
  const surfs = src.surfaces as unknown as Surf[];
  const pos: number[] = [], soff: number[] = [];
  const struts: [[number, number, number], [number, number, number]][] = [];
  for (const sf of surfs) {
    if (sf.type !== 'RoofSurface') continue;
    // the plan ring, cleaned of short and collinear edges
    let r = sf.rings[0].map(p => [p[0], p[1], p[2]]);
    for (let pass = 0; pass < 3; pass++) {
      r = r.filter((p, i) => { const q = r[(i + 1) % r.length]; return Math.hypot(q[0] - p[0], q[2] - p[2]) > 0.25; });
      r = r.filter((p, i) => {
        const a = r[(i - 1 + r.length) % r.length], c = r[(i + 1) % r.length];
        const ux = p[0] - a[0], uz = p[2] - a[2], vx = c[0] - p[0], vz = c[2] - p[2];
        return Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz)) > 0.07;
      });
    }
    if (r.length < 3) continue;
    const H = Math.max(...r.map(p => p[1]));
    if (H < 6) continue;
    const ring = r.map(p => [p[0], p[2]] as P2), N = ring.length;
    const inside = (x: number, z: number) => toRing(ring, x, z) > 1e-6 && pip(ring, x, z);
    const cx = ring.reduce((a, p) => a + p[0], 0) / N, cz = ring.reduce((a, p) => a + p[1], 0) / N;
    const edges = ring.map((p, i) => {
      const q = ring[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]), t: P2 = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
      let nn: P2 = [-t[1], t[0]];
      const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (inside(mx + nn[0] * 0.2, mz + nn[1] * 0.2)) nn = [-nn[0], -nn[1]];
      // the short side walls of the stair projections on the court side (the frame's origin is the court's middle) take none: their
      // eaves met in the notches and left the audit's street-height rays skimming the walls under them (see-through)
      const court = L < 3.0 && Math.hypot(mx, mz) < Math.hypot(cx, cz);
      const outer = L > 0.6 && !court && [0.2, 0.5, 0.8].every(f => roofHeightAt(surfs as never, p[0] + (q[0] - p[0]) * f + nn[0] * 0.35, p[1] + (q[1] - p[1]) * f + nn[1] * 0.35) === null);
      return {p, q, L, t, n: nn, outer};
    });
    const off = (i: number, atEnd: boolean): P2 => {
      const e = edges[i], j = atEnd ? (i + 1) % N : (i - 1 + N) % N, nb = edges[j], v = atEnd ? e.q : e.p;
      if (!nb.outer) return [v[0] + e.n[0] * OUT, v[1] + e.n[1] * OUT];
      const mx = e.n[0] + nb.n[0], mz = e.n[1] + nb.n[1], d = 1 + e.n[0] * nb.n[0] + e.n[1] * nb.n[1];
      if (d < 0.35) return [v[0] + e.n[0] * OUT, v[1] + e.n[1] * OUT];
      return [v[0] + mx / d * OUT, v[1] + mz / d * OUT];
    };
    const yS = H - DROP, yF = H - FASCIA, yT = H + LIP;
    edges.forEach((e, i) => {
      if (!e.outer) return;
      const q0 = off(i, false), q1 = off(i, true);
      const P = (v: P2, y: number): [number, number, number] => [v[0], y, v[1]];
      const out: [number, number, number] = [e.n[0], 0, e.n[1]];
      soff.push(...polyFacing([P(e.p, yS), P(e.q, yS), P(q1, yF), P(q0, yF)], [e.n[0] * 0.5, -1, e.n[1] * 0.5]));
      pos.push(...polyFacing([P(q0, yF), P(q1, yF), P(q1, yT), P(q0, yT)], out));
      pos.push(...polyFacing([P(e.p, yT), P(e.q, yT), P(q1, yT), P(q0, yT)], [0, 1, 0]));
      // end caps where the run stops (the neighbour edge is a party line)
      for (const [nb, v, qv, dir] of [[edges[(i - 1 + N) % N], e.p, q0, -1], [edges[(i + 1) % N], e.q, q1, 1]] as const) {
        if (nb.outer) continue;
        pos.push(...polyFacing([P(v, yS), P(qv, yF), P(qv, yT), P(v, yT)], [e.t[0] * dir, 0, e.t[1] * dir]));
      }
      // struts under the soffit every ~3 m, clear of the ends
      const k = Math.floor((e.L - 0.8) / 3.0);
      for (let m = 0; m < k; m++) {
        const f = (0.4 + (m + 0.5) * (e.L - 0.8) / k) / e.L, x = e.p[0] + (e.q[0] - e.p[0]) * f, z = e.p[1] + (e.q[1] - e.p[1]) * f;
        const o = 0.62, ys = yS + (yF - yS) * o / OUT - 0.02;
        struts.push([[x + e.n[0] * 0.02, yS - 0.4, z + e.n[1] * 0.02], [x + e.n[0] * o, ys, z + e.n[1] * o]]);
      }
    });
  }
  if (pos.length) b.add(geom(pos), C.eaves);
  if (soff.length) b.add(geom(soff), C.eaves);
  for (const [a, c] of struts) strut(b, a, c, 0.035, C.eaves, 4);
}
function pip(ring: P2[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], c = ring[j];
    if ((a[1] > z) !== (c[1] > z) && x < (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function build(b: BuildingTools, id: string, raw: Src) {
  const dd = dropDoubledWalls(raw.surfaces as Surf[], raw.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => dd.pands[i]));
  // 3DBAG's flat roofs fall 0.3-0.5 m to the back with a different fall per pand, so the roof corners on a pand seam stand up to
  // 0.15 m apart in height (Churchill-laan 116/118: a 30 m open loop along the seam): snap across panden at 0.2 m, not 0.08
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, 0.2) as never) as never};
  const made = (LAYOUTS[id] ?? []).map(L => makeFront(L, src));
  for (const M of made) M.F.extra = (bb, FF) => { for (const d of M.dress) d(bb, FF); };
  // walls against another part of the complex stand on its outline: drawn plain
  const own = new Set(raw.nativeRings.map(r => JSON.stringify(r))), others = raw.complexRings.filter(r => !own.has(JSON.stringify(r)));
  const seam = (x: number, z: number) => others.some(r => toRing(r, x, z) < 0.3);
  // the narrow facets (the canted corner bays 3DBAG draws from the ground, 0.5-1.3 m) take one light per upper storey
  const rows = (top: number, len: number) => (len < 1.3 ? [S1, S2].filter(y => y[1] + DROP + 0.2 < top).map(y => ({y, pitch: len, w: len - 0.22, o: WIN()}))
    : [{y: G, pitch: 2.7, w: 1.3, o: WIN({cols: 2, bars: [(G[1] - G[0]) * 0.74]})},
      ...[S1, S2].filter(y => y[1] + DROP + 0.2 < top).map(y => ({y, pitch: 2.7, w: 1.4, o: WIN({cols: 2})}))]);
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.roof, ledge: C.eaves, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    zoned: w => (w.yt - w.yb > 8 && w.len > 0.9 && w.yb < 1 ? {bands: BANDS, rows: rows(w.yt, w.len)} : null),
    plain: w => w.yt - w.yb < 2.6 || w.len < 0.9 || seam(w.cx, w.cz),
  });
  flushFaces(b);
  eaves(b, src);
}

const SOURCES: Record<string, unknown> = {
  'loogman-amstelkade': amstelSource, 'loogman-maasstraat': maasSource,
  'loogman-slingerbeekstraat': slingerSource, 'loogman-churchill-laan': churchillSource,
};
export const LOOGMAN_IDS = ['loogman-amstelkade', 'loogman-maasstraat', 'loogman-slingerbeekstraat', 'loogman-churchill-laan'] as const;
export const buildLoogman = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, id, SOURCES[id] as Src);
