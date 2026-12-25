import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes, rod} from './figure-kit';
import {put, slab, type Frame} from './nearbar-kit';
import {GLYPHS} from '../../src/canalRecall/buildingRecipe/signage';

/**
 * Mövenpick Hotel Amsterdam City Centre, Piet Heinkade 11 (Claus en Kaan, 2006): a striped slab of 45 m floating on a pale glass
 * box over the red-tiled base it shares with the Muziekgebouw. BAG 0363100012118833 (east half); plan from OSM parts
 * w755464126, w755464128 and w755464130, heights from 3DBAG. Fronts read off panoramas recording_2025-06-17_09-10-34_01444,
 * _01452, _01455, _01461 and _01472. The city layer drew it with a stone shop base and left a slit of light beside the
 * terminal (feedback 1343dd2e).
 *
 * Same axes as cruise-terminal.ts: `a` along Piet Heinkade (east, bearing 106), `d` towards it, from the IJ-toren's anchor.
 * This model's own anchor lies at a = -120, d = 0.
 */
const TURN = 16.2 * Math.PI / 180, C = Math.cos(TURN), S = Math.sin(TURN), A0 = -120;
const SOUTH: Frame = {origin: [-A0 * C, -A0 * S], tangent: [C, S], n: [-S, C]};
const NORTH: Frame = {origin: [-A0 * C, -A0 * S], tangent: [-C, -S], n: [S, -C]};
const at = (a: number, y: number, d: number) => new T.Vector3((a - A0) * C - d * S, y, (a - A0) * S + d * C);
/** Light grey metal: canopy, panels, poles and rails. */
const METAL = 'concrete';

const FRONT = 27.4, BACK = -24, TOP = 11.3;
/**
 * What is cut into the quay wall, read off panoramas TMX7316010203-002532_pano_0000_002525 to 002527 (2022) laid flat on the wall: two green
 * ribbons, three deep bays with steel gates under a row of fans, and the big sliding gate. `x` counts metres from the terminal's end.
 */
const QUAY = ([[3.2, 36, 7, 7.95, 'ribbon'], [38.4, 55, 8.2, 9.3, 'ribbon'], [14.5, 19, 0.05, 4.4, 'bay'], [20.6, 27.2, 0.05, 4.4, 'bay'], [28.6, 35, 0.05, 4.4, 'bay'], [39, 49, 0.05, 5, 'gate']] as const)
  .map(([x0, x1, y0, y1, kind]) => ({a0: -100.1 - x1, a1: -100.1 - x0, y0, y1, kind}));
/** The street windows: from `a0` to `a1`, sill, head and number of panes (restaurant, slit under the name, strip along the pavement). */
const STREET_WINDOWS = [[-121.7, -106.9, 6.2, 9.7, 10], [-155.6, -130.6, 7.2, 8.2, 12], [-145.5, -105, 0.35, 2.8, 22]] as const;
/** Where the Muziekgebouw's model begins (muziekgebouw-bimhuis-builder.ts draws the rest of the shared base). */
const WEST = -155.95, WEST_TOP = 10.6;
const TOWER = {a0: -130, a1: -112.8, d0: -29.3, d1: 32, foot: 19.8, top: 64.8, storey: 3};
const GLASS = {a0: -134, a1: -108.8, d0: -21.5, d1: 25, top: 18.4};

/** Raised capitals with the umlaut on the first O that `text` marks as Ö. */
function lettering(b: BuildingTools, f: Frame, text: string, t: number, y: number, out: number, heightM: number, widthM: number, stretch: number, colour: string) {
  const plain = text.replace('Ö', 'O'), units = [...plain].filter(c => c in GLYPHS), GAP = 1.6;
  const total = units.reduce((s, c) => s + GLYPHS[c].w + GAP, -GAP), unit = Math.min(heightM / 6, widthM / total);
  for (const g of letterBoxes(plain, heightM, widthM, 0.12)) put(b, f, g.scale(1, stretch, 1), t, y, out, colour);
  const k = [...text].indexOf('Ö');
  if (k < 0) return;
  const mid = units.slice(0, k).reduce((s, c) => s + GLYPHS[c].w + GAP, 0) + GLYPHS.O.w / 2 - total / 2;
  for (const s of [-1, 1]) slab(b, f, t + (mid + s * 1.1) * unit, y + (3 * unit + 0.5 * unit) * stretch, 0.9 * unit, 0.9 * unit * stretch, 0.12, colour, out);
}

export function buildMovenpickHotel(b: BuildingTools) {
  const box = (a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, colour: string) =>
    put(b, SOUTH, new T.BoxGeometry(a1 - a0, y1 - y0, d1 - d0).translate(0, (y1 - y0) / 2, (d1 - d0) / 2), (a0 + a1) / 2, y0, d0, colour);
  const beam = (p: T.Vector3, q: T.Vector3, r: number, colour: string, seg = 4) => b.add(rod(p, q, r, seg), colour as never);

  // ---- the base: red tiles, a metre lower towards the concert hall ----
  {
    const outline = new T.Shape([[WEST, 0], [-101.95, 0], [-101.95, TOP], [-151, TOP], [WEST, WEST_TOP]].map(([a, y]) => new T.Vector2(a, y)));
    put(b, SOUTH, new T.ExtrudeGeometry(outline, {depth: 26.2 - BACK - 0.25, bevelEnabled: false}), 0, 0, BACK + 0.25, 'brick');
    // the quay wall, 25 cm thick, with its ribbons, bays and gate cut out
    const quay = outline.clone(); quay.holes = QUAY.map(q => new T.Path([[q.a0, q.y0], [q.a0, q.y1], [q.a1, q.y1], [q.a1, q.y0]].map(([a, y]) => new T.Vector2(a, y))));
    put(b, SOUTH, new T.ExtrudeGeometry(quay, {depth: 0.25, bevelEnabled: false}), 0, 0, BACK, 'brick');
    const front = new T.Shape([[WEST, 0], [-104.5, 0], [-104.5, TOP], [-151, TOP], [WEST, WEST_TOP]].map(([a, y]) => new T.Vector2(a, y)));
    put(b, SOUTH, new T.ExtrudeGeometry(front, {depth: FRONT - 26.25, bevelEnabled: false}), 0, 0, 26, 'brick');
    // the street wall, 25 cm thick, with its three windows cut out
    const street = front.clone(); street.holes = STREET_WINDOWS.map(([a0, a1, y0, y1]) => new T.Path([[a0, y0], [a0, y1], [a1, y1], [a1, y0]].map(([a, y]) => new T.Vector2(a, y))));
    put(b, SOUTH, new T.ExtrudeGeometry(street, {depth: 0.25, bevelEnabled: false}), 0, 0, FRONT - 0.25, 'brick');
    box(-150.8, -104.7, TOP, TOP + 0.12, BACK + 0.2, FRONT - 0.4, METAL);
  }
  /** Glass let into the tiles, with upright bars. */
  const strip = (f: Frame, a0: number, a1: number, y0: number, y1: number, d: number, bars: number, colour = 'glass') => {
    const s = f === SOUTH ? 1 : -1, m = s * (a0 + a1) / 2;
    slab(b, f, m, y0, a1 - a0, y1 - y0, 0.06, colour, d);
    for (let i = 0; i <= bars; i++) slab(b, f, m - (a1 - a0 - 0.18) / 2 + (a1 - a0 - 0.18) * i / bars, y0, 0.1, y1 - y0, 0.16, 'dark', d);
  };
  // Hotel side: the big restaurant window, the slit under the name, the glass strip along the pavement, the white canopy.
  for (const [a0, a1, y0, y1, bars] of STREET_WINDOWS) strip(SOUTH, a0, a1, y0, y1, FRONT - 0.2, bars);
  slab(b, SOUTH, -125.25, 0, 40.5, 0.35, 0.1, 'dark', FRONT);
  slab(b, SOUTH, -137, 5.1, 10.6, 1.15, 2.2, METAL, FRONT);
  slab(b, SOUTH, -137.4, 0.1, 5, 2.9, 0.3, 'slate', FRONT); strip(SOUTH, -139.6, -135.2, 0.15, 2.75, FRONT + 0.3, 4);
  lettering(b, SOUTH, 'MÖVENPICK HOTEL', -134.4, 9.35, FRONT, 1.1, 13.4, 1.05, 'pink');
  // Louvres towards the concert hall; dark brick foot, steel doors and the cut openings along the quay.
  for (const a of [-151.4, -148.2]) for (let k = 0; k < 4; k++) slab(b, SOUTH, a, 4 + k * 0.28, 2.2, 0.14, 0.06, 'slate', FRONT);
  {
    const wall = -BACK, back = wall - 0.2, low = QUAY.filter(q => q.kind !== 'ribbon').sort((p, q) => p.a0 - q.a0);
    // the dark brick foot between the openings, with the pale steel doors at the terminal's end
    [-155.6, ...low.map(q => q.a1)].forEach((a0, i) => { const a1 = low[i]?.a0 ?? -102.6; slab(b, NORTH, -(a0 + a1) / 2, 0, a1 - a0, 2.55, 0.06, 'slate', wall); });
    for (const x of [3.4, 9.6, 12.8]) slab(b, NORTH, 100.1 + x, 0.05, 1.9, 2.4, 0.1, METAL, wall);
    for (const q of QUAY) {
      const m = -(q.a0 + q.a1) / 2, w = q.a1 - q.a0, h = q.y1 - q.y0;
      slab(b, NORTH, m, q.y0, w, h, 0.06, q.kind === 'ribbon' ? 'glass' : 'slate', back);
      const posts = Math.round(w / (q.kind === 'ribbon' ? 1.35 : q.kind === 'bay' ? 1.65 : 1.45)), post = q.kind === 'ribbon' ? 'dark' : METAL;
      for (let i = 0; i <= posts; i++) slab(b, NORTH, m - w / 2 + 0.05 + (w - 0.1) * i / posts, q.y0, 0.08, h, 0.13, post, back);
      if (q.kind === 'ribbon') continue;
      for (const y of q.kind === 'bay' ? [1.45, 2.85] : [1.3, 2.6, 3.8]) slab(b, NORTH, m, y, w, 0.08, 0.12, post, back);
      // the fans behind the mesh at the top of each bay
      if (q.kind === 'bay') for (let i = 0; i < posts; i++) put(b, NORTH, new T.CylinderGeometry(0.5, 0.5, 0.08, 14).rotateX(Math.PI / 2), m - w / 2 + w * (i + 0.5) / posts, 3.6, back + 0.08, METAL);
    }
    // the rail the big gate slides on
    slab(b, NORTH, 100.1 + 45, 5.25, 13.4, 0.18, 0.2, METAL, wall);
  }
  // The terrace's glass balustrade.
  for (const [a0, a1, y] of [[-151, -104.6, TOP]]) for (const [f, d] of [[SOUTH, FRONT - 0.3], [NORTH, -BACK - 0.3]] as const) {
    const m = (f === SOUTH ? 1 : -1) * (a0 + a1) / 2;
    slab(b, f, m, y, a1 - a0, 1.05, 0.06, 'frame', d); slab(b, f, m, y + 1.02, a1 - a0, 0.08, 0.14, METAL, d - 0.04);
  }

  // ---- the pale glass box ----
  {
    const {a0, a1, d0, d1, top} = GLASS;
    box(a0, a1, TOP, top, d0, d1, 'blue'); box(a0 + 0.3, a1 - 0.3, top, top + 0.14, d0 + 0.3, d1 - 0.3, 'slate');
    for (let i = 0; i <= 13; i++) { const a = a0 + (a1 - a0) * i / 13; for (const [e, f] of [[d1, d1 + 0.1], [d0 - 0.1, d0]]) box(a - 0.05, a + 0.05, TOP, top, e, f, 'frame'); }
    for (let i = 0; i <= 24; i++) { const d = d0 + (d1 - d0) * i / 24; for (const [e, f] of [[a1, a1 + 0.1], [a0 - 0.1, a0]]) box(e, f, TOP, top, d - 0.05, d + 0.05, 'frame'); }
    for (let k = 1; k <= 6; k++) { const y = TOP + (top - TOP) * k / 6; box(a0 - 0.06, a1 + 0.06, y - 0.08, y, d0 - 0.06, d1 + 0.06, 'frame'); }
  }

  // ---- the tower ----
  {
    const {a0, a1, d0, d1, foot, top, storey} = TOWER;
    // The dark underside, stepping out from the glass box to the tower's edge.
    const inset = 1.7, low = [at(a0 + inset, foot - 1.45, d0 + inset), at(a1 - inset, foot - 1.45, d0 + inset), at(a1 - inset, foot - 1.45, d1 - inset), at(a0 + inset, foot - 1.45, d1 - inset)];
    const high = [at(a0, foot, d0), at(a1, foot, d0), at(a1, foot, d1), at(a0, foot, d1)], tris: T.Vector3[] = [low[0], low[1], low[2], low[0], low[2], low[3], high[0], high[2], high[1], high[0], high[3], high[2]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push(low[i], high[j], low[j], low[i], high[i], high[j]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(tris.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(tris.flatMap(() => [0, 0]), 2));
    g.setIndex(tris.map((_, i) => i)); g.computeVertexNormals(); b.add(g, 'dark' as never);
    box(a0, a1, foot, top, d0, d1, 'slate');
    // Each storey: a pale stone band, a dark one, and a ribbon of windows with a post every two rooms.
    const ring = (y: number, h: number, out: number, colour: string) => box(a0 - out, a1 + out, y, y + h, d0 - out, d1 + out, colour);
    const nA = 5, nD = 16;
    for (let y = foot, k = 0; y < top - 1; y += storey, k++) {
      ring(y + 0.25, k ? 0.8 : 1.15, 0.075, 'stone');
      if (!k) continue;
      ring(y + 1.4, 1.25, 0.045, 'glass');
      for (let i = 0; i <= nA; i++) { const a = a0 + 0.1 + (a1 - a0 - 0.2) * i / nA; for (const [e, f] of [[d1, d1 + 0.11], [d0 - 0.11, d0]]) box(a - 0.1, a + 0.1, y + 1.4, y + 2.65, e, f, 'dark'); }
      for (let i = 0; i <= nD; i++) { const d = d0 + 0.1 + (d1 - d0 - 0.2) * i / nD; for (const [e, f] of [[a1, a1 + 0.11], [a0 - 0.11, a0]]) box(e, f, y + 1.4, y + 2.65, d - 0.1, d + 0.1, 'dark'); }
    }
    ring(top - 0.1, 0.35, 0.075, 'stone');
    // The set-back top storey and its rail.
    box(-126, -115.2, top + 0.25, top + 4.6, -24.6, 29, 'blue'); box(-126.3, -114.9, top + 4.6, top + 4.95, -24.9, 29.3, METAL);
    for (let i = 0; i <= 18; i++) { const d = -24.6 + 53.6 * i / 18; for (const [e, f] of [[-115.2, -115.1], [-126.1, -126]]) box(e, f, top + 0.25, top + 4.6, d - 0.05, d + 0.05, 'frame'); }
    lettering(b, NORTH, 'MÖVENPICK HOTEL', 121.4, 62.2, -d0 + 0.12, 1.3, 14.5, 1.1, 'gold');
  }

  // Three flags before the entrance.
  for (const [i, stripes] of [['red', 'red'], ['pink', 'gold', 'green'], ['red', METAL, 'bronze']].entries()) {
    const a = -141.6 + i * 5.2, d = 34, h = 1.5 / stripes.length;
    beam(at(a, 0, d), at(a, 7.2, d), 0.07, METAL, 6);
    stripes.forEach((colour, k) => { const g = new T.BoxGeometry(2.3, h, 0.05); put(b, SOUTH, g.rotateZ(-0.12), a + 1.2, 6.2 - (k + 0.5) * h + 0.7, d, colour); });
  }
}
