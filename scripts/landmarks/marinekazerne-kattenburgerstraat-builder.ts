import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './marinekazerne-kattenburgerstraat-footprints.json';

/**
 * Marinekazerne street range: 's Lands Werf on the Kattenburgerstraat (BAG pand 0363100012165822, 1657, Rijksmonument 2206: "Aan de straat
 * een langgerekte gevel (XVIIc), voor zover niet verbouwd voorzien van rijen blinde nissen a la Dortsman en Stalpaert. Inrijpoort geflankeerd
 * door twee paar pilasters en gedekt door een gesneden fries en fronton."). The other Marineterrein buildings are not part of it.
 *
 * One six metre deep range bent twice: a wing along the water, the long street front with the gate, and the front that turns north, ending in
 * the taller modern block with the porter's lodge. The cornice and the tiled roof run round all of it as one band, so nothing is left open at a
 * bend. On the yard side two pavilions stand out: the open porch behind the gate, and one under a zinc roof.
 *
 * Outline: BAG ring; ridge heights: 3DBAG. Positions are metres from the viewer's left end of each front, read off rectified Gemeente Amsterdam
 * panoramas (CC BY 4.0): street recording_2024-10-23_11-21-30_02538 and b_20250130_0915_Track06_Sphere_00254, gate
 * TMX7316010203-001181_pano_0000_001385, north front Track06_Sphere_00020, lodge TMX7316010203-002049_pano_0000_000088 and _000120, block yard side
 * TMX7315120208-000054_pano_0002_000300, yard TMX7315120208-000054_pano_0002_000302 (north), TMX7316010203-001475_pano_0005_001124 and _001126
 * (the bend), _001132 and _001133 (pavilions), TMX7316010203-000248_pano_0000_000091, TMX7316010203-001475_pano_0005_001140 and _001141, water side
 * recording_2025-06-19_08-46-57_00026 and 08-30-47_00296.
 *
 * Native metres from the anchor, x east, z south, y up from the pavement; the yard lies a little lower, so walls start at FOOT.
 */
type P3 = [number, number, number];
const R = (source as unknown as {nativeRing: number[][]}).nativeRing.map(p => [p[0], p[1]] as P2);

const FOOT = -0.3, WALL = 6.68, EAVE = 7.4, OUT = 0.36, RIDGE = 11.25, HALF = 2.95;
const PITCH = (RIDGE - EAVE) / (HALF + OUT);
/** Roof height at `o` out of the wall plane (negative: behind it). */
const roofY = (o: number) => EAVE + (OUT - o) * PITCH;

const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const v = (p: P2, y: number): P3 => [p[0], y, p[1]];

// ---------------- plan ----------------
/** Where the low range runs into the tall block, metres along the north front. */
const BLOCK_T = 61.8;
const NORTH: [P2, P2] = [R[4], R[5]];
const NF = new Front(null as unknown as BuildingTools, NORTH[0], NORTH[1]);
/** The yard line of the north range, cut at the block. */
const YN: P2 = NF.at(BLOCK_T, -5.9), BS: P2 = NF.at(BLOCK_T);
/** Eaves path round the range, outside on its left in the kit sense (each step is a front seen from outside, left to right). */
const PATH: P2[] = [YN, R[12], R[13], R[14], R[15], R[16], R[17], R[18], R[19], R[20], R[21], R[22], R[23], R[24], R[25], R[26], R[30], R[4], BS];

/** The path moved `d` outward, its corners mitred. */
function moved(path: P2[], d: number): P2[] {
  const nor = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
  return path.map((p, i) => {
    const a = i ? nor(path[i - 1], p) : nor(p, path[i + 1]), b = i + 1 < path.length ? nor(p, path[i + 1]) : a;
    const s: P2 = [a[0] + b[0], a[1] + b[1]], k = 2 * d / (s[0] * s[0] + s[1] * s[1]);
    return [p[0] + s[0] * k, p[1] + s[1] * k];
  });
}
/** Triangles given native, each quad or fan in one call; `out` turns it to face that way. */
function sheet(b: BuildingTools, pts: P3[], c: Col, out: P3) {
  const f = new Front(b, [0, 0], [1, 0]), [p, q, r] = pts;
  const n = [(q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])];
  const ring = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? pts : [...pts].reverse(), t: P3[] = [];
  for (let i = 1; i + 1 < ring.length; i++) t.push(ring[0], ring[i], ring[i + 1]);
  f.tris(t, c);
}
const UP: P3 = [0, 1, 0];
/** Frieze, corona and gutter swept along a path with mitred corners. */
function cornice(b: BuildingTools, path: P2[], profile: P2[], c: Col) {
  const rows = profile.map(([o, y]) => moved(path, o).map(p => v(p, y))), f = new Front(b, [0, 0], [1, 0]), t: P3[] = [];
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i + 1 < path.length; i++) { const [p, q, r, s] = [rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]]; t.push(p, q, r, p, r, s); }
  f.tris(t, c);
}
/** A square lead strip over a ridge or hip, a hand's breadth proud of the tiles. */
function lead(b: BuildingTools, p: P3, q: P3, w = 0.26) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n: P2 = [-(q[2] - p[2]) / l * w / 2, (q[0] - p[0]) / l * w / 2], h = 0.1;
  const s = (a: P3, k: number, y: number): P3 => [a[0] + n[0] * k, a[1] + y, a[2] + n[1] * k];
  sheet(b, [s(p, -1, h), s(q, -1, h), s(q, 1, h), s(p, 1, h)], 'white', UP);
  for (const k of [-1, 1]) sheet(b, [s(p, k, h), s(q, k, h), s(q, k * 1.3, -0.16), s(p, k * 1.3, -0.16)], 'white', [n[0] * k, 0.02, n[1] * k]);
}

// ---------------- parts of a front ----------------
interface Sash {lights?: number; bars?: number[]; frame?: number; still?: boolean}
/** Openings of one wall, gathered first and cut in one go. */
class Side extends Front {
  readonly holes: Hole[] = [];
  private readonly later: (() => void)[] = [];
  /** A cream box frame flush in the brick, dark sashes behind it. `bars` are heights of the cross bars as parts of the opening. */
  win(t: number, w: number, y0: number, y1: number, s: Sash = {}) {
    const h: Hole = {t, w, y0, y1}, m = s.frame ?? 0.13, inner: Hole = {t, w: w - 2 * m, y0: y0 + m, y1: y1 - m}, H = inner.y1 - inner.y0;
    this.holes.push(h);
    this.later.push(() => {
      this.face(outline(h), [outline(inner)], 0.04, 'stone'); this.rim(outline(h), 0, 0.04, 'stone'); this.rim(outline(inner), -0.12, 0.04, 'stone', true);
      if (s.lights === 1) this.face(outline(h), [outline(inner)], -0.12, 'stone');
      this.glaze(inner, {frame: 'frame', glass: 'glass', depth: s.lights === 1 ? 0.15 : 0.18, lights: s.lights ?? 2, transoms: (s.bars ?? [0.5]).map(k => inner.y0 + k * H), bar: 0.06}, 0);
      if (s.still !== false) this.box(t - w / 2 - 0.04, t + w / 2 + 0.04, y0 - 0.07, y0, 0, 0.09, 'stone');
    });
  }
  /** A cream cross window: two lights over two, the cross in cream too. */
  cross(t: number, w: number, y0: number, y1: number) {
    this.win(t, w, y0, y1, {bars: [0.32]});
    const y = y0 + 0.13 + (y1 - y0 - 0.26) * 0.68;
    this.later.push(() => { this.box(t - w / 2 + 0.13, t + w / 2 - 0.13, y - 0.05, y + 0.05, -0.1, 0.02, 'stone'); this.box(t - 0.05, t + 0.05, y + 0.05, y1 - 0.13, -0.1, 0.02, 'stone'); });
  }
  /** A blind panel or niche in the brick. */
  niche(h: Hole, depth = 0.16, c: Col = 'brick') { this.holes.push(h); this.later.push(() => this.blind(h, c, depth)); }
  /** A dark panelled door between cream posts under a small cornice; `light` puts a fanlight over it. */
  door(t: number, w: number, y1: number, light = 0, trim = true) {
    const h: Hole = {t, w, y0: 0.05, y1};
    this.holes.push(h);
    this.later.push(() => {
      const top = y1 - light, half = w / 2;
      this.patch(t - half, t + half, 0.05, top, -0.2, 'dark');
      for (const [a, z] of [[0.12, 0.44], [0.5, 0.92]]) this.box(t - half + 0.14, t + half - 0.14, 0.05 + (top - 0.05) * a, 0.05 + (top - 0.05) * z, -0.2, -0.165, 'frame');
      if (light) { this.glaze({t, w, y0: top, y1}, {frame: 'frame', glass: 'glass', depth: 0.18, lights: 3, transoms: [top + light / 2], bar: 0.06}); this.box(t - half, t + half, top - 0.05, top + 0.05, -0.18, -0.02, 'stone'); }
      this.box(t - half - 0.1, t + half + 0.1, FOOT, 0.05, -0.2, 0.3, 'concrete');
      if (!trim) return;
      for (const s of [-1, 1]) this.box(t + s * (half + 0.15) - 0.15, t + s * (half + 0.15) + 0.15, 0.05, y1 + 0.02, 0, 0.09, 'stone');
      this.box(t - half - 0.3, t + half + 0.3, y1 + 0.02, y1 + 0.26, 0, 0.1, 'stone'); this.box(t - half - 0.44, t + half + 0.44, y1 + 0.26, y1 + 0.38, 0, 0.26, 'stone');
    });
  }
  pipe(t: number, o = 0) { this.box(t - 0.06, t + 0.06, FOOT, WALL + 0.35, o, o + 0.14, 'concrete'); }
  /** Cuts the wall (`ring`: its outline when it is not a plain strip) and draws what stands in its openings. */
  build(c: Col = 'brick', ring: P2[] = rect(0, this.len, FOOT, WALL), depth = 0.18) { this.wall(ring, this.holes, c, 0, depth); for (const f of this.later) f(); }
  /** A dormer standing on the gutter. `gable`: the street kind, with a pediment; else the yard kind under a flat lid. */
  dormer(t: number, {w = 1.1, h = 1.55, gable = false, lights = 2, y0 = EAVE - 0.02, o = 0.33} = {}) {
    const y1 = y0 + h, back = OUT - (y1 - EAVE) / PITCH - 0.06, foot = OUT - (y0 - EAVE) / PITCH, s = w / 2, m = 0.13;
    const inner: Hole = {t, w: w - 2 * m, y0: y0 + 0.24, y1: y1 - m};
    this.wall(rect(t - s, t + s, y0, y1), [inner], 'stone', o, 0.1);
    this.glaze(inner, {frame: 'frame', glass: 'glass', depth: 0.1, lights, transoms: [(inner.y0 + inner.y1) / 2], bar: 0.05}, o);
    this.patch(t - s + 0.02, t + s - 0.02, y0 - 0.55, y1 - 0.02, o - 0.2, 'brick'); // the dormer's own back, under the tiles at its foot
    const cheek: P3[] = [[0, y0, o], [0, y1, o], [0, y1, back], [0, y0, Math.min(foot, o) - 0.1]];
    this.quad(...(cheek.map(p => [t + s, p[1], p[2]]).reverse() as [P3, P3, P3, P3]), 'white'); this.quad(...(cheek.map(p => [t - s, p[1], p[2]]) as [P3, P3, P3, P3]), 'white');
    if (!gable) { this.box(t - s - 0.09, t + s + 0.09, y1, y1 + 0.1, back - 0.1, o + 0.1, 'stone'); return; }
    const e = s + 0.14, g = 0.4, gb = OUT - (y1 + g - EAVE) / PITCH - 0.1;
    this.prism([[t - e, y1], [t + e, y1], [t + e, y1 + 0.07], [t, y1 + g], [t - e, y1 + 0.07]], gb, o + 0.12, 'stone');
    for (const k of [-1, 1]) { const p: P3[] = [[t + k * (e + 0.04), y1 + 0.15, o + 0.16], [t, y1 + g + 0.09, o + 0.16], [t, y1 + g + 0.09, gb], [t + k * (e + 0.04), y1 + 0.15, gb]]; this.quad(...((k > 0 ? p.reverse() : p) as [P3, P3, P3, P3]), 'white'); }
  }
}

// ---------------- the street front with the gate ----------------
function street(b: BuildingTools) {
  const f = new Side(b, R[30], R[4]), GATE = 52.3, W = 3.0, CROWN = 5.4, LINTEL = 3.7;
  const row = Array.from({length: 13}, (_, i) => +(8.95 + 2.05 * i).toFixed(2));
  const tall = (t: number) => f.win(t, 0.98, 2.75, 4.45, {bars: [0.33, 0.67]}), small = (t: number) => f.win(t, 0.86, 5.1, 5.84, {lights: 1, bars: [], frame: 0.11});
  for (const t of [...[0, 1, 2, 3, 4, 6, 8, 10, 12].map(i => row[i]), 72.0, 73.9, 83.8, 85.8, 89.7]) tall(t);
  for (const t of [...[0, 2, 4, 6, 8, 10, 12].map(i => row[i]), 72.0, 73.9, 77.9, 79.9, 83.8, 85.8, 89.7, 93.8, 97.8, 101.8]) small(t);
  const NICHE_LOW: [number, number] = [2.8, 4.45], NICHE_UP: [number, number] = [5.02, 5.86];
  for (const t of [0.75, 2.8, 4.85, 93.8, 95.8, 97.8, 99.9, 101.9, 103.9]) f.niche({t, w: 0.98, y0: NICHE_LOW[0], y1: NICHE_LOW[1]});
  for (const t of [0.75, 2.8, 4.85, ...[1, 3, 5, 7, 9, 11].map(i => row[i]), 75.9, 81.9, 87.8, 91.8, 95.8, 99.9, 103.9]) f.niche({t, w: 0.98, y0: NICHE_UP[0], y1: NICHE_UP[1]}, 0.13);
  for (const t of [37.9, 41.9, 45.9, 59.7, 63.7, 67.7]) {
    const h = round(t, 1.5, 1.8, 5.05);
    f.niche(h, 0.22, 'greyBrick'); // filled with a paler brick f.hood(h, 'red', 0.2, 0.025);
  }
  const gate = round(GATE, W, FOOT, CROWN); f.holes.push(gate);
  f.build('brick', undefined, 0.22);
  // plinth with its cream lip, stopped at the frontispiece
  for (const [a, z] of [[-0.06, GATE - 3.6], [GATE + 3.6, f.len + 0.02]]) f.run([[0, FOOT], [0.1, FOOT], [0.1, 1.3], [0.06, 1.42], [0, 1.42]], a, z, 'concrete');
  for (const t of [5.7, 22.4, 35.3, 47.7, 56.8, 82.9, 99.1]) f.pipe(t, 0.06);
  for (const t of [3.0, 7.1, 11.1, 15.2, 19.3, 23.4, 27.5, 31.7, 45.9, 41.8, 59.6, 63.7, 73.9, 77.9, 81.9, 85.8, 89.8, 93.8, 97.9, 102.0]) f.dormer(t, {w: 1.0, h: 1.4, gable: true});

  // the gateway runs right through the range into the porch behind it
  const h = W / 2, deep = 5.9;
  for (const s of [-1, 1]) { const q: P3[] = [[GATE + s * h, FOOT, -0.22], [GATE + s * h, LINTEL, -0.22], [GATE + s * h, LINTEL, -deep], [GATE + s * h, FOOT, -deep]]; f.quad(...((s > 0 ? q : q.reverse()) as [P3, P3, P3, P3]), 'brick'); }
  f.quad([GATE - h, LINTEL, -deep], [GATE + h, LINTEL, -deep], [GATE + h, LINTEL, -0.22], [GATE - h, LINTEL, -0.22], 'stone');
  // green boarded lunette on its beam, the doors folded back against the passage walls
  const lun: Hole = round(GATE, W, LINTEL, CROWN); lun.y0 = LINTEL;
  f.face(outline(lun), [], -0.3, 'green'); f.patch(GATE - h - 0.1, GATE + h + 0.1, LINTEL + 0.02, CROWN + 0.1, -0.42, 'brick');
  for (let i = 1; i < 8; i++) { const t = GATE - h + W * i / 8, y = CROWN - h + Math.sqrt(h * h - (t - GATE) ** 2); f.box(t - 0.025, t + 0.025, LINTEL + 0.1, y - 0.05, -0.3, -0.27, 'frame'); }
  f.box(GATE - h, GATE + h, LINTEL - 0.12, LINTEL + 0.1, -0.36, -0.14, 'green');
  for (const s of [-1, 1]) { const a = GATE + s * (h - 0.02), z = GATE + s * (h - 0.12); f.box(Math.min(a, z), Math.max(a, z), 0.02, LINTEL - 0.14, -1.9, -0.45, 'green'); }
  f.hood(gate, 'red', 0.26, 0.05); f.hood(gate, 'stone', 0.1, 0.11, 0.26); f.keystone(gate, 'stone', 0.44, -0.08, 0.62, 0.24);
  for (const s of [-1, 1]) f.box(GATE + s * (h + 0.16) - 0.24, GATE + s * (h + 0.16) + 0.24, CROWN - h - 0.24, CROWN - h, 0, 0.17, 'stone');
  // two pairs of pilasters on stone pedestals
  for (const s of [-1, 1]) for (const d of [2.05, 3.25]) {
    const t = GATE + s * d;
    f.box(t - 0.42, t + 0.42, FOOT, 0.3, 0, 0.36, 'stone'); f.box(t - 0.35, t + 0.35, 0.3, 1.2, 0, 0.28, 'stone'); f.box(t - 0.42, t + 0.42, 1.2, 1.42, 0, 0.36, 'stone');
    f.box(t - 0.27, t + 0.27, 1.42, 5.62, 0, 0.18, 'brick');
    f.box(t - 0.3, t + 0.3, 5.62, 5.74, 0, 0.22, 'stone'); f.box(t - 0.27, t + 0.27, 5.74, 5.88, 0, 0.19, 'stone'); f.box(t - 0.38, t + 0.38, 5.88, 6.08, 0, 0.3, 'stone');
  }
  // carved frieze: triglyphs with shields between them
  const F = 3.62;
  f.box(GATE - F, GATE + F, 6.08, 6.26, 0, 0.24, 'stone'); f.box(GATE - F, GATE + F, 6.26, 6.95, 0, 0.19, 'stone');
  for (let i = 0; i < 9; i++) {
    const t = GATE - 3.4 + i * 0.85;
    for (const k of [-0.13, 0, 0.13]) f.box(t + k - 0.045, t + k + 0.045, 6.3, 6.9, 0.19, 0.27, 'stone');
    if (i < 8) f.prism([[t + 0.28, 6.72], [t + 0.42, 6.36], [t + 0.56, 6.72], [t + 0.42, 6.84]], 0.19, 0.25, 'stone');
  }
  // pediment with its crest between trophies, running back into the tiles
  const P = 4.0, Y = 7.42, TOP = 9.35, back = OUT - (TOP - EAVE) / PITCH - 0.1, rise = (TOP - Y) / P;
  f.run([[0, 6.95], [0.3, 6.95], [0.36, 7.1], [0.56, 7.2], [0.6, Y], [0, Y]], GATE - P, GATE + P, 'stone');
  f.prism([[GATE - P + 0.2, Y], [GATE + P - 0.2, Y], [GATE, TOP - 0.12]], back, 0.2, 'stone');
  for (const s of [-1, 1]) {
    const lo = GATE + s * (P + 0.1), ring: P2[] = [[lo, Y], [lo, Y + 0.14], [GATE, TOP + 0.14], [GATE, TOP - 0.16], [GATE + s * (P - 0.5), Y]];
    f.slab(s > 0 ? ring : ring.reverse(), back, 0.56, 'stone');
    const q: P3[] = [[lo, Y + 0.23, 0.6], [GATE, TOP + 0.23, 0.6], [GATE, TOP + 0.23, back - 0.1], [lo, Y + 0.23, back - 0.1]]; f.quad(...((s > 0 ? q.reverse() : q) as [P3, P3, P3, P3]), 'white');
  }
  const oval = (t: number, y: number, a: number, c: number, n = 12): P2[] => Array.from({length: n}, (_, k) => [t + a * Math.cos(k * 2 * Math.PI / n), y + c * Math.sin(k * 2 * Math.PI / n)] as P2);
  f.slab(oval(GATE, 8.2, 0.5, 0.66), 0.2, 0.32, 'stone'); f.slab(oval(GATE, 8.2, 0.33, 0.47), 0.32, 0.39, 'white');
  for (const a of [-1, 1]) f.slab([[GATE - 0.24 * a - 0.05, 7.92], [GATE - 0.24 * a + 0.05, 7.92], [GATE + 0.24 * a + 0.05, 8.48], [GATE + 0.24 * a - 0.05, 8.48]], 0.39, 0.43, 'stone');
  for (const s of [-1, 1]) for (const [d, y, a, c] of [[0.85, 7.85, 0.26, 0.2], [1.3, 7.72, 0.3, 0.16], [0.75, 8.35, 0.2, 0.16], [1.8, 7.62, 0.3, 0.12], [2.35, 7.56, 0.24, 0.08]]) f.slab(oval(GATE + s * d, y, a, c, 8), 0.2, 0.31, 'stone');
}

// ---------------- the front north of the bend ----------------
function north(b: BuildingTools) {
  const f = new Side(b, NORTH[0], BS), slit = (t: number, y: number, w = 0.86) => f.win(t, w, y, y + 0.66, {lights: 1, bars: [], frame: 0.11});
  for (const t of [23.4, 26.0, 31.7, 34.1, 40.1, 48.5, 51.0, 56.8]) slit(t, 5.05);
  for (const t of [14.3, 26.0, 28.2, 34.2, 40.2, 44.3, 46.2, 56.2]) slit(t, 1.95, 1.05);
  f.win(9.7, 0.9, 3.4, 5.0, {bars: [0.5]}); f.win(18.9, 0.95, 3.75, 4.95, {bars: [0.5]});
  // two blind bull's eyes: a raised brick ring round each
  const ringAt = (t: number, q: number) => Array.from({length: 14}, (_, i) => [t + q * Math.cos(i * Math.PI / 7), 5.4 + q * Math.sin(i * Math.PI / 7)] as P2);
  for (const t of [35.1, 38.5]) { f.slab(ringAt(t, 0.6), 0, 0.05, 'red', [ringAt(t, 0.44)]); }
  for (const t of [44.4, 46.6]) f.niche({t, w: 0.98, y0: 4.35, y1: 6.45});
  f.niche({t: 18.8, w: 1.75, y0: 0.6, y1: 2.65}, 0.1); // the bricked-up doorway
  f.build('brick');
  f.run([[0, FOOT], [0.1, FOOT], [0.1, 0.72], [0.05, 0.8], [0, 0.8]], 0, f.len, 'concrete');
  for (const t of [8.1, 16.5, 31.0, 43.2, 57.6]) f.pipe(t, 0.06);
  for (const t of [3.4, 9.1, 18.9, 37.2, 56.8]) f.dormer(t, {w: 1.0, h: 1.4, gable: true});
}

// ---------------- the yard ----------------
const UP_ROW: [number, number] = [4.35, 6.5], LOW_ROW: [number, number] = [0.7, 2.85];
function yard(b: BuildingTools) {
  // north range: thirty bays, four doors
  {
    const f = new Side(b, YN, R[12]), d0 = Math.hypot(YN[0] - R[11][0], YN[1] - R[11][1]), n = 30;
    // read from the block's yard corner; the wall itself starts d0 further along, at the block
    const ts = Array.from({length: n}, (_, i) => i > 26 ? 53.4 + (i - 27) * 2.2 : 1.35 + i * 1.898), doors = [3, 10, 16, 23];
    for (const [i, r] of ts.entries()) {
      const t = r - d0; if (t < 0.7 || t > f.len - 0.7) continue;
      const up: [number, number] = i > 26 ? [4.0, 6.15] : UP_ROW, low: [number, number] = i > 26 ? [0.4, 2.55] : LOW_ROW;
      f.win(t, 1.12, up[0], up[1], {bars: [0.33, 0.67]});
      if (doors.includes(i)) f.door(t, 1.05, 2.85, 0.65); else f.win(t, 1.12, low[0], low[1], {bars: [0.33, 0.67]});
    }
    f.build();
    for (const t of [26.0, 35.3, 47.8]) f.pipe(t - d0);
    for (const t of [5.5, 9.3, 19.1, 22.9, 30.6, 34.3, 43.7, 47.4, 54.7]) if (t - d0 > 0.8) f.dormer(Math.min(t - d0, f.len - 0.8), {w: 1.05});
    // the lead verge over the old party wall
    const p = (o: number) => v(f.at(51.0 - d0, o), roofY(o) + 0.02); lead(b, p(0.3), p(-HALF), 0.36);
    const s = new Front(b, NORTH[0], BS), q = (o: number) => v(s.at(13.2, o), roofY(o) + 0.02); lead(b, q(0.3), q(-HALF), 0.36);
  }
  // the short piece across the bend: two bays as on either side of it
  {
    const f = new Side(b, R[12], R[13]);
    for (const t of [1.75, 3.95]) { f.win(t, 1.18, ...UP_ROW, {bars: [0.33, 0.67]}); f.win(t, 1.18, ...LOW_ROW, {bars: [0.33, 0.67]}); }
    f.build(); f.pipe(f.len - 0.22);
  }
  {
    const f = new Side(b, R[13], R[14]), big = {bars: [0.33, 0.67], lights: 3};
    for (const t of [1.65, 3.95, 6.8, 9.0, 11.25, 13.1]) { if (t !== 6.8) f.win(t, t > 13 ? 1.2 : 1.45, ...LOW_ROW, big); f.win(t, t > 13 ? 1.2 : 1.45, ...UP_ROW, big); }
    f.door(6.8, 1.0, 2.5, 0);
    f.build(); f.pipe(12.35);
    f.dormer(0.75, {w: 1.1}); f.dormer(7.05, {w: 1.1});
    chimney(f, 3.15);
    for (const t of [5.2, 9.2]) skylight(f, t, 0.5, 0.42, 0.95);
  }
  // between the pavilions: cross windows, the main door in its stone frame
  {
    const f = new Side(b, R[19], R[20]);
    for (const t of [2.7, 5.1, 7.95, 9.9, 11.9, 13.95, 15.95, 17.95, 19.95, 21.95]) f.cross(t, 1.42, 4.5, 6.55);
    f.cross(23.85, 1.3, 4.5, 6.55);
    for (const t of [2.05, 4.05, 6.0, 7.95, 9.9, 11.9, 13.95, 17.9, 19.9, 21.9, 23.9]) f.win(t, 1.42, 0.6, 2.9, {bars: [0.62]});
    f.door(15.9, 1.22, 3.6, 1.2);
    f.build();
    f.box(14.95, 16.85, 3.85, 4.12, 0, 0.14, 'stone'); f.box(14.8, 17.0, 4.12, 4.25, 0, 0.36, 'stone');
    for (const t of [0.85, 12.95]) f.pipe(t);
    f.dormer(5.9, {w: 1.9, h: 1.75, lights: 4}); f.dormer(14.1, {w: 1.1, h: 1.7}); f.dormer(22.3, {w: 1.1, h: 1.7});
    skylight(f, 8.15, 0.55, 0.0, 0.85);
  }
  // west of the porch: the old hall with its tall first floor over a low ground row
  {
    const f = new Side(b, R[23], R[24]), tall = {bars: [0.33, 0.67]};
    for (const t of [0.85, 3.05, 5.35, 7.75, 11.6, 13.85]) { f.cross(t, 1.4, 4.6, 6.55); f.win(t, 1.4, 0.95, 3.2, tall); }
    for (const t of [21.05, 22.85, 25.55, 28.3, 30.9, 33.3, 37.3, 39.7, 42.2]) f.win(t, t < 26 ? 1.45 : 1.35, 2.75, 4.9, {bars: [0.5]});
    for (const t of [22.15, 25.35, 26.75, 28.9, 31.2, 33.7, 37.3, 39.7, 42.2]) f.win(t, t === 26.75 ? 1.1 : 1.25, 0.4, 1.75, {bars: [0.5], lights: 3});
    for (const t of [17.1, 18.85]) f.win(t, 0.48, 5.55, 6.3, {lights: 1, bars: [], frame: 0.07});
    f.door(18.0, 1.0, 3.95, 1.25, false);
    f.build();
    for (const s of [-1, 1]) f.box(18 + s * 0.57 - 0.07, 18 + s * 0.57 + 0.07, 0.05, 4.05, 0, 0.05, 'stone'); f.box(17.36, 18.64, 4.05, 4.16, 0, 0.07, 'stone');
    for (const t of [4.0, 24.2, 35.5]) f.pipe(t);
    for (const t of [2.4, 10.9, 18.9, 30.7]) f.dormer(t, {w: 1.1, h: 1.65});
    f.dormer(42.0, {w: 1.7, h: 1.15, lights: 3});
  }
}
/** The brick stack on the yard slope above the bend. */
function chimney(f: Side, t: number) {
  const o0 = -1.35, o1 = -0.35, w = 0.7, y = 11.5, lo = roofY(o1) - 0.12;
  const g = (a: number, z: number, y0: number, y1: number, p: number, q: number, c: Col) => { f.box(a, z, y0, y1, p, q, c); f.quad([z, y0, p], [a, y0, p], [a, y1, p], [z, y1, p], c); };
  g(t - w, t + w, lo, y, o0, o1, 'brick'); g(t - w - 0.05, t + w + 0.05, y, y + 0.12, o0 - 0.05, o1 + 0.05, 'concrete');
  // lead apron where it meets the tiles
  g(t - w - 0.12, t + w + 0.12, roofY(o1) - 0.14, roofY(o1) + 0.12, o1 - 0.05, o1 + 0.14, 'concrete');
}
/** A rooflight lying in the tiles: `o0` its foot, `run` how far back it goes. */
function skylight(f: Side, t: number, w: number, o0: number, run: number) {
  const o = -Math.abs(o0), up = 0.07, p = (x: number, k: number, e = 0): P3 => [x, roofY(k) + up + e, k];
  const a = t - w / 2, z = t + w / 2, q = o - run;
  f.quad(p(a - 0.06, o + 0.06), p(z + 0.06, o + 0.06), p(z + 0.06, q - 0.06), p(a - 0.06, q - 0.06), 'frame'); f.quad(p(a, o, 0.05), p(z, o, 0.05), p(z, q, 0.05), p(a, q, 0.05), 'glass');
}

/** The porch behind the gate: an upper floor on brick corner piers, open on three sides. */
function porch(b: BuildingTools) {
  const sides = [new Side(b, R[20], R[21]), new Side(b, R[21], R[22]), new Side(b, R[22], R[23])], LOW = 3.75, PIER = 0.62;
  for (const [i, f] of sides.entries()) {
    const L = f.len;
    if (i === 1) for (const t of [L * 0.29, L * 0.71]) f.cross(t, 1.35, 4.5, 6.5); else for (const t of [0.95, 2.45]) f.win(t, 0.95, 4.5, 6.5, {bars: [0.5], lights: 1});
    f.build('brick', rect(0, L, LOW, WALL));
    // the cream beam over the openings and the piers under it
    f.box(-0.1, L + 0.1, LOW, LOW + 0.34, 0, 0.12, 'stone'); f.box(-0.18, L + 0.18, LOW + 0.34, LOW + 0.46, 0, 0.24, 'stone');
    f.quad([PIER, LOW, -0.5], [L - PIER, LOW, -0.5], [L - PIER, LOW, 0], [PIER, LOW, 0], 'stone');
  }
  const [r, m, l] = sides, pier = (f: Front, t0: number, t1: number, o0: number, o1: number) => {
    for (const [y0, y1, g, c] of [[FOOT, 0.35, 0.05, 'concrete'], [0.35, 3.45, 0, 'brick'], [3.45, LOW, 0.07, 'stone']] as const) {
      f.box(t0 - g, t1 + g, y0, y1, o0 - g, o1 + g, c); f.quad([t1 + g, y0, o0 - g], [t0 - g, y0, o0 - g], [t0 - g, y1, o0 - g], [t1 + g, y1, o0 - g], c);
    }
  };
  pier(m, 0, PIER, -PIER, -0.01); pier(m, m.len - PIER, m.len, -PIER, -0.01);
  // ceiling, and the range wall behind the porch with the passage in it
  sheet(b, [v(r.a, LOW), v(m.a, LOW), v(l.a, LOW), v(l.e, LOW)], 'stone', [0, -1, 0]);
  const back = new Side(b, R[20], R[23]), gate = new Front(b, R[30], R[4]).at(52.3, -5.9), k = ((gate[0] - R[20][0]) * (R[23][0] - R[20][0]) + (gate[1] - R[20][1]) * (R[23][1] - R[20][1])) / back.len;
  back.holes.push({t: k, w: 3.0, y0: FOOT, y1: 3.7}); back.build('brick', rect(0, back.len, FOOT, LOW + 0.05), 0.12);
  // hipped roof running back into the main slope
  const c = moved([r.a, m.a, l.a, l.e], OUT), half = m.len / 2 + OUT, top = EAVE + half * PITCH, front = m.at(m.len / 2, OUT - half), rear = back.at(back.len / 2, OUT - half - 0.05);
  sheet(b, [v(c[1], EAVE), v(c[2], EAVE), v(front, top)], 'slate', UP); sheet(b, [v(c[0], EAVE), v(c[1], EAVE), v(front, top), v(rear, top)], 'slate', UP); sheet(b, [v(c[2], EAVE), v(c[3], EAVE), v(rear, top), v(front, top)], 'slate', UP);
  lead(b, v(front, top), v(rear, top)); lead(b, v(c[1], EAVE + 0.03), v(front, top)); lead(b, v(c[2], EAVE + 0.03), v(front, top));
}

/** The brick pavilion with cut corners under a steep zinc roof. */
function pavilion(b: BuildingTools) {
  const pts = [R[14], R[15], R[16], R[17], R[18], R[19]], sides = pts.slice(1).map((p, i) => new Side(b, pts[i], p)), [e, , n] = sides, w = sides[4];
  const pair = (f: Side, t: number, wd: number) => { f.win(t, wd, 0.6, 2.45, {bars: [0.5]}); f.win(t, wd, 3.75, 6.35, {bars: [0.33, 0.67]}); };
  pair(e, 2.6, 1.35); pair(n, 1.7, 1.35); pair(n, 6.6, 1.35); f4(n); pair(w, 3.0, 1.35);
  function f4(f: Side) { f.win(4.15, 1.35, 3.75, 6.35, {bars: [0.33, 0.67]}); f.door(4.15, 1.05, 2.5, 0); }
  for (const f of sides) f.build();
  const out = moved(pts, OUT), inn = moved(pts, -1.25), TOP = 10.0, lip = 7.42;
  // both ends of the roof run on into the tiles
  const F = new Front(b, R[13], R[14]), deep = OUT - (TOP - EAVE) / PITCH - 0.15, dir: P2 = [F.at(0, deep)[0] - F.at(0, 0)[0], F.at(0, deep)[1] - F.at(0, 0)[1]];
  const into = (p: P2): P2 => { const l = Math.hypot(dir[0], dir[1]), s = (dir[0] * (pts[0][0] - p[0]) + dir[1] * (pts[0][1] - p[1])) / l; return [p[0] + dir[0] / l * (s + l), p[1] + dir[1] / l * (s + l)]; };
  const oi = [into(out[0]), into(out[5])], ii = [into(inn[0]), into(inn[5])];
  const O = [oi[0], ...out.slice(1, 5), oi[1]], I = [ii[0], ...inn.slice(1, 5), ii[1]];
  const cen = mid(mid(pts[1], pts[4]), mid(pts[0], pts[5]));
  for (let i = 0; i < 5; i++) {
    const m = mid(O[i], O[i + 1]);
    sheet(b, [v(O[i], lip), v(O[i + 1], lip), v(I[i + 1], TOP), v(I[i], TOP)], 'copper', [m[0] - cen[0], 1, m[1] - cen[1]]);
    // standing seams
    const L = Math.hypot(O[i + 1][0] - O[i][0], O[i + 1][1] - O[i][1]), k = Math.max(1, Math.round(L / 0.95));
    for (let j = i ? 0 : 1; j < k; j++) { const s = j / k, p = (a: P2, z: P2, y: number): P3 => [a[0] + (z[0] - a[0]) * s, y, a[1] + (z[1] - a[1]) * s]; const lo = p(O[i], O[i + 1], lip), hi = p(I[i], I[i + 1], TOP); seam(b, lo, hi); }
  }
  sheet(b, I.map(p => v(p, TOP)), 'copper', UP);
  // rooflights on the north and east faces
  for (const [i, s0, s1] of [[2, 0.2, 0.33], [2, 0.36, 0.49], [2, 0.62, 0.75], [0, 0.52, 0.66], [0, 0.7, 0.84]] as const) {
    const at = (s: number, h: number, g: number): P3 => { const lo: P2 = [O[i][0] + (O[i + 1][0] - O[i][0]) * s, O[i][1] + (O[i + 1][1] - O[i][1]) * s], hi: P2 = [I[i][0] + (I[i + 1][0] - I[i][0]) * s, I[i][1] + (I[i + 1][1] - I[i][1]) * s], m = mid(O[i], O[i + 1]), l = Math.hypot(m[0] - cen[0], m[1] - cen[1]); return [lo[0] + (hi[0] - lo[0]) * h + (m[0] - cen[0]) / l * g, lip + (TOP - lip) * h + g * 0.6, lo[1] + (hi[1] - lo[1]) * h + (m[1] - cen[1]) / l * g]; };
    const m = mid(O[i], O[i + 1]), up: P3 = [m[0] - cen[0], 1, m[1] - cen[1]];
    sheet(b, [at(s0, 0.3, 0.05), at(s1, 0.3, 0.05), at(s1, 0.78, 0.05), at(s0, 0.78, 0.05)], 'white', up);
    const g = 0.012; sheet(b, [at(s0 + g, 0.33, 0.1), at(s1 - g, 0.33, 0.1), at(s1 - g, 0.75, 0.1), at(s0 + g, 0.75, 0.1)], 'glass', up);
  }
}
function seam(b: BuildingTools, p: P3, q: P3) {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n: P2 = [-(q[2] - p[2]) / l * 0.03, (q[0] - p[0]) / l * 0.03], s = (a: P3, k: number, y: number): P3 => [a[0] + n[0] * k, a[1] + y, a[2] + n[1] * k];
  sheet(b, [s(p, -1, 0.09), s(q, -1, 0.09), s(q, 1, 0.09), s(p, 1, 0.09)], 'copper', UP);
  for (const k of [-1, 1]) sheet(b, [s(p, k, 0.09), s(q, k, 0.09), s(q, k, -0.02), s(p, k, -0.02)], 'copper', [n[0] * k, 0.001, n[1] * k]);
}

/** The wing along the water: yard side, its narrow end, the water side. */
function wing(b: BuildingTools) {
  {
    const f = new Side(b, R[24], R[25]), bars = {bars: [0.33, 0.67]};
    for (const [t, w] of [[1.1, 1.3], [4.9, 1.3], [8.8, 1.3], [12.3, 0.8], [15.05, 1.35]]) f.win(t, w, 3.5, 5.4, w < 1 ? {bars: [0.33, 0.67], lights: 1} : bars);
    for (const [t, w] of [[7.65, 1.25], [12.3, 0.78], [15.4, 1.25]]) f.win(t, w, 0.55, 2.35, {bars: [0.5], lights: w < 1 ? 1 : 2});
    f.door(1.15, 1.15, 2.4, 0, false);
    f.build();
    f.box(13.45, 14.1, 1.2, WALL, 0, 0.42, 'brick'); // flue
    for (const t of [2.05, 14.25, 18.75]) f.pipe(t);
    for (const t of [1.6, 5.95, 16.15]) f.dormer(t, {w: 1.1, h: 1.25, gable: true});
    // the hoist door breaks through the cornice
    const t = 10.6, o = 0.5, inner: Hole = {t, w: 1.05, y0: 5.9, y1: 8.3};
    f.wall(rect(t - 0.68, t + 0.68, 5.75, 8.45), [inner], 'stone', o, 0.12); f.patch(t - 0.53, t + 0.53, 5.9, 6.85, o - 0.1, 'green'); f.glaze({t, w: 1.05, y0: 6.85, y1: 8.3}, {frame: 'frame', glass: 'glass', depth: 0.1, lights: 2, transoms: [7.55], bar: 0.06}, o);
    f.patch(t - 0.6, t + 0.6, 5.8, 8.4, 0.02, 'brick');
    const back = OUT - (8.45 - EAVE) / PITCH - 0.1;
    f.rim(rect(t - 0.68, t + 0.68, 5.75, 8.45), back, o, 'stone');
    f.prism([[t - 0.85, 8.45], [t + 0.85, 8.45], [t + 0.85, 8.53], [t, 8.98], [t - 0.85, 8.53]], OUT - (8.98 - EAVE) / PITCH - 0.1, o + 0.15, 'stone'); f.box(t - 0.09, t + 0.09, 8.6, 8.78, o, o + 0.75, 'stone');
  }
  {
    const f = new Side(b, R[25], R[26]);
    for (const [y0, y1] of [[3.5, 5.7], [0.55, 2.35]]) f.win(3.2, 1.75, y0, y1, {bars: [0.5], lights: 3});
    f.build();
  }
  {
    const f = new Side(b, R[26], R[30]);
    for (const t of [8.7, 10.6, 12.5, 14.4, 16.3]) { f.win(t, 1.1, 3.5, 5.4, {bars: [0.33, 0.67]}); f.win(t, 1.1, 0.6, 2.3, {bars: [0.5]}); }
    f.win(6.4, 0.95, 3.6, 5.3, {bars: [0.5], lights: 1}); for (const t of [3.0, 4.6]) f.win(t, 1.0, 0.6, 2.3, {bars: [0.5]});
    for (const t of [18.9, 21.0]) for (const [y0, y1] of [[3.4, 5.6], [0.7, 2.5]]) f.niche({t, w: 1.35, y0, y1}, 0.13);
    for (const t of [23.6, 26.4]) { f.win(t, 1.6, 3.1, 5.7, {bars: [0.33, 0.67], lights: 3}); f.win(t, 1.3, 0.4, 1.8, {bars: [0.5]}); }
    f.build();
    for (const t of [0.4, 22.2]) f.pipe(t);
    for (const t of [2.6, 7.3, 12.3, 18.2]) f.dormer(t, {w: 1.0, h: 1.25, gable: true});
  }
}

/** The one roof over the whole bent range: a hip at the water, mitres at both bends. */
function tiles(b: BuildingTools) {
  const eave = moved(PATH, OUT).map(p => v(p, EAVE)), n = PATH.length, ix = (p: P2) => PATH.indexOf(p);
  const half = HALF + OUT, wingW = Math.hypot(R[26][0] - R[25][0], R[26][1] - R[25][1]), end = new Front(b, R[25], R[26]);
  const hip = v(end.at(wingW / 2, OUT - half), RIDGE), west = v(mid(R[30], R[24]), RIDGE), bend = v(mid(R[4], mid(R[12], R[13])), RIDGE), stop = v(mid(BS, YN), RIDGE);
  const e = (p: P2) => eave[ix(p)];
  const s = (...p: P3[]) => sheet(b, p, 'slate', UP);
  s(e(R[25]), e(R[26]), hip);
  s(e(R[26]), e(R[30]), west, hip); s(e(R[30]), e(R[4]), bend, west); s(e(R[4]), eave[n - 1], stop, bend);
  s(eave[0], e(R[12]), bend, stop); s(e(R[12]), e(R[13]), bend);
  // the long yard slope passes behind both pavilions
  const yardEave = [e(R[13]), e(R[14]), e(R[19]), e(R[20]), e(R[23]), e(R[24])];
  for (let i = 0; i + 1 < yardEave.length; i++) s(yardEave[i], yardEave[i + 1], i < 3 ? bend : west);
  s(yardEave[3], bend, west);
  s(e(R[24]), e(R[25]), hip, west);
  for (const [p, q] of [[hip, west], [west, bend], [bend, stop], [e(R[25]), hip], [e(R[26]), hip], [e(R[30]), west], [e(R[24]), west], [e(R[4]), bend]]) lead(b, p, q);
}

/** The modern block with the porter's lodge that closes the north end. */
function block(b: BuildingTools) {
  const C: Col = 'greyBrick', HIGH = 12.3, LOW = 10.7, OVER = 2.35;
  const p0 = BS, p1 = NORTH[1], step: P2 = R[7], q0 = R[8], q1 = R[10], q2 = R[11];
  // street side, with two large windows one above the other
  const st = new Side(b, p0, p1);
  st.win(9.4, 2.1, 2.9, 5.7, {bars: [], lights: 1, frame: 0.12}); st.win(9.4, 2.1, 7.9, 9.3, {bars: [], lights: 1, frame: 0.12});
  st.build(C, rect(0, st.len, FOOT, HIGH));
  // lodge front: grey panels and the lodge window under a plain brick wall
  const lo = new Side(b, p1, step), S = 3.95;
  const panes: Hole[] = [{t: 3.82, w: 1.12, y0: 0.12, y1: 1.95}, {t: 5.02, w: 1.0, y0: 0.12, y1: 1.95}];
  lo.wall(rect(0, lo.len, FOOT, HIGH), panes, C, 0, 0.12);
  for (const h of panes) lo.glaze(h, {frame: 'frame', glass: 'glass', depth: 0.12, lights: 1, bar: 0.05});
  lo.box(0, 3.18, FOOT, S, 0, 0.1, 'concrete'); lo.box(3.18, lo.len, 2.0, S, 0, 0.1, 'concrete');
  for (const [t0, t1, y0, y1] of [[0.25, 1.75, 0.05, 3.8], [1.9, 3.1, 0.05, 3.8], [3.25, 4.4, 2.1, 3.8], [4.5, 5.6, 2.1, 3.8]]) lo.box(t0, t1, y0, y1, 0.1, 0.19, 'blue');
  // the rest overhangs a set-back ground floor
  const ov = new Side(b, step, q0), IN = 1.3;
  ov.build(C, rect(0, ov.len, OVER, LOW));
  ov.quad([0, OVER, -IN], [ov.len - 0.4, OVER, -IN], [ov.len - 0.4, OVER, 0], [0, OVER, 0], 'concrete');
  const g0 = ov.at(0, -IN), g1 = ov.at(ov.len - 0.4, -IN), g2 = ov.at(ov.len - 0.4, 0), gr = new Side(b, g0, g1);
  gr.win(2.2, 1.3, 1.25, 1.95, {lights: 2, bars: [], frame: 0.08});
  gr.build(C, rect(0, gr.len, FOOT, OVER)); gr.box(5.0, 9.1, 1.1, 1.9, 0, 0.1, 'blue');
  new Front(b, g1, g2).patch(0, IN, FOOT, OVER, 0, C); new Front(b, g2, q0).patch(0, 0.4, FOOT, OVER, 0, C); new Front(b, step, g0).patch(0, IN, FOOT, OVER, 0, C);
  // north end and yard side
  const nn = new Side(b, q0, q1); nn.win(5.05, 1.7, 1.75, 2.35, {lights: 2, bars: [], frame: 0.06}); nn.build(C, rect(0, nn.len, FOOT, LOW));
  const ya = new Side(b, q1, q2);
  for (const t of [2.9, 5.05, 7.15]) ya.door(t, 1.55, 2.35, 0, false);
  ya.build(C, rect(0, ya.len, FOOT, LOW));
  // the high part stands clear of the low one and of the range roof
  const inn = YN, edge = new Front(b, q2, inn);
  edge.patch(0, edge.len, FOOT, LOW, 0, C);
  const back = NF.at(BLOCK_T, -5.7);
  new Front(b, step, back).patch(0, Math.hypot(step[0] - back[0], step[1] - back[1]), LOW, HIGH, 0, C);
  const cross = new Front(b, inn, p0); cross.patch(0, cross.len, FOOT, HIGH, 0, C);
  sheet(b, [v(p0, HIGH), v(p1, HIGH), v(step, HIGH), v(back, HIGH)], 'slate', UP);
  sheet(b, [v(step, LOW), v(q0, LOW), v(q1, LOW), v(q2, LOW), v(inn, LOW), v(back, LOW)], 'slate', UP);
  // copings
  const cope = (path: P2[], y: number) => cornice(b, path, [[0, y - 0.16], [0.07, y - 0.16], [0.07, y + 0.05], [-0.2, y + 0.05], [-0.2, y]], 'dark');
  cope([p0, p1, step, back], HIGH); cope([step, q0, q1, q2, inn], LOW);
}

export function buildMarinekazerne(_w: number, _d: number, b: BuildingTools) {
  street(b); north(b); yard(b); porch(b); pavilion(b); wing(b); block(b); tiles(b);
  cornice(b, PATH, [[0, WALL - 0.02], [0.05, WALL - 0.02], [0.05, 6.98], [0.13, 7.04], [0.13, 7.12], [0.38, 7.2], [0.42, 7.36], [OUT, EAVE]], 'stone');
}
