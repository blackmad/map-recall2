import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, roofHeightAt, type Frame} from './nearbar-kit';
import {flushFaces, resetFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {type Run, type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {fitOn, pandSpans, partRuns, type Src} from './gratama-haga-builder';
import noord from './gulden-aurikel-noord-footprints.json';
import zuid from './gulden-aurikel-zuid-footprints.json';
import nigelle from './gulden-nigellestraat-footprints.json';
import nigAurikel from './gulden-nigelle-aurikel-footprints.json';
import nigFresia from './gulden-nigelle-fresia-footprints.json';

/**
 * Z.D.J.W. Gulden and M. Geldmaker's low-rise housing round the Aurikelstraat, Amsterdam-Noord (1925-27; ordekaart orde 2,
 * objects 14080, 14010 and 14009 in artifacts/blocks/candidates.json): three closed rings of two-storey houses under red
 * pantiled saddle roofs, private gardens and sheds inside. One model per ring:
 *  - gulden-aurikel-noord (14080, 1927, 47 houses): Aurikelstraat 84-178, Wingerdweg 281-387, Sneeuwbalstraat, Heliotroopstraat;
 *  - gulden-aurikel-zuid (14010, 1926, 38 houses): Aurikelstraat 2-82, Wingerdweg 185-279, Azaleastraat 2-12, Heliotroopstraat;
 *  - gulden-nigellestraat (14009, 1925, 34 houses): Nigellestraat 1-49, Azaleastraat 14-66, Latherusstraat 132-154, Aurikelstraat 1-23.
 * Each is a block-complex-prepare.ts shell (--surface-pand --party=shell; the 79 garden sheds under 3 m as --complex rings, so
 * the court test sees the gardens closed) of the BAG panden's 3DBAG LoD2.2 shells, whose saddle roofs with hipped ends read
 * clean and are kept. The sheds stay with the building tiles.
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0; scripts/landmarks/gulden-aurikel-*-brief.md):
 * gulden-aurikel-zuid w01-77 (Wingerdweg, recording_2025-06-30_08-45-16_01344, sunlit) and w04-289 (Aurikelstraat,
 * recording_2025-06-30_08-45-16_01853), gulden-nigellestraat w01-19 (Nigellestraat). The front repeats one 8.5 m house (one BAG
 * pand, three front doors), mirrored house by house: a pair of doors on the party line, a wide two-light window, a single door,
 * a narrow window, the next pair; upstairs two wide two-light windows with top lights. The ground storey is dark purple-brown
 * brick to the door heads, the upper storey salmon-red brick, a white eaves board, long white boarded dormers with dark-framed
 * lights on the street slopes, brick chimneys on the ridge. The 4.5-5.6 m corner houses are one storey under the roof.
 * Not modelled: the house numbers, the letterboxes, the downpipes, the dormers' individual widths (one per house here).
 */
const C = {brick: 'brick', dark: 'greyBrick', white: 'stone', board: 'concrete', frame: 'frame', door: 'dark', dormerFrame: 'green',
  tile: 'red', flat: 'slate', glass: 'glass'} as const satisfies Record<string, Col>;
const WIN = (o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.06, frame: C.frame, cols: 2, ...o});
/** Heights (m) off zuid w01-77 against the eaves at 5.9 m: ground lights 0.85 to 2.15 (sills from w05-199), doors to 2.15, the dark brick to 2.25, the upper
 * lights 2.35 to 0.85 m under the eaves. */
const GROUND: [number, number] = [0.85, 2.15], DOOR: [number, number] = [0.05, 2.15], DARK_TOP = 2.25;
const UP_SILL = 2.35, UP_HEAD = 0.85;
/** The house module along an 8.5 m front, from the wide-window side's door pair (zuid w01-77): s / 8.5. */
const MOD = {pairDoor: 0.55, wide: 2.7, single: 4.9, narrow: 6.4, up2: 5.95, ref: 8.5};
const WIDE = 2.3, NARROW = 1.0, DOOR_W = 0.78;

/** The openings of one house front on [p, q] (mirrored when `flip`), eaves at `top`. Pure: positions along the run.
 *  `upPair` (lane blocks-gulden-nigelle-20261207): each wide upstairs window is a pair of 1.1 m single lights 1.6 m apart, as on
 *  the north fronts of the 1925 rings (gulden-nigelle-aurikel w02-347, gulden-nigelle-fresia w01-315). Absent: unchanged. */
export function houseModule(p: number, q: number, top: number, flip: boolean, upPair = false): Win[] {
  const L = q - p, k = L / MOD.ref, at = (x: number) => (flip ? q - x : p + x), out: Win[] = [];
  const up: [number, number] = [top - UP_SILL, top - UP_HEAD], hasUp = up[0] > DARK_TOP + 0.6;
  const door = (s: number) => out.push({s, w: DOOR_W, y: DOOR, o: {depth: 0.22, frame: C.frame, edge: 0.1, back: C.door, bars: [DOOR[1] - 0.45]}});
  if (L < 6.2) {
    // a 4.5-5.6 m corner house: a door by the party line, one wide light, one upstairs light over it
    door(at(0.6));
    out.push({s: at(L * 0.58), w: Math.min(WIDE, L - 2.2), y: GROUND, o: WIN({bars: [1.05]})});
    if (hasUp) out.push({s: at(L * 0.58), w: Math.min(WIDE, L - 2.2), y: up, o: WIN({bars: [1.05]})});
    return out;
  }
  door(at(MOD.pairDoor));
  door(flip ? p + MOD.pairDoor : q - MOD.pairDoor);
  door(at(MOD.single * k));
  out.push({s: at(MOD.wide * k), w: WIDE, y: GROUND, o: WIN({bars: [1.05]})});
  out.push({s: at(MOD.narrow * k), w: NARROW, y: GROUND, o: WIN({cols: 1, bars: [1.05]})});
  if (hasUp && upPair) for (const s of [MOD.wide * k, MOD.up2 * k]) for (const d of [-0.8, 0.8]) out.push({s: at(s) + d, w: 1.1, y: up, o: WIN({cols: 1, bars: [up[1] - up[0] - 0.42]})});
  else if (hasUp) for (const s of [MOD.wide * k, MOD.up2 * k]) out.push({s: at(s), w: WIDE, y: up, o: WIN({bars: [up[1] - up[0] - 0.42]})});
  return out;
}

/**
 * Per-model variant (lane blocks-gulden-nigelle-20261207, ordekaart 14008 / 14079). Absent: the three 2026-12-07 models,
 * byte-identical.
 *  - `lowTwoTone`: a house piece lower than 5 m keeps the dark ground storey to DARK_TOP under the upper brick, as the
 *    Fresiastraat / Nigellestraat end houses show (gulden-nigelle-fresia w03-167), instead of dark brick to the eaves.
 *  - `mirror`: per front (run index), one character per house along the run: '0' the wide window at the run's start side, '1'
 *    mirrored, '.' the default parity (odd houses mirrored). Read off the photos; the mirroring does not strictly alternate:
 *    gulden-nigelle-aurikel w01-199 reads n D W D | D W d n | D W d n | D n d W (houses 0-3 of run 2). Fronts read and found on
 *    the default parity: aurikel runs 1 (w03-77), 3 (w02-347); fresia runs 3 (w03-167), 4 (w05-77).
 *  - `upPair`: run indices whose upstairs windows are narrow pairs (houseModule `upPair`).
 *  - `dormerFit`: dormers fitted to the roof they stand on: lower under a higher-eaved house, shortened under a hipped end.
 *  - `dormerFill` (lane gap-vogelbuurt-20261207; with `dormerFit`): the near-continuous dormer strips of aurikel w02-347 and
 *   fresia w03-167. A house under 5.6 m eaves takes the low dormer (the 5.5 m Aurikel N middle houses, whose ridge stands
 *   3.5 m back); and a dormer whose back misses the roof by up to 0.25 m is lowered by that much (the 7.1 m eaves houses).
 *   (The small flat 3DBAG decks in the slopes were tried as dormers and dropped: none is a dormer's width with a front.)
 */
export type AurikelOpts = {lowTwoTone?: boolean; mirror?: Readonly<Record<number, string>>; upPair?: readonly number[]; dormerFit?: boolean; dormerFill?: boolean};

function front(i: number, e: Run, rings: number[][][], o: AurikelOpts = {}): {F: Front; spans: [number, number, number][]; top: number} {
  const u: P2 = [(e.b[0] - e.a[0]) / e.len, (e.b[1] - e.a[1]) / e.len];
  const pieces = (e.pieces ?? []).map(([p, q, h]) => {
    const [s0, s1] = [p, q].map(v => (v[0] - e.a[0]) * u[0] + (v[1] - e.a[1]) * u[1]).sort((x, y) => x - y);
    return {p: s0, q: s1, h};
  }).filter(pc => pc.q - pc.p >= 0.5).sort((x, y) => x.p - y.p);
  const hAt = (s: number) => (pieces.find(pc => s >= pc.p - 0.01 && s <= pc.q + 0.01) ?? pieces[0])?.h ?? 0;
  const spans = pandSpans(e, rings).filter(([p, q]) => q - p >= 3.5);
  const wins: Win[] = [];
  spans.forEach(([p, q], k) => {
    const top = hAt((p + q) / 2);
    if (top < 2.8) return;
    const m = o.mirror?.[i]?.[k];
    for (const w of houseModule(p, q, top, m === '1' || (m !== '0' && k % 2 === 1), o.upPair?.includes(i))) {
      // (pieces under 3 m are the corner returns and gable stubs, some with a sloped top the kit leaves unholed)
      const f = fitOn(pieces.map(pc => (pc.q - pc.p < 3 ? {...pc, q: pc.p} : pc)), w.s, w.w, 0.3);
      if (!f || w.y[1] > pieces[f.k].h - 0.3) continue;
      if (wins.some(o => Math.abs(o.s - f.s) < (o.w + w.w) / 2 + 0.08 && o.y[0] < w.y[1] && o.y[1] > w.y[0])) continue;
      wins.push({...w, s: f.s});
    }
  });
  const top = Math.min(...pieces.map(pc => pc.h));
  return {
    spans: spans.map(([p, q]): [number, number, number] => [p, q, hAt((p + q) / 2)]), top,
    F: {
      tag: `g${i + 1}`, a: e.a, b: e.b, n: e.n, ownEdge: true,
      // per wall piece: a one-storey corner house is dark brick to the eaves (zuid w05-199)
      segs: pieces.map((pc, k) => ({s: [k ? pc.p : 0, k === pieces.length - 1 ? e.len : pieces[k + 1].p] as [number, number],
        bands: pc.h < 5 && !(o.lowTwoTone && pc.h > DARK_TOP + 1.2) ? [[99, C.dark]] as [number, Col][] : [[DARK_TOP, C.dark], [99, C.brick]] as [number, Col][], wins})),
      // the white eaves board with its gutter, along each piece's own top
      extra: (b: BuildingTools, F: FR) => { for (const pc of pieces) longBand(b, F, pc.p + 0.02, pc.q - 0.02, pc.h - 0.18, pc.h + 0.06, 0.32, C.white); },
    },
  };
}

/** A long boarded dormer per house on the street slope (zuid w01-77): its front 0.9 m behind the wall, 1.5 m of lights. */
function dormers(b: BuildingTools, src: Shell, F: Front, spans: [number, number, number][], o: AurikelOpts = {}) {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  const FR: FR = {f: {origin: F.a, tangent: u, n: F.n}, len: L};
  const roofAt = (s: number, o: number) => roofHeightAt(src.surfaces as never, F.a[0] + u[0] * s + F.n[0] * o, F.a[1] + u[1] * s + F.n[1] * o);
  for (const [p, q, top] of spans) {
    if (q - p < 4) continue;
    // (a strip of tiles shows under the dormers: their fronts stand 1.6 m behind the wall, zuid w01-77)
    const e = q - p < 6.2 ? 0.4 : 0.55, low = top < (o.dormerFill ? 5.6 : 5), out = low ? -0.9 : -1.6, depth = low ? 1.8 : 2.4, mid = (p + q) / 2;
    let t0 = p + e, t1 = q - e, tall = low ? 1.15 : 1.9;
    const yF = roofAt(mid, out), yB = roofAt(mid, out - depth);
    // `dormerFit`: a house whose eaves stand higher than its neighbours' under the same ridge gets a lower dormer, down to 1.3 m
    if (o.dormerFit && yF !== null && yB !== null && yB < yF + tall + 0.2) tall = Math.max(low ? 1.15 : 1.3, yB - yF - 0.2);
    // only on a slope that rises from these eaves and buries the dormer's back
    if (yF === null || yB === null || yF < top - 0.2 || yF > top + 2.6 || yB < yF + tall + 0.2) continue;
    const y0 = yF - 0.12;
    let y1 = yF + tall;
    // the slope must run under the whole front and bury the back at both cheeks (a hipped end or a step between houses
    // would leave the dormer standing proud of the roof or a light cut into it); the small 3DBAG flats at 8.6 m near the
    // party lines (chimney pads) stand inside the dormer
    // (fitted: the slope at the front stays under the lights' sills, so no light is cut by a rising hip)
    const fMax = o.dormerFit ? y0 + (low ? 0.35 : 0.45) - 0.05 : y1 - 0.3;
    const okAt = (s: number) => { const f = roofAt(s, out), k = roofAt(s, out - depth); return f !== null && k !== null && f > yF - 0.12 && f < fMax && k > y1 + 0.2; };
    // `dormerFit`: an end house under a hipped end keeps its dormer, shortened 0.5 m at a time from the failing side (down to 2.6 m)
    // until the hip buries it (gulden-nigelle-aurikel w02-347: the dormers run up to the corner houses)
    // (fitted, the slope is probed every 0.25 m, not at four points: a hip between two probes put a light through the roof)
    const probes = (a: number, c: number, m: number) => o.dormerFit
      ? Array.from({length: Math.floor((c - a - 0.2) / 0.25) + 1}, (_, j) => a + 0.1 + j * 0.25).concat(c - 0.1)
      : [a + 0.1, (a + m) / 2, (m + c) / 2, c - 0.1];
    if (o.dormerFill) {
      // a back that misses the roof by a little: the dormer lowered by the deficit (down to 1.3 m)
      const ks = probes(t0, t1, 0).map(v => roofAt(v, out - depth)).filter((k): k is number => k !== null);
      const deficit = Math.max(0, ...ks.map(k => y1 + 0.2 - k));
      if (deficit > 0 && deficit <= 0.25 && tall - deficit - 0.02 >= 1.3) { tall -= deficit + 0.02; y1 = yF + tall; }
    }
    if (o.dormerFit) {
      for (let bad = probes(t0, t1, 0).map(v => !okAt(v)); bad.some(Boolean) && t1 - t0 > 3.1; bad = probes(t0, t1, 0).map(v => !okAt(v))) {
        const h = bad.length / 2;
        if (bad.slice(0, Math.ceil(h)).some(Boolean)) t0 += 0.5;
        if (bad.slice(Math.floor(h)).some(Boolean)) t1 -= 0.5;
      }
    }
    if (!probes(t0, t1, mid).every(okAt)) continue;
    const n = (t1 - t0) > 9.5 ? 3 : (t1 - t0) > 5 ? 2 : 1, w = Math.min(3.2, (t1 - t0) / n - 0.35);
    const lights = Array.from({length: n}, (_, k) => ({s: t0 + (t1 - t0) * (k + 0.5) / n, w, y: [y0 + (low ? 0.35 : 0.45), y1 - 0.3] as [number, number],
      o: {depth: 0.1, edge: 0.07, frame: C.dormerFrame, cols: 3, bar: 0.06} as OpenOpts}));
    stripDormer(b, FR, {t0, t1, y0, y1, out, depth, wall: C.board, cap: C.flat, lights});
  }
}

/** A square brick chimney on the ridge of each house (zuid w01-77). */
function chimneys(b: BuildingTools, src: Shell) {
  src.nativeRings.forEach((_, k) => {
    const pts = src.surfaces.filter((s, i) => src.surfacePand[i] === k && s.type === 'RoofSurface').flatMap(s => s.rings[0]);
    if (!pts.length) return;
    const top = Math.max(...pts.map(p => p[1])), lo = Math.min(...pts.map(p => p[1]));
    if (top - lo < 2) return;
    const ridge = pts.filter(p => p[1] > top - 0.05);
    const x = ridge.reduce((a, p) => a + p[0], 0) / ridge.length, z = ridge.reduce((a, p) => a + p[2], 0) / ridge.length;
    const F: Frame = {origin: [x, z], tangent: [1, 0], n: [0, 1]};
    put(b, F, new T.BoxGeometry(0.55, 1.25, 0.8).translate(0, 0.625, 0), 0, top - 0.4, 0, C.brick);
    put(b, F, new T.BoxGeometry(0.65, 0.1, 0.9).translate(0, 0.05, 0), 0, top + 0.85, 0, C.flat);
  });
}

function build(b: BuildingTools, raw: Src, o: AurikelOpts = {}) {
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const split = feet.map(f => splitSteppedWalls([f])), pandOf = split.flatMap((l, i) => l.map(() => raw.surfacePand[i]));
  const src: Shell = {...raw, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};
  const runs = partRuns({...raw, surfaces: split.flat()} as Src, {inner: [], gates: [], shops: 0}).runs.filter(e => e.len >= 2.5);
  const made = runs.map((e, i) => front(i, e, raw.nativeRings, o));
  if (process.env.AURIKEL_DEBUG) runs.forEach((e, i) => console.log('run', i, e.len.toFixed(1), made[i].top.toFixed(2), made[i].spans.length, 'bearing', Math.round((Math.atan2(e.n[0], -e.n[1]) * 180 / Math.PI + 360) % 360), 'from', e.a.map(v => v.toFixed(1)).join(','), 'to', e.b.map(v => v.toFixed(1)).join(','), made[i].spans.map(([p, q, h]) => `${p.toFixed(1)}-${q.toFixed(1)}@${h.toFixed(1)}`).join(' ')));
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    // the garden sides: two-light windows in the inferred grid; short pieces and the dormer cheeks plain
    plain: w => w.yt - w.yb < 2.6 || w.len < 2.6,
    storey: 3.0, firstSill: 3.5, gridWin: 1.4,
  });
  resetFaces();
  made.forEach(m => dormers(b, src, m.F, m.spans, o));
  flushFaces(b);
  chimneys(b, src);
}

export const GULDEN_AURIKEL: Record<string, Src> = {
  'gulden-aurikel-noord': noord as unknown as Src,
  'gulden-aurikel-zuid': zuid as unknown as Src,
  'gulden-nigellestraat': nigelle as unknown as Src,
  'gulden-nigelle-aurikel': nigAurikel as unknown as Src,
  'gulden-nigelle-fresia': nigFresia as unknown as Src,
};
/** The two 1925 rings north of the Nigellestraat (lane blocks-gulden-nigelle-20261207); the first three ids take no options. */
export const GULDEN_AURIKEL_OPTS: Readonly<Record<string, AurikelOpts>> = {
  'gulden-nigelle-aurikel': {lowTwoTone: true, dormerFit: true, dormerFill: true, mirror: {2: '1001'}, upPair: [3]},
  'gulden-nigelle-fresia': {lowTwoTone: true, dormerFit: true, dormerFill: true, upPair: [0]},
};
export const buildGuldenAurikel = (id: string, b: BuildingTools) => build(b, GULDEN_AURIKEL[id], GULDEN_AURIKEL_OPTS[id]);
