/**
 * De Kleine Komedie, Amstel 56-58, with the houses that share its block: Hotel Oscar on its left, its own corner house on the
 * Halvemaansteeg, and down that alley a narrow house, a pair of stepped gables and the theatre's second front (six BAG pands, listed in
 * kleine-komedie-footprints.json).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto each wall: TMX7316010203-001658_pano_0000_001634 and _001636 (2020, the
 * Amstel), -001664_pano_0000_001907 to _001910 (2020) and -002865_pano_0002_000043 (2022, the alley). The alley is 3 m wide at the camera, so
 * its heights are scaled to the 3DBAG eaves. Roofs and party walls are the 3DBAG LoD2.2 shell (CC BY 4.0).
 *
 * Native frame: x east, z south, y up from the pavement. `t` runs from the viewer's left along each front.
 */
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {letters, setBackShell, slabWall, solid} from './shell-front-kit';
import {addShell, type Surface} from './worship-shell';
import source from './kleine-komedie-footprints.json' with {type: 'json'};

const BROWN: Col = 'brick', TAR: Col = 'copper', DRAB: Col = 'ochre', RED: Col = 'red', STONE: Col = 'stone', FRAME: Col = 'white', DOOR: Col = 'green', SIGN: Col = 'pink', TILE: Col = 'slate', PLINTH: Col = 'concrete';
const FOOT = -0.3;
/** Corners of the street fronts: the Amstel from east to west, then the alley from north to south. */
const AMSTEL: P2[] = [[10.785, -18.303], [4.972, -17.654], [-7.145, -16.399], [-13.476, -15.757]], ALLEY: P2[] = [[-13.476, -15.757], [-12.252, -5.303], [-11.944, -1.234], [-11.651, 2.587], [-11.316, 6.693], [-10.66, 12.218]];
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildKleineKomedie(b: BuildingTools) {
  const wall: Record<string, Col> = {theatre: BROWN, hotel: TAR, corner: BROWN, coffee: DRAB, north: RED, south: RED};
  for (const [name, p] of Object.entries(source.pands)) addShell(b, {surfaces: setBackShell(p.surfaces as Surface[], [AMSTEL, ALLEY]), nativeRing: p.ring}, {wall: wall[name], roof: TILE});
  const front = (line: P2[], i: number) => new Front(b, line[i], line[i + 1]);
  hotel(front(AMSTEL, 0)); theatre(front(AMSTEL, 1)); corner(front(AMSTEL, 2), front(ALLEY, 0));
  coffee(front(ALLEY, 1)); stepped(front(ALLEY, 2), true); stepped(front(ALLEY, 3), false); backDoor(front(ALLEY, 4));
}

/** A window with its white frame, its panes and a sill. */
function sash(f: Front, h: Hole, lights: number, transoms: number[], sill: Col | null = STONE, depth = 0.14) {
  f.glaze(h, {frame: FRAME, depth, bar: 0.075, lights, transoms, rail: true});
  if (sill) f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, 0, 0.09, sill);
}
/** Classical cornice: plain frieze, brackets, a deep crown. */
function cornice(f: Front, y0: number, y1: number, out: number, brackets: number, l = 0, r = f.len) {
  const h = y1 - y0, a = y0 + h * 0.42, c = y0 + h * 0.66;
  f.box(l, r, y0, a, 0, 0.1, STONE); f.box(l, r, a, c, 0, 0.16, STONE);
  if (brackets) for (let i = 0; i < brackets; i++) { const t = l + (r - l) * (i + 0.5) / brackets; f.box(t - 0.09, t + 0.09, a + 0.03, c, 0.16, out * 0.72, STONE); }
  f.run([[-0.3, c], [out * 0.78, c], [out, y1 - h * 0.12], [out, y1], [-0.3, y1]], l, r, STONE);
}
const pipe = (f: Front, t: number, y0: number, y1: number) => f.box(t - 0.05, t + 0.05, y0, y1, 0, 0.11, TAR);

/** Hotel Oscar: a black house of three narrow bays over a shop front. */
function hotel(f: Front) {
  const W = f.len, bays = [1.55, 3.2, 4.85], EAVE = 11.6, holes = bays.flatMap(t => [win(t, 1.02, 4.05, 6.0), win(t, 1.02, 6.6, 8.35), win(t, 1.02, 9.0, 10.4)]);
  // three bays between white piers on black feet: brown doors either side of the open porch, dark panels above
  const piers = [0.42, 2.42, 4.0, W - 0.24], shop = [0, 1, 2].map(i => win((piers[i] + piers[i + 1]) / 2, piers[i + 1] - piers[i] - 0.44, 0.08, 2.25));
  slabWall(f, rect(0, W, FOOT, EAVE), [...holes, ...shop], TAR, 0.16);
  for (const h of holes) { sash(f, h, 1, [h.y0 + (h.y1 - h.y0) * 0.55]); f.surround(h, STONE, 0.08, 0.05); }
  shop.forEach((h, i) => {
    f.glaze(h, {frame: 'bronze', depth: 0.16, bar: 0.13, lights: i === 1 ? 1 : 2, rail: true});
    if (i !== 1) { f.box(h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, h.y0, 0.75, -0.15, -0.08, 'bronze'); for (const y of [1.15, 1.6]) f.box(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, y, y + 0.04, -0.12, -0.08, 'bronze'); }
    f.box(h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02, 2.25, 2.42, 0, 0.08, STONE);
  });
  for (const t of piers) { f.box(t - 0.2, t + 0.2, 0.42, 2.95, 0, 0.16, STONE); f.box(t - 0.23, t + 0.23, FOOT, 0.42, 0, 0.2, TAR); f.box(t - 0.25, t + 0.25, 2.8, 2.95, 0, 0.22, STONE); }
  f.box(0.1, W - 0.1, 2.95, 3.55, 0, 0.12, TAR); f.box(0, W, 3.55, 3.7, 0, 0.28, TAR); letters(f, 'HOTEL OSCAR', W / 2, 3.1, 0.3, 2.6, 0.12, 0.15, FRAME);
  cornice(f, 10.75, 12.2, 0.55, 0); for (const t of [0.35, 2.05, 3.8, W - 0.35]) f.run([[0, 10.95], [0.12, 10.95], [0.45, 11.6], [0, 11.6]], t - 0.11, t + 0.11, STONE);
  dormer(f, 3.2, 12.1, 0.85, 1.3, -0.5);
}
/** A white dormer standing on the roof slope behind the cornice. */
function dormer(f: Front, t: number, y: number, w: number, h: number, o: number, deep = 1.8) {
  const q = win(t, w - 0.24, y + 0.22, y + h - 0.12);
  f.face(rect(t - w / 2, t + w / 2, y, y + h), [outline(q)], o, STONE); f.face(outline(q), [], o - 0.08, 'glass'); f.rim(outline(q), o - 0.08, o, STONE, true); f.face(rect(t - 0.03, t + 0.03, q.y0, q.y1), [], o - 0.04, FRAME);
  f.quad([t - w / 2, y, o - deep], [t - w / 2, y, o], [t - w / 2, y + h, o], [t - w / 2, y + h, o - deep], STONE); f.quad([t + w / 2, y, o], [t + w / 2, y, o - deep], [t + w / 2, y + h, o - deep], [t + w / 2, y + h, o], STONE);
  const z = y + h, k = w / 2 + 0.12, p = z + w * 0.36;
  f.tris([[t - k, z, o + 0.1], [t + k, z, o + 0.1], [t, p, o + 0.1], [t + k, z, o - deep], [t - k, z, o - deep], [t, p, o - deep]], STONE);
  f.quad([t + k, z, o + 0.1], [t + k, z, o - deep], [t, p, o - deep], [t, p, o + 0.1], TILE); f.quad([t, p, o + 0.1], [t, p, o - deep], [t - k, z, o - deep], [t - k, z, o + 0.1], TILE);
  f.quad([t - k, z, o - deep], [t + k, z, o - deep], [t + k, z, o + 0.1], [t - k, z, o + 0.1], STONE);
}

/** The theatre: five bays of tall white-framed windows over five arched doors, the red name between them. */
function theatre(f: Front) {
  const W = f.len, EAVE = 16.0, bays = [-2, -1, 0, 1, 2].map(i => W / 2 + i * 2.32);
  const rows: [number, number, number[]][] = [[4.6, 7.2, [5.5, 6.35]], [8.6, 10.8, [9.35, 10.1]], [12.35, 13.95, [13.2]]];
  const holes = bays.flatMap(t => rows.map(([y0, y1]) => win(t, 1.2, y0, y1))), doors = bays.map(t => round(t, 1.3, 0.62, 3.65));
  slabWall(f, rect(0, W, FOOT, EAVE), [...holes, ...doors], BROWN, 0.22);
  bays.forEach(t => rows.forEach(([y0, y1, bars]) => { const h = win(t, 1.2, y0, y1); sash(f, h, 3, bars, null, 0.18); f.surround(h, STONE, 0.17, 0.08); f.box(t - 0.85, t + 0.85, y1 + 0.17, y1 + 0.3, 0, 0.16, STONE); f.box(t - 0.8, t + 0.8, y0 - 0.13, y0, 0, 0.13, STONE); }));
  f.box(0, W, 4.12, 4.36, 0, 0.12, STONE); f.box(0, W, FOOT, 0.62, 0, 0.07, PLINTH);
  doors.forEach((h, i) => {
    f.glaze(h, {frame: DOOR, depth: 0.22, bar: 0.09, lights: 4, transoms: [1.35, 2.15, 3.0], rail: true}); f.face(rect(h.t - 0.56, h.t + 0.56, 0.71, 1.3), [], -0.14, DOOR);
    f.hood(h, STONE, 0.2, 0.09); f.keystone(h, STONE, 0.24, -0.02, 0.5, 0.15); for (const s of [-1, 1]) f.box(h.t + s * 0.78 - 0.17, h.t + s * 0.78 + 0.17, 2.82, 3.02, 0, 0.13, STONE);
    // framed posters on the piers
    if (i < 4) poster(f, h.t + 1.16, i); else { poster(f, bays[0] - 1.16, 4); poster(f, h.t + 1.16, 5); }
  });
  letters(f, 'DE', W / 2 - 2.62, 7.66, 0.3, 0.5, 0.1, 0.2, SIGN); letters(f, 'KLEINE', W / 2 - 1.4, 7.62, 0.5, 1.8, 0.1, 0.2, SIGN); letters(f, 'KOMEDIE', W / 2 + 1.62, 7.62, 0.5, 2.2, 0.1, 0.2, SIGN);
  // the wheel between the two words, and the rail that carries it all
  f.slab(ringAt(W / 2 + 0.03, 7.87, 0.27), 0.1, 0.18, SIGN, [ringAt(W / 2 + 0.03, 7.87, 0.19).reverse()]); for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const [s, c] = [Math.sin(a), Math.cos(a)]; f.slab([[W / 2 + 0.03 - 0.34 * c - 0.03 * s, 7.87 - 0.34 * s + 0.03 * c], [W / 2 + 0.03 - 0.34 * c + 0.03 * s, 7.87 - 0.34 * s - 0.03 * c], [W / 2 + 0.03 + 0.34 * c + 0.03 * s, 7.87 + 0.34 * s - 0.03 * c], [W / 2 + 0.03 + 0.34 * c - 0.03 * s, 7.87 + 0.34 * s + 0.03 * c]], 0.1, 0.16, SIGN); }
  f.box(W / 2 - 2.9, W / 2 + 2.75, 7.52, 7.6, 0, 0.14, SIGN);
  // wall anchors
  for (let i = 0; i < 4; i++) for (const y of [4.75, 8.35]) f.box(bays[i] + 1.13, bays[i] + 1.19, y, y + 0.7, 0, 0.05, TAR);
  // the glass porch before the middle door, on the steps
  steps(f, W); porch(f, W / 2);
  cornice(f, 15.05, 16.45, 0.85, 26); dormer(f, 5.87, 16.4, 1.75, 2.45, -0.46, 2.6);
  pipe(f, 0.08, 0.6, 15); pipe(f, W - 0.05, 0.6, 15);
}
const ringAt = (t: number, y: number, r: number): P2[] => Array.from({length: 14}, (_, k) => [t + r * Math.cos(k * Math.PI / 7), y + r * Math.sin(k * Math.PI / 7)] as P2);
function poster(f: Front, t: number, i: number) {
  f.box(t - 0.27, t + 0.27, 1.6, 2.62, 0, 0.07, SIGN); const c = (['gold', FRAME, 'copper', 'gold', FRAME, 'bronze'] as Col[])[i];
  f.box(t - 0.19, t + 0.19, 1.72, 2.36, 0.07, 0.11, c); f.box(t - 0.19, t + 0.19, 2.44, 2.54, 0.07, 0.11, FRAME);
}
function steps(f: Front, W: number) { for (const [o, y] of [[1.25, 0.6], [1.6, 0.42], [1.95, 0.24]] as const) f.box(0.5 + (1.95 - o) * -0.5, W - 0.5 + (1.95 - o) * 0.5 - 0.7, FOOT, y, 0, o, PLINTH); }
function porch(f: Front, t: number) {
  const O = 1.15, w = 0.85, SPRING = 2.95, arc = Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return [t + w * Math.cos(a), SPRING + w * Math.sin(a)] as P2; }), ring: P2[] = [[t - w, 0.6], [t + w, 0.6], ...arc];
  f.face(ring, [], O - 0.05, 'glassShop'); f.rim(ring, 0.1, O - 0.05, 'glassShop', false, (p, q) => p[1] < 0.7 && q[1] < 0.7);
  const inner: P2[] = [[t - w + 0.09, 0.7], [t + w - 0.09, 0.7], ...arc.map(([p, y]) => [t + (p - t) * 0.9, SPRING + (y - SPRING) * 0.9] as P2)]; f.slab(ring, O - 0.05, O + 0.02, DOOR, [inner]);
  for (const d of [-0.42, 0, 0.42]) f.box(t + d - 0.03, t + d + 0.03, 0.7, SPRING + Math.sqrt(w * w - d * d) - 0.06, O - 0.04, O + 0.03, DOOR);
  for (const y of [1.35, 2.15, SPRING]) f.box(t - w, t + w, y - 0.03, y + 0.03, O - 0.04, O + 0.03, DOOR);
  for (const s of [-1, 1]) for (const o of [0.12, 0.6]) f.box(t + s * (w + 0.01) - 0.03, t + s * (w + 0.01) + 0.03, 0.6, SPRING, o, o + 0.06, DOOR);
}

/** The theatre's corner house: three bays on the Amstel, a side door and small stair windows in the alley. */
function corner(n: Front, w: Front) {
  const EAVE = 12.0, rows: [number, number, number[]][] = [[1.55, 4.55, [2.5, 3.55]], [5.5, 7.8, [6.25, 7.05]], [8.75, 10.75, [9.75]]];
  const face = (f: Front, bays: number[], extra: Hole[], from = 0) => {
    const holes = bays.flatMap(t => rows.slice(from).map(([y0, y1]) => win(t, 1.12, y0, y1)));
    slabWall(f, rect(0, f.len, FOOT, EAVE), [...holes, ...extra], BROWN, 0.18);
    bays.forEach(t => rows.slice(from).forEach(([y0, y1, bars]) => sash(f, win(t, 1.12, y0, y1), 2, bars)));
    f.box(0, f.len, FOOT, 0.95, 0, 0.08, PLINTH); cornice(f, 11.35, 12.55, 0.55, 0);
  };
  const lights = [1.35, 3.15, 4.95].map(t => win(t, 1.0, 0.42, 0.72));
  face(n, [1.35, 3.15, 4.95], []); for (const h of lights) { n.box(h.t - 0.5, h.t + 0.5, h.y0, h.y1, 0.08, 0.13, 'dark'); n.box(h.t - 0.58, h.t + 0.58, h.y1, h.y1 + 0.07, 0.08, 0.17, STONE); }
  n.box(0, n.len, 4.75, 4.9, 0, 0.07, BROWN); pipe(n, 0.12, 0.9, 11.3);
  const small = [[3.3, 4.4], [6.55, 7.6], [9.7, 10.6]].map(([y0, y1]) => win(5.75, 0.55, y0, y1)), door = win(4.65, 1.0, 0.05, 2.6);
  face(w, [0.95, 7.25, 9.25], [...small, door], 0); for (const h of small) sash(w, h, 1, [(h.y0 + h.y1) / 2]);
  w.face(outline(door), [], -0.18, DOOR); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const k = i % 2 ? 0.2 : 0.32; const t = door.t + s * (0.5 + k / 2); w.box(t - k / 2, t + k / 2, 0.98 + i * 0.3, 1.2 + i * 0.3, 0, 0.09, STONE); }
  w.box(door.t - 0.75, door.t + 0.75, 2.6, 2.85, 0, 0.11, STONE);
  for (const [t, c, k] of [[2.05, DOOR, 0.45], [3.1, 'bronze', 0.42]] as [number, Col, number][]) { w.box(t - k, t + k, 1.05, 2.45, 0, 0.09, 'dark'); w.box(t - k + 0.07, t + k - 0.07, 1.12, 2.38, 0.09, 0.13, c); w.box(t - k + 0.15, t + k - 0.15, 2.08, 2.24, 0.13, 0.17, FRAME); }
  dormer(w, 3.4, 12.6, 1.3, 1.3, -0.7, 2.2);
}

/** The narrow drab house next to it, two windows wide under a plain pointed gable. */
function coffee(f: Front) {
  const W = f.len, m = W / 2, holes = [-0.82, 0.82].flatMap(d => [win(m + d, 1.12, 4.25, 6.0), win(m + d * 1.06, 1.0, 7.0, 8.3)]), top = win(m, 1.7, 9.45, 10.55), shop = win(m + 0.55, 2.6, 0.5, 2.9), door = win(0.62, 0.9, 0.1, 2.9);
  slabWall(f, [[0, FOOT], [W, FOOT], [W, 11.3], [m + 0.45, 12.75], [m - 0.45, 12.75], [0, 11.3]], [...holes, top, shop, door], DRAB, 0.16);
  for (const h of holes) sash(f, h, 2, [h.y0 + (h.y1 - h.y0) * 0.6]); sash(f, top, 2, []);
  f.glaze(shop, {frame: DOOR, depth: 0.16, bar: 0.1, lights: 2, rail: true}); f.glaze(door, {frame: DOOR, depth: 0.16, bar: 0.12, lights: 1, transoms: [2.3], rail: true});
  f.box(0.05, W - 0.05, 3.05, 3.6, 0, 0.14, DOOR); letters(f, 'COFFEESHOP', m, 3.2, 0.26, 2.3, 0.14, 0.17, FRAME); f.box(0, W, 3.6, 3.75, 0, 0.26, DRAB);
  hoist(f, m, 11.7);
}
const hoist = (f: Front, t: number, y: number) => { solid(f, t - 0.07, t + 0.07, y, y + 0.16, -0.2, 0.95, STONE); f.box(t - 0.13, t + 0.13, y - 0.16, y, 0, 0.12, STONE); };
/** One of the twin stepped gables: red brick with pale bands and blocks, a white shop front below. */
function stepped(f: Front, first: boolean) {
  const W = f.len, m = W / 2, bays = [m - 0.98, m + 0.98], holes = bays.flatMap(t => [win(t, 1.25, 4.85, 6.5), win(t, 1.25, 7.8, 9.0)]), top = win(m, 0.95, 10.55, 11.45);
  const half: P2[] = [[1.85, 10.6], [1.85, 11.2], [1.5, 11.2], [1.5, 11.75], [1.15, 11.75], [1.15, 12.3], [0.8, 12.3], [0.8, 12.85], [0.45, 12.85], [0.45, 13.5]];
  const shop = first ? win(m + 0.5, 2.5, 0.45, 2.95) : win(m - 0.55, 2.3, 0.45, 2.95), door = first ? win(0.6, 0.85, 0.1, 2.95) : win(W - 0.75, 1.0, 0.1, 2.95);
  slabWall(f, [[0, FOOT], [W, FOOT], [W, 10.6], ...half.map(([d, y]) => [m + d, y] as P2), ...[...half].reverse().map(([d, y]) => [m - d, y] as P2), [0, 10.6]], [...holes, top, shop, door], RED, 0.16);
  for (const h of holes) { sash(f, h, 4, [h.y0 + (h.y1 - h.y0) * 0.33, h.y0 + (h.y1 - h.y0) * 0.66], null, 0.12); for (const s of [-1, 1]) for (const y of [h.y0 + 0.4, h.y1 - 0.3]) f.box(h.t + s * 0.74 - 0.11, h.t + s * 0.74 + 0.11, y, y + 0.22, 0, 0.05, STONE); f.keystone(h, STONE, 0.26, 0, 0.34, 0.08); }
  f.face(outline(top), [], -0.1, FRAME); f.box(m - 0.03, m + 0.03, 10.55, 11.45, -0.1, -0.06, STONE);
  for (const [y0, y1, o] of [[4.45, 4.72, 0.16], [7.5, 7.72, 0.12], [9.95, 10.2, 0.16]]) f.box(0, W, y0, y1, 0, o, STONE);
  // the steps' capstones
  for (const s of [-1, 1]) for (let i = 1; i < half.length; i += 2) { const [d, y] = half[i], p = m + s * d, q = m + s * (half[i + 1]?.[0] ?? 0); solid(f, Math.min(p + s * 0.08, q), Math.max(p + s * 0.08, q), y - 0.02, y + 0.14, -0.42, 0.1, STONE); }
  hoist(f, m, 12.4);
  f.box(0, W, 3.05, 3.6, 0, 0.14, STONE); f.box(0, W, 3.6, 3.82, 0, 0.34, STONE); f.box(0, W, FOOT, 0.35, 0, 0.06, PLINTH);
  for (const h of [shop, door]) f.glaze(h, {frame: FRAME, depth: 0.16, bar: 0.1, lights: h === shop ? 3 : 1, transoms: [2.3], rail: true});
  for (const t of [0.09, W - 0.09]) f.box(t - 0.09, t + 0.09, 0.35, 3.05, 0, 0.12, STONE);
  if (!first) f.box(m - 0.75, m + 0.75, 3.15, 3.5, 0.14, 0.18, DOOR);
}

/** The theatre's second front in the alley: black doors under a curved name board, three arched windows, a white cornice. */
function backDoor(f: Front) {
  const W = f.len, bays = [1.35, 2.85, 4.35], arched = bays.map(t => round(t, 1.18, 4.35, 6.6)), upper = bays.map(t => win(t, 1.18, 7.65, 9.8)), gate = win(2.1, 2.9, 0.15, 2.75), side = win(4.7, 0.85, 0.15, 2.55);
  slabWall(f, rect(0, W, FOOT, 12.2), [...arched, ...upper, gate, side], BROWN, 0.2);
  for (const h of arched) { f.glaze(h, {frame: FRAME, depth: 0.18, bar: 0.08, lights: 1, transoms: [6.0], rail: true}); f.hood(h, STONE, 0.14, 0.09, 0.03); } for (const h of upper) { f.glaze(h, {frame: DOOR, depth: 0.18, bar: 0.08, lights: 1, transoms: [9.0], rail: true}); f.surround(h, STONE, 0.09, 0.05); }
  f.box(0.5, W - 0.45, 7.5, 7.65, 0, 0.13, STONE); f.box(0.55, W - 0.5, 4.2, 4.35, 0, 0.13, STONE);
  f.box(0.2, W - 0.15, 2.95, 3.5, 0, 0.12, DOOR); letters(f, 'DE  KLEINE  KOMEDIE', W / 2, 3.08, 0.27, 4.2, 0.12, 0.15, 'gold');
  const bow: P2[] = [[0.1, 3.5], [W - 0.1, 3.5], ...Array.from({length: 7}, (_, k) => [W - 0.1 - (W - 0.2) * k / 6, 3.62 + 0.42 * Math.sin(Math.PI * k / 6)] as P2)]; f.slab(bow, 0, 0.2, STONE);
  f.box(0.45, 0.6, 0, 2.95, 0, 0.1, STONE); f.box(3.6, 3.75, 0, 2.95, 0, 0.1, STONE); f.box(0.6, 3.6, 2.75, 2.95, 0, 0.08, STONE);
  f.face(outline(gate), [], -0.2, DOOR); for (const t of [0.66, 1.39, 2.13, 2.86]) for (const [y0, y1] of [[0.35, 1.2], [1.35, 2.6]]) f.box(t + 0.06, t + 0.62, y0, y1, -0.2, -0.16, 'bronze'); f.face(outline(side), [], -0.2, DOOR);
  cornice(f, 10.75, 12.75, 0.75, 16); f.box(0, W, FOOT, 0.12, 0, 0.05, PLINTH);
}
