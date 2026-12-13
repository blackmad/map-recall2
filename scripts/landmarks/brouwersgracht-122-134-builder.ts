import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, type Front, type P2, type Win} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {neckGable} from './neck-gable';
import {stoop} from './canal-front-kit';
import source from './brouwersgracht-122-134-footprints.json';

/**
 * Brouwersgracht 122-134 (monument ensembles, lane mon-brouwersgracht-122-20261209): the canal row on the north bank between
 * the 0.95 m pand at 124/126 and Brouwersgracht 136, seven BAG panden. Footprint order 0 = 122 (rijksmonument 783: "gevel
 * onder rijk gebeeldhouwde stenen, in het midden verhoogde lijst met siervaas", c. 1725), 1 = 124 (784: "halsgevel met
 * gedeelde vleugelstukken en palmet in de afdekking", c. 1725), 2 = 126 (785: "halsgevel met siertrossen en een schelp in het
 * fronton", late XVII), 3 = 128 (not a monument; closes the row), 4/5/6 = 130/132/134 (gemeentelijk monument 200618: C. Blok's
 * 1876 pastorie of the huiskerk H.H. Johannes en Willibrordus, five window axes with a rusticated middle risaliet, garlands
 * over the entrance, T-windows, early-1950s garage doors and the built-out roof storey). House order checked against the BAG
 * verblijfsobjecten (134 at the viewer's left, 122 at the right); the 0.95 m pand between 126 and 124 is not ours.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0), each front from the capture square on to it: the
 * leaf-off quay run TMX7316010203-003013 pano_0009 (2023-03-27): 000107 for 130-134, 000106 for 128, 000105 for 126, 000103
 * and 000102 for 124 and 122; heights above each pand's ground are the crop's (base 0.8 m NAP) less 0.3 m, which puts the
 * garage doors of 130-134 and the pui of 126 on the pavement. Gable tops and the columns of 124 and 122 from the leaf-off
 * canal-boat view TMX7316010203-002951_pano_0012_000014 (2023-01-30, 40 m out, so the forward lean of the fronts does not
 * inflate them). Photo party lines agree with BAG within 0.45 m; features are placed by their share of each house's width.
 * s runs along the canal from 134's west party line (the viewer's left).
 *  - 130-134 (0..11.3): red-brown brick, cream rusticated pilaster strips framing the middle axis, garage doors under a white
 *    fascia either side of the entrance, a garland band over it, white-framed T-windows with hoods on the first floor, sash
 *    windows over a sill band with keystones on the second, a white entablature and the roof storey's window band;
 *  - 128 (11.3..17.6): brown brick, three bays of tall segment-headed sashes in dark frames over a souterrain, the door with
 *    its transom in a white door case on the left over a stoop, a deep white cornice;
 *  - 126 (17.6..22.7): grey-brown brick over a white pui (arched door, wide arched carriage opening), a three-light window
 *    band, white-framed windows three wide with the middle ones french doors, the gable storey with its two oculi, and the
 *    neck gable whose garlands run up the neck to a segmental crown;
 *  - 124 (23.6..28.9): dark brown brick, door with transom in a white door case on the left over a stoop, three bays of dark
 *    framed sashes on four storeys, the neck gable with split claw pieces, a segmental crown with its palmette, the hoist
 *    window in the neck;
 *  - 122 (29.0..34.4): dark brown brick, the door in a white case on the left over a stoop, bel-etage sashes over the grey
 *    souterrain front with its two doors, sashes in dark frames, shutters on the second floor's middle window, the carved
 *    white frieze between end consoles and the raised middle cornice with its vase.
 * Also the 0.95 m gang front between 126 and 124 (no BAG pand, so nothing else draws it; the game showed a slot of lawn).
 * Roofs: one per house (`houseShells`). Stoops: landings with their flights east and iron rails (2024-2025 panoramas). Not drawn: lamps, house numbers, the shop lettering on the fascia,
 * the carving itself (garlands, shell, frieze and vase are plain white solids at their measured size).
 */
const C = {
  r130: 'red',
  b128: 'brick',
  b126: 'greyBrick',
  b124: 'bronze',
  b122: 'ochre',
  stone: 'stone',
  cream: 'sandstone',
  hard: 'concrete',
  frame: 'frame',
  dark: 'dark',
  slate: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const WHITE = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.frame, cols, rows});
const DARKW = (cols = 2, rows = 3): OpenOpts => ({depth: 0.17, edge: 0.07, bar: 0.045, frame: C.dark, cols, rows});
const DOOR = (transom?: number, frame: Col = C.frame): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame, cols: 1, bars: transom === undefined ? [] : [transom], back: C.dark});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts, head?: Win['head']): Win[] =>
  ys.flatMap(y => cols.map(s => ({s, w, y, o, ...(head ? {head: {...head, spring: y[1] - (head.spring as number)}} : {})})));
/** a shallow segmental head `rise` m over the opening's springing (rise well under half the width: no arc flip) */
const SEG = (rise: number): Win['head'] => ({spring: rise, segmental: true});

/** drop the stoop jogs standing more than `tol` before the front line */
function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildBrouwersgracht122134(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [-32.62, -10.4];
  const U = norm2(25.13, 23.44);
  const N: P2 = [-U[1], U[0]];
  const L = 34.36;
  const street = {a: A, n: N};
  const rings = raw0.nativeRings.map(r => cutStoops(r, A, N));
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    0: {depth: 10, eaves: 13.2, ridge: 14.8, rear: 11.3},
    1: {depth: 10, eaves: 13.8, ridge: 15.7, rear: 8.5},
    2: {depth: 10, eaves: 12.9, ridge: 15.3, rear: 7.5},
    3: {depth: 12, eaves: 13.9, ridge: 14.4, run: 1.2, rear: 12.6},
    4: {depth: 13, eaves: 14.3, ridge: 14.7, run: 2.5, rear: 7.4},
    5: {depth: 13, eaves: 14.3, ridge: 14.7, run: 2.5, rear: 11.3},
    6: {depth: 13, eaves: 14.3, ridge: 14.7, run: 2.5, rear: 7.2},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  // 130-134: five axes, the middle one in the risaliet (s 3.9..7.0)
  const ax = [1.12, 2.8, 5.6, 8.25, 9.95];
  // 128: three bays, door in the left one
  const c128 = [12.47, 14.39, 16.28];
  // 126: narrow side windows, the wide middle one on the neck's axis
  const g126 = 20.2;
  // 124 and 122: three bays each, symmetric on the house
  const c124 = [24.62, 26.26, 27.9];
  const c122 = [29.97, 31.64, 33.33];

  const fCanal: Front = {
    tag: 'w01-223',
    a: A,
    b: [A[0] + U[0] * L, A[1] + U[1] * L],
    n: N,
    ownEdge: true,
    segs: [
      { // 130-134 (one front over three panden)
        s: [0, 11.3],
        bands: [[11.9, C.r130], [99, C.stone]],
        wins: [
          {s: 2.35, w: 2.9, y: [0.05, 2.7], o: {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.dark, cols: 4, rows: 2, back: C.dark}},
          {s: 8.8, w: 3.2, y: [0.05, 2.7], o: {depth: 0.2, edge: 0.08, bar: 0.06, frame: C.dark, cols: 4, rows: 2, back: C.dark}},
          {s: 5.55, w: 1.3, y: [0.05, 2.9], o: DOOR(2.3)},
          ...cells(ax, 1.06, [[4.2, 6.75]], {...WHITE(2, 1), bars: [1.85]}),
          ...cells(ax, 1.06, [[7.9, 10.1]], WHITE(2, 2)),
          // the roof storey's window band
          ...[[0.25, 1.2], [1.3, 2.5], [2.6, 3.85], [4.65, 6.35], [7.05, 7.9], [8.05, 9.35], [9.45, 10.85]]
            .map(([a, c]) => ({s: (a + c) / 2, w: c - a, y: [12.25, 13.5] as [number, number], o: WHITE(c - a > 1.4 ? 3 : 2, 1)})),
        ],
      },
      { // 128
        s: [11.3, 17.6],
        bands: [[99, C.b128]],
        wins: [
          {s: 12.47, w: 1.0, y: [1.2, 5.25], o: DOOR(2.75, C.dark)},
          ...cells([14.39, 16.28], 1.35, [[1.9, 5.45]], DARKW(2, 4), SEG(0.18)),
          ...cells(c128, 1.35, [[6.45, 9.05]], DARKW(2, 3), SEG(0.18)),
          ...cells(c128, 1.35, [[10.15, 12.2]], DARKW(2, 2), SEG(0.18)),
          {s: 14.39, w: 1.1, y: [0.15, 1.1], o: {...DARKW(2, 1), back: C.dark}},
          {s: 16.28, w: 1.15, y: [0.05, 1.35], o: DOOR(undefined, C.dark)},
        ],
      },
      { // 126
        s: [17.64, 22.66],
        bands: [[3.95, C.stone], [99, C.b126]],
        wins: [
          {s: 18.62, w: 0.78, y: [0.05, 2.95], o: DOOR(2.3), head: {spring: 2.6, segmental: true}},
          {s: 20.85, w: 2.5, y: [0.05, 2.9], o: {depth: 0.22, edge: 0.08, bar: 0.05, frame: C.frame, cols: 5, bars: [2.05], back: C.dark}, head: {spring: 2.5, segmental: true}},
          ...cells([18.9, 20.2, 21.5], 1.2, [[4.15, 5.4]], WHITE(2, 2)),
          ...cells([18.66, 21.84], 0.88, [[6.2, 8.0], [8.5, 10.3]], WHITE(2, 3)),
          ...cells([g126], 1.35, [[6.0, 8.0], [8.3, 10.3], [10.85, 12.7]], {...WHITE(2, 3), bars: [0.55]}),
        ],
      },
      { // 124
        s: [23.61, 28.9],
        // a grey hardstone plinth (1.4 m) holds the two arched souterrain lights (recording_2025-06-16_03-46-32_02102)
        bands: [[1.38, C.hard], [99, C.b124]],
        wins: [
          {s: 24.45, w: 0.95, y: [1.45, 5.05], o: DOOR(2.6, C.dark)},
          ...cells(c124.slice(1), 1.05, [[2.25, 5.05]], DARKW(2, 3)),
          ...cells(c124, 1.05, [[6.0, 8.2], [9.0, 10.9], [11.4, 12.85]], DARKW(2, 2)),
          {s: 26.26, w: 0.9, y: [0.2, 1.2], o: {...DARKW(2, 1), back: C.dark}},
          {s: 27.9, w: 0.9, y: [0.2, 1.2], o: {...DARKW(2, 1), back: C.dark}},
        ],
      },
      { // 122: the door bay
        s: [28.99, 30.75],
        bands: [[99, C.b122]],
        wins: [
          {s: 29.55, w: 0.85, y: [1.3, 5.55], o: DOOR(2.75, C.dark)},
          ...cells([c122[0]], 1.12, [[6.75, 9.25], [10.1, 11.65]], DARKW(2, 3)),
        ],
      },
      { // 122: the two bays over the grey souterrain front
        s: [30.75, 34.36],
        bands: [[2.4, C.hard], [99, C.b122]],
        wins: [
          ...cells(c122.slice(1), 1.15, [[2.95, 5.75]], DARKW(2, 3)),
          ...cells(c122.slice(1), 1.1, [[6.75, 9.25], [10.1, 11.65]], DARKW(2, 3)),
          ...cells(c122.slice(1), 1.05, [[0.05, 1.95]], DOOR(undefined, C.dark)),
        ],
      },
    ],
    extra: (tools, F) => {
      // ---- 130-134: pilaster strips, capitals, fascias, garlands, cornice bands, hoods and keystones
      for (const [a, c] of [[3.9, 4.56], [6.4, 7.0]]) {
        slab(tools, F.f, (a + c) / 2, 0, c - a, 10.85, 0.14, C.cream, 0);
        slab(tools, F.f, (a + c) / 2, 10.85, c - a + 0.12, 0.95, 0.26, C.cream, 0);
      }
      for (const [a, c] of [[0.05, 3.9], [7.0, 11.25]]) longBand(tools, F, a, c, 2.75, 3.6, 0.08, C.stone);
      longBand(tools, F, 4.56, 6.4, 3.0, 3.75, 0.1, C.cream);
      longBand(tools, F, 0, 11.3, 3.9, 4.15, 0.2, C.stone);
      for (const s of ax) {
        slab(tools, F.f, s, 6.85, 1.3, 0.4, 0.12, C.stone, 0);
        slab(tools, F.f, s, 7.6, 1.3, 0.2, 0.14, C.stone, 0);
        slab(tools, F.f, s, 10.2, 0.34, 0.5, 0.1, C.stone, 0);
      }
      longBand(tools, F, 0, 11.3, 11.0, 11.6, 0.1, C.stone);
      longBand(tools, F, 0, 11.3, 11.6, 11.9, 0.3, C.stone);
      longBand(tools, F, 0, 11.3, 13.95, 14.3, 0.12, C.dark);
      // ---- 128: door case over the stoop, souterrain zone, white frieze and the deep cornice, hoist beam
      // the stoop's flight descends east (+s) towards the souterrain window, iron rails (b_20241121_1354_Track01_Sphere_00482, Nov 2024)
      stoop(tools, F.f, {t0: 11.5, t1: 13.4, top: 1.15, depth: 1.3, flights: [{t: 13.4, dir: 1, n: 4}], stone: C.hard, rail: C.slate});
      for (const s of [11.62, 13.32]) slab(tools, F.f, s, 1.15, 0.24, 4.5, 0.1, C.stone, 0);
      slab(tools, F.f, 12.47, 5.4, 2.0, 0.5, 0.18, C.stone, 0);
      longBand(tools, F, 11.3, 17.6, 12.65, 13.4, 0.1, C.stone);
      longBand(tools, F, 11.3, 17.6, 13.4, 13.9, 0.55, C.stone);
      slab(tools, F.f, 14.39, 13.45, 0.16, 0.16, 0.9, C.dark, 0);
      // ---- 126: pui cornice, window-band frame, gable shoulders, garlands up the neck, the segmental crown with its shell
      longBand(tools, F, 17.64, 22.66, 3.6, 3.95, 0.22, C.stone);
      for (const s of [17.85, 22.45]) slab(tools, F.f, s, 12.9, 0.5, 0.15, 0.35, C.stone, -0.1);
      // the neck (its own solids: the kit's claws meet the neck face to face), garlands hung against its sides standing proud
      slab(tools, F.f, g126, 12.9, 2.5, 2.95, 0.4, C.b126, -0.4);
      slab(tools, F.f, g126, 15.85, 2.9, 0.2, 0.7, C.stone, -0.4);
      poly(tools, F.f, g126, 16.05, Array.from({length: 11}, (_, k) => { const x = 1.45 * (1 - 2 * k / 10); return [x, 0.7 * (1 - (x / 1.45) ** 2)] as [number, number]; }), 0.55, C.stone, -0.4);
      for (const side of [-1, 1]) poly(tools, F.f, g126 + side * 1.25, 12.95,
        ([[-0.08, 0], [0.42, 0], [0.32, 0.9], [0.22, 2.45], [-0.08, 2.45]] as [number, number][]).map(([x, y]) => [side * x, y] as [number, number]), 0.42, C.stone, -0.3);
      slab(tools, F.f, g126, 16.05, 0.7, 0.45, 0.32, C.stone, 0);
      for (const s of [g126 - 1.26, g126 + 1.26]) {
        ringSlab(tools, F.f, s, 11.9, 0.24, 0.34, 0.08, C.frame, 0, 14);
        disc(tools, F.f, s, 11.9, 0.24, 0.04, C.dark, 0);
      }
      // ---- the 0.95 m gang front between 126 and 124 (no BAG pand; nothing else draws it): brick to 10 m under a small white
      // gable, a white-framed door and the six-pane light over it; 5 cm behind the row line so it never shares a plane with it
      slab(tools, F.f, 23.135, 0, 1.05, 10.0, 3.0, C.b124, -3.05);
      poly(tools, F.f, 23.135, 10.0, [[-0.5, 0], [0.5, 0], [0, 0.6]], 0.3, C.stone, -0.35);
      slab(tools, F.f, 23.135, 0.05, 0.85, 3.35, 0.04, C.stone, -0.05);
      slab(tools, F.f, 23.135, 0.1, 0.65, 2.0, 0.07, C.dark, -0.05);
      slab(tools, F.f, 23.135, 2.3, 0.65, 0.95, 0.07, C.dark, -0.05);
      // ---- 124: door case and stoop, gable with split claws, crown and palmette, hoist window and beam
      // landing before the door, the flight descending east over the hardstone plinth, iron rails (recording_2025-06-16_03-46-32_02102)
      stoop(tools, F.f, {t0: 23.7, t1: 25.2, top: 1.4, depth: 1.3, flights: [{t: 25.2, dir: 1, n: 4}], stone: C.hard, rail: C.slate});
      for (const s of [23.9, 25.0]) slab(tools, F.f, s, 1.4, 0.22, 4.0, 0.1, C.stone, 0);
      slab(tools, F.f, 24.45, 5.3, 1.6, 0.4, 0.18, C.stone, 0);
      neckGable(tools, F.f, {x0: 23.75, x1: 28.76, axis: 26.26, neckHalf: 1.1, shoulderY: 13.8, clawTopY: 15.0,
        corniceY: 16.0, corniceH: 0.2, corniceHalf: 1.3, apexY: 17.15, crown: 'segment', thick: 0.4, footScroll: false},
      {wall: C.stone, trim: C.stone, neck: C.b124});
      slab(tools, F.f, 26.26, 16.25, 0.55, 0.55, 0.32, C.stone, 0);
      slab(tools, F.f, 26.26, 14.25, 0.9, 0.95, 0.05, C.stone, 0);
      slab(tools, F.f, 26.26, 14.35, 0.7, 0.75, 0.08, C.dark, 0);
      slab(tools, F.f, 26.26, 15.45, 0.16, 0.16, 0.8, C.dark, 0);
      // ---- 122: door case and stoop, souterrain plinth ledge, shutters, consoles, carved frieze, cornice, raised middle, vase
      // landing before the door, the flight descending east to the souterrain doors, iron rails (recording_2025-06-16_03-46-32_02101)
      stoop(tools, F.f, {t0: 29.02, t1: 30.1, top: 1.3, depth: 1.3, flights: [{t: 30.1, dir: 1, n: 4}], stone: C.hard, rail: C.slate});
      for (const s of [29.05, 30.05]) slab(tools, F.f, s, 1.3, 0.2, 4.6, 0.1, C.stone, 0);
      slab(tools, F.f, 29.55, 5.7, 1.4, 0.4, 0.18, C.stone, 0);
      longBand(tools, F, 30.75, 34.36, 2.4, 2.6, 0.12, C.hard);
      for (const s of [c122[1] - 0.83, c122[1] + 0.83]) slab(tools, F.f, s, 10.05, 0.5, 1.65, 0.06, C.dark, 0);
      for (const s of [29.17, 34.18]) slab(tools, F.f, s, 11.2, 0.36, 2.05, 0.36, C.stone, 0);
      longBand(tools, F, 29.35, 34.0, 12.0, 12.95, 0.14, C.stone);
      longBand(tools, F, 28.99, 34.36, 12.95, 13.3, 0.45, C.stone);
      const m = c122[1];
      poly(tools, F.f, m, 13.3, [[-1.45, 0], [1.45, 0], [1.05, 0.25], [0.75, 0.65], [0.5, 1.05], [0.5, 1.2], [-0.5, 1.2], [-0.5, 1.05], [-0.75, 0.65], [-1.05, 0.25]], 0.35, C.stone, -0.05);
      slab(tools, F.f, m, 14.5, 1.2, 0.12, 0.45, C.stone, -0.05);
      slab(tools, F.f, m, 14.62, 0.3, 0.15, 0.3, C.stone, 0);
      slab(tools, F.f, m, 14.77, 0.5, 0.55, 0.42, C.stone, -0.05);
      slab(tools, F.f, m, 15.32, 0.26, 0.28, 0.26, C.stone, 0.03);
    },
  };

  const exposed = (w: {n: P2; cx: number; cz: number}) => w.n[0] * N[0] + w.n[1] * N[1] > 0.95 && Math.abs((w.cx - A[0]) * N[0] + (w.cz - A[1]) * N[1]) < 0.5;
  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is cut on both pieces
  for (const F of [fCanal]) for (const seg of F.segs) seg.wins = seg.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
    wall: C.b128,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.b128,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: () => C.slate,
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
