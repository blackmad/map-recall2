import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './netherlands-media-art-institute-footprints.json';
import {makeFrontKit, type Chord, type Sec} from './street-front-kit';
import {slab, put, type Frame} from './nearbar-kit';

type Colour = Parameters<BuildingTools['add']>[1];
type P2 = [number, number];

/**
 * Netherlands Media Art Institute / NIMk (Keizersgracht 264, BAG 0363100012169113, bouwjaar 1715).
 * Native east/south metres from the BAG ring (netherlands-media-art-institute-footprints.json).
 *
 * A canal house with its rear wings in one pand, 28.5 m deep and 5.6 m wide. Massing from the BAG ring and the 3DBAG
 * LoD2.2 roof surfaces:
 *  - front house x -0.9 .. 12.2: walls to the cornice at 12.8 m, a pitched roof along the plot (ridge 15.4 m) ending in a
 *    rear gable, the front 4.2 m flat at 14.1 m behind the attic;
 *  - rear wing B x -3.6 .. -0.9, 11.2 m flat (3DBAG 10.9-11.6); rear wing C x -12.7 .. -3.6, 9.3 m flat (3DBAG 9.0-9.5);
 *  - garden room D x -16.5 .. -12.7, 4.0 m flat (3DBAG 3.4-4.5).
 * Party walls (footprint adjacency in the footprints file): the whole north side against BAG 0363100012185916 (14.1 m,
 * ring within 0.3 m along the full depth) and the front house's south side against BAG 0363100012169389 (15.7 m). The
 * rear wings' south walls face a 1.4-2.3 m light well against that neighbour's rear wing, the rear walls the gardens:
 * those walls carry windows in the front's system (no panorama: inferred in the inventory).
 *
 * The Keizersgracht front (panorama TMX7316010203-003026_pano_0001_000058, 2023): three bays of white-framed sash windows
 * with dark glazing bars over four diminishing storeys, two tall ground-floor windows and a white classical door case
 * with transom on the north bay, a wall lantern, a white cornice and attic with a central window and hoist beam. Every
 * window is cut into the wall (street-front-kit: reveal, frame ring and bars inside the reveal).
 */
export function buildNetherlandsMediaArtInstitute(_w: number, _d: number, b: BuildingTools) {
  const K = makeFrontKit(b, 0);
  const ring = source.rings[0] as P2[];
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => { const a = tris.get(c) ?? []; a.push(...v); tris.set(c, a); };
  const flushTris = () => {
    for (const [c, p] of tris) if (p.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); b.add(g, c); }
    tris.clear();
  };

  const X_FRONT_FLAT = 8.0, X_B = -0.9, X_C = -3.62, X_D = -12.7;
  const H_FRONT = 12.8, H_FLAT = 14.6, RIDGE = 15.4, H_B = 11.2, H_C = 9.3, H_D = 4.0;
  /** Wall top of the ring at plan x. */
  const topAt = (x: number) => x > X_FRONT_FLAT ? H_FLAT : x > X_B ? H_FRONT : x > X_C ? H_B : x > X_D ? H_C : H_D;

  const inRing = (p: P2) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], q = ring[j]; if ((a[1] > p[1]) !== (q[1] > p[1]) && p[0] < (q[0] - a[0]) * (p[1] - a[1]) / (q[1] - a[1]) + a[0]) c = !c; } return c; };
  /** Chord a -> b oriented so its normal (-tz, tx) points out of the ring. */
  const outward = (a: P2, c: P2): Chord => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), n: P2 = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], m: P2 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    return inRing([m[0] + n[0] * 0.05, m[1] + n[1] * 0.05]) ? {a: c, b: a} : {a, b: c};
  };
  const len = (ch: Chord) => Math.hypot(ch.b[0] - ch.a[0], ch.b[1] - ch.a[1]);
  /** North edge z at plan x (the ring's long north edge). */
  const zN = (x: number) => -2.218 + (-3.978 + 2.218) * (12.215 - x) / (12.215 + 16.287);

  // sash window in the front's system: white frame, dark bars, stone sill
  const win = (S: Sec, s: number, y: number, w: number, h: number, cols = 2, rows = 3) => {
    K.opening(S, s, y, w, h, {depth: 0.14, cols, rows, frame: 'white', sash: 'dark', barW: 0.04});
    slab(b, K.faceFrame(S), s - S.s0, y - 0.1, w + 0.16, 0.1, 0.07, 'stone');
  };

  // ---- 1. Ring walls (split at the block boundaries), openings where the wall is exposed ----
  const front = outward([11.868, 3.386], [12.215, -2.218]);
  const pieces: [P2, P2][] = [];
  for (let i = 0; i < ring.length; i++) {
    let a = ring[i]; const c = ring[(i + 1) % ring.length];
    const cuts = [X_FRONT_FLAT, X_B, X_C, X_D].filter(x => (a[0] - x) * (c[0] - x) < 0).sort((p, q) => (p - a[0]) / (c[0] - a[0]) - (q - a[0]) / (c[0] - a[0]));
    for (const x of cuts) { const s = (x - a[0]) / (c[0] - a[0]), m: P2 = [x, a[1] + (c[1] - a[1]) * s]; pieces.push([a, m]); a = m; }
    pieces.push([a, c]);
  }
  for (const [a, c] of pieces) {
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 0.05) continue;
    const ch = outward(a, c), L = len(ch), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, top = topAt(mx);
    if (mx > 11.8) continue;                                                     // the Keizersgracht front: below
    const n: P2 = [-(ch.b[1] - ch.a[1]) / L, (ch.b[0] - ch.a[0]) / L];
    const S = K.sec(ch, 0, L, 0, top, 'brick');
    const facesNorth = n[1] < -0.9, facesSouth = n[1] > 0.9;
    if (facesNorth) continue;                                                    // party wall with BAG 0363100012185916
    if (facesSouth && mx > X_B) continue;                                        // party wall with BAG 0363100012169389
    // exposed: rear walls, the light-well side of the rear wings, the garden room; a stone coping on the parapet
    if (mx < X_B || n[0] < -0.9) K.coping(S, top, 0.14, 0.06, 'stone', 0, L, 0.3);
    if (mx > X_B && n[0] < -0.9) {
      // front house rear wall on the light well (3.2 m): one window per storey, as the front's storeys
      for (const [y, h] of [[0.9, 2.6], [4.35, 2.4], [7.65, 2.0], [10.45, 1.6]] as const) win(S, L / 2, y, 1.1, h, 2, h > 2.3 ? 3 : 2);
    } else if (mx > X_C && facesSouth) {
      for (const y of [1.0, 4.6, 8.3]) win(S, L / 2, y, 1.0, 1.9, 2, 2);
    } else if (mx > X_D && facesSouth && L > 4) {
      for (const y of [0.9, 4.0, 7.0]) for (const s of [L * 0.27, L * 0.73]) win(S, s, y, 1.05, 1.7, 2, 2);
    } else if (mx > X_D && L > 2.5 && Math.abs(n[0]) < 0.9 && !facesSouth) {
      for (const y of [0.9, 4.0, 7.0]) win(S, L / 2, y, 0.9, 1.6, 2, 2);         // the notch's slanted wall
    } else if (mx < X_D && L > 2.5) {
      // garden room: French doors to the garden (west) and the light well (south)
      K.opening(S, L / 2, 0.15, Math.min(1.6, L - 1.2), 2.5, {depth: 0.14, cols: 2, rows: 3, frame: 'white', sash: 'white', barW: 0.04});
    }
  }

  // ---- 2. Step walls where a block rises over the next one (west-facing) and the rear gable ----
  const step = (x: number, zs: number, y0: number, y1: number) => {
    const ch: Chord = {a: [x, zN(x)], b: [x, zs]};                 // facing west: a = north (viewer's left)
    return {S: K.sec(ch, 0, len(ch), y0, y1, 'brick'), L: len(ch)};
  };
  {
    step(-0.751, -0.618, H_B, H_FRONT);
    const c = step(X_C, -0.793, H_C, H_B);
    win(c.S, c.L / 2, H_C + 0.3, 0.9, 1.2, 2, 2);
    const d = step(X_D, -0.694, H_D, H_C);
    for (const y of [4.6, 7.0]) win(d.S, d.L / 2, y, 1.0, 1.7, 2, 2);
  }
  K.flush();

  // rear gable of the front house over the light well: brick gable with an attic window cut through it
  {
    const a: P2 = [-0.75, zN(-0.75)], c: P2 = [-0.949, 2.595];
    const f: Frame = frameOf(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const s = new T.Shape([new T.Vector2(0, H_FRONT), new T.Vector2(L, H_FRONT), new T.Vector2(L / 2, RIDGE)].map(p => new T.Vector2(-p.x + L / 2, p.y)));
    const hole = new T.Path([new T.Vector2(-0.45, H_FRONT + 0.35), new T.Vector2(-0.45, H_FRONT + 1.45), new T.Vector2(0.45, H_FRONT + 1.45), new T.Vector2(0.45, H_FRONT + 0.35)]);
    s.holes.push(hole);
    put(b, f, new T.ExtrudeGeometry(s, {depth: 0.35, bevelEnabled: false}).translate(0, 0, -0.35), L / 2, 0, 0, 'brick');
    put(b, f, new T.PlaneGeometry(0.9, 1.1), L / 2, H_FRONT + 0.9, -0.3, 'glass');
    for (const dy of [0.35, 1.4]) slab(b, f, L / 2, H_FRONT + dy, 0.9, 0.05, 0.08, 'white', -0.3);
    slab(b, f, L / 2, H_FRONT + 0.4, 0.05, 1.0, 0.08, 'white', -0.3);
    // white barge boards along the raking edges
    for (const sd of [-1, 1]) {
      const g = new T.BoxGeometry(Math.hypot(L / 2, RIDGE - H_FRONT) + 0.2, 0.16, 0.12).rotateZ(sd * Math.atan2(RIDGE - H_FRONT, L / 2)).translate(0, 0, 0.06);
      put(b, f, g, L / 2 - sd * L / 4, (H_FRONT + RIDGE) / 2 + 0.06, 0, 'white');
    }
  }

  // ---- 3. Roofs: pitched front-house roof (rear gable west, short gable east over the flat), flat rear wings ----
  const UP = new T.Vector3(0, 1, 0);
  const wtri = (p: number[], q: number[], r: number[], c: Colour, dir: T.Vector3) => {
    const P = new T.Vector3(...p), Q = new T.Vector3(...q), R = new T.Vector3(...r), n = Q.clone().sub(P).cross(R.clone().sub(P));
    if (n.lengthSq() < 1e-10) return;
    if (n.dot(dir) >= 0) push(c, ...p, ...q, ...r); else push(c, ...p, ...r, ...q);
  };
  const zS = (x: number) => 3.386 + (2.595 - 3.386) * (11.868 - x) / (11.868 + 0.949);   // the front house's south edge
  {
    const x0 = -0.38, x1 = X_FRONT_FLAT, zc = (x: number) => (zN(x) + zS(x)) / 2;
    const nw = [x0, H_FRONT, zN(x0)], sw = [x0, H_FRONT, zS(x0)], ne = [x1, H_FRONT, zN(x1)], se = [x1, H_FRONT, zS(x1)];
    const rw = [x0, RIDGE, zc(x0)], re = [x1, RIDGE, zc(x1)];
    const N = new T.Vector3(0, 1, -1), S = new T.Vector3(0, 1, 1);
    wtri(nw, ne, re, 'slate', N); wtri(nw, re, rw, 'slate', N);
    wtri(sw, se, re, 'slate', S); wtri(sw, re, rw, 'slate', S);
    // the short east gable over the flat front roof (its lower part stands inside the front block)
    wtri(ne, re, se, 'brick', new T.Vector3(1, 0, 0));
    // underside at the cornice line closes the roof solid
    wtri(nw, ne, se, 'slate', new T.Vector3(0, -1, 0)); wtri(nw, se, sw, 'slate', new T.Vector3(0, -1, 0));
    wtri(nw, sw, rw, 'slate', new T.Vector3(-1, 0, 0));
  }
  // flat roofs: clip the ring to each block's x range
  const clip = (poly: P2[], f: (p: P2) => number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
      if (fp <= 0) out.push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
    }
    return out;
  };
  const flat = (x0: number, x1: number, y: number, c: Colour, zMax = 99) => {
    const poly = clip(clip(clip(ring, p => x0 - p[0]), p => p[0] - x1), p => p[1] - zMax);
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), [])) wtri([poly[i][0], y, poly[i][1]], [poly[j][0], y, poly[j][1]], [poly[k][0], y, poly[k][1]], c, UP);
  };
  flat(X_FRONT_FLAT, 12.3, H_FLAT, 'slate');
  flat(X_C, -0.751, H_B, 'slate', -0.618);
  flat(X_D, X_C, H_C, 'slate');
  flat(-17, X_D, H_D, 'slate');
  flushTris();
  // ---- 4. The Keizersgracht front ----
  const L = len(front);
  const F = K.sec(front, 0, L, 0, H_FLAT, 'brick');
  const bays = [1.24, 2.80, 4.36];
  // ground floor: two tall windows (south and middle bay)
  for (const s of bays.slice(0, 2)) win(F, s, 0.65, 1.12, 2.95, 3, 5);
  // door case on the north bay: door leaf and transom cut into the wall
  K.opening(F, 4.36, 0.05, 0.92, 2.4, {depth: 0.2, frame: 'white', back: 'green', edge: 0.05, cols: 1, rows: 2, sash: 'green'});
  K.opening(F, 4.36, 2.55, 0.92, 0.95, {depth: 0.16, frame: 'white', cols: 1, rows: 1});
  // upper storeys diminish upwards (four storeys, three bays)
  for (const s of bays) {
    win(F, s, 4.35, 1.12, 2.65, 3, 4);
    win(F, s, 7.65, 1.12, 2.15, 3, 4);
    win(F, s, 10.45, 1.12, 1.65, 3, 3);
  }
  // attic over the cornice: a central window
  win(F, L / 2, 13.05, 1.0, 1.05, 2, 2);
  K.flush();
  const ff = K.faceFrame(F);
  // white door case: pilasters, frieze between door and transom, cornice hood
  for (const sd of [-1, 1]) slab(b, ff, 4.36 + sd * 0.6, 0, 0.2, 3.6, 0.14, 'white');
  slab(b, ff, 4.36, 2.42, 0.96, 0.13, 0.1, 'white');
  slab(b, ff, 4.36, 3.58, 1.5, 0.28, 0.3, 'white');
  // wall lantern between the ground-floor windows
  slab(b, ff, 2.02, 2.2, 0.05, 0.4, 0.3, 'dark');
  b.add(new T.BoxGeometry(0.24, 0.48, 0.24).translate(0, 0.24, 0), 'bronze', ...(() => { const p = [ff.origin[0] + ff.tangent[0] * 2.02 + ff.n[0] * 0.42, ff.origin[1] + ff.tangent[1] * 2.02 + ff.n[1] * 0.42]; return [p[0], 2.45, p[1]] as const; })());
  // white cornice under the attic, white top cornice, hoist beam
  slab(b, ff, L / 2, 12.6, L, 0.25, 0.36, 'white');
  slab(b, ff, L / 2, H_FLAT - 0.28, L, 0.28, 0.36, 'white');
  slab(b, ff, L / 2, 14.12, 0.14, 0.16, 0.9, 'white');
  // stone plinth
  slab(b, ff, L / 2, 0, L, 0.5, 0.06, 'stone');

  function frameOf(a: P2, c: P2): Frame {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: P2 = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    return {origin: a, tangent: t, n: [-t[1], t[0]]};
  }
}
