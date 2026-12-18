import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './onze-lieve-vrouwekerk-footprints.json';
import {archOpeningWall, archOutline, springing, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';

type Colour = Parameters<BuildingTools['add']>[1];
type V2 = [number, number];

/**
 * Onze-Lieve-Vrouwekerk / Church of Our Lady (Keizersgracht 220, Theo Molkenboer, 1852–1854, RM 2535).
 * Native east/south metres from BAG pand 0363100012169365 (onze-lieve-vrouwekerk-footprints.json).
 *
 * A neo-Gothic cross basilica "aan drie kanten ingebouwd" (nl.wikipedia, CC BY-SA 4.0): only the Keizersgracht front
 * (w04-90) has a street panorama. The body is authored in a church frame (u east along the axis, 0 on the central bay's
 * front plane; v south across it) and read from the BAG ring and the 3DBAG LoD2.2 roof surfaces:
 *  - nave and choir v -4.5..4.5 from the front to the flat west end (u -42.4), eaves 21.0, ridge 26.9, hipped at the
 *    west end (3DBAG hip planes at x -24..-28.5);
 *  - transept u -30.18..-22.37 (the ring's south notch, 7.8 m: brief wall w03-184) with its ridge at 26.9 across the axis;
 *  - lean-to aisles from 11.5 at the outer walls to 14.0 on the nave (3DBAG 10.4 -> 13.4 m planes);
 *  - a 5.9 m flat-roofed sacristy wing in the south-west angle (3DBAG plane at 5.8 m; brief wall w02-183).
 * Party walls (footprint adjacency in the footprints file): the whole north side against BAG 0363100012169366
 * (14.2 m) and the south aisle (u > -21.3) against the former Redemptorist convent, BAG 0363100012169022 (16.3 m). Every
 * wall standing above or beyond a neighbour carries the system of the photographed front: pointed two-light windows cut
 * into the brick with stone reveals, a mullion and a roundel in the head, stone hood moulds and sills, stepped buttresses
 * with stone weatherings and a stone eaves band. Those walls have no panorama and are labelled inferred in the inventory.
 */
export function buildOnzeLieveVrouwekerk(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;

  // Central bay east wall (e39): (13.572, 5.074) -> (14.01, -1.297), len = 6.386 m, outBearing = 93.9 deg
  const pS: [number, number] = [13.572, 5.074];
  const pN: [number, number] = [14.01, -1.297];
  const mx = (pS[0] + pN[0]) / 2, mz = (pS[1] + pN[1]) / 2; // (13.791, 1.8885)
  const fdx = pN[0] - pS[0], fdz = pN[1] - pS[1], fLen = Math.hypot(fdx, fdz);
  // u runs south -> north along the east front; u = 0 is the exact nave centreline
  const ux = fdx / fLen, uz = fdz / fLen; // (0.0686, -0.9976)
  // Outward normal facing east (Keizersgracht)
  const nx = -uz, nz = ux; // (0.9976, 0.0686)
  const angleE = Math.atan2(nx, nz);

  // Convert (u along front S->N, out eastward from central bay wall) to native (x, z)
  const ptE = (u: number, out = 0): [number, number] => [mx + ux * u + nx * out, mz + uz * u + nz * out];

  // ---- Church frame: (u east along the axis, v south). u = the front's `out`, v = -(the front's u). ----
  const N = (u: number, v: number): V2 => ptE(-v, u);
  const L = (p: V2): V2 => { const dx = p[0] - mx, dz = p[1] - mz; return [dx * nx + dz * nz, -(dx * ux + dz * uz)]; };
  const P3 = (u: number, y: number, v: number): T.Vector3 => { const p = N(u, v); return new T.Vector3(p[0], y, p[1]); };

  const AISLE_EAVE = 11.5, LEAN_TOP = 14.0, NAVE_V = 4.5, EAVE = 21.0, RIDGE = 26.9;
  const FRONT_U = 0, WEST_U = -42.4;
  const TR = {u0: -30.18, u1: -22.37, vN: -8.75, vS: 8.5};
  const TRC = (TR.u0 + TR.u1) / 2, TRH = (TR.u1 - TR.u0) / 2;
  const ANNEX_TOP = 5.9;
  /** Lean-to aisle roof height at |v| (11.5 at the outer walls, 14.0 on the nave walls). */
  const lean = (v: number) => Math.abs(v) >= 9.4 ? AISLE_EAVE : LEAN_TOP - (Math.abs(v) - NAVE_V) * (LEAN_TOP - AISLE_EAVE) / (9.4 - NAVE_V);

  // ---- mesh accumulation in wall frames ----
  type Frame = {o: V2; t: V2; n: V2; len: number};
  const tris = new Map<Colour, number[]>();
  const push = (c: Colour, ...v: number[]) => { const a = tris.get(c) ?? []; a.push(...v); tris.set(c, a); };
  const W3 = (f: Frame, t: number, y: number, o: number): [number, number, number] => [f.o[0] + f.t[0] * t + f.n[0] * o, y, f.o[1] + f.t[1] * t + f.n[1] * o];
  const triF = (f: Frame, t: Tri, c: Colour) => { for (const p of t.pts) push(c, ...W3(f, p[0], p[1], p[2])); };
  /** World triangle wound to face `dir`. */
  const wtri = (p: T.Vector3, q: T.Vector3, r: T.Vector3, c: Colour, dir: T.Vector3) => {
    const n = new T.Vector3().subVectors(q, p).cross(new T.Vector3().subVectors(r, p));
    if (n.lengthSq() < 1e-10) return;
    if (n.dot(dir) >= 0) push(c, p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z); else push(c, p.x, p.y, p.z, r.x, r.y, r.z, q.x, q.y, q.z);
  };
  const flush = () => {
    for (const [c, pos] of tris) {
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      add(g, c);
    }
    tris.clear();
  };
  /** Wall frame between church-frame points a and c; t runs a -> c, the viewer's left to right seen from outside. */
  const frame = (a: V2, c: V2): Frame => {
    const p = N(a[0], a[1]), q = N(c[0], c[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const t: V2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    return {o: p, t, n: [-t[1], t[0]], len};
  };
  const place = (g: T.BufferGeometry, f: Frame, t: number, y: number, out: number) => {
    const M = new T.Matrix4().makeBasis(new T.Vector3(f.t[0], 0, f.t[1]), new T.Vector3(0, 1, 0), new T.Vector3(f.n[0], 0, f.n[1]));
    M.setPosition(f.o[0] + f.t[0] * t + f.n[0] * out, y, f.o[1] + f.t[1] * t + f.n[1] * out);
    g.applyMatrix4(M);
    return g;
  };
  /** Box on a wall frame: centred at t, bottom y, from `out - sink` to `out + d` off the wall. */
  const slab = (f: Frame, t: number, y: number, w: number, h: number, d: number, c: Colour, out = 0, sink = 0.08) => {
    add(place(new T.BoxGeometry(w, h, d + sink).translate(0, h / 2, (d + sink) / 2 - sink), f, t, y, out), c);
  };
  /** A wall-local shape extruded out of the wall by d (its back `sink` behind the plane). */
  const relief = (f: Frame, s: T.Shape, d: number, c: Colour, out = 0, sink = 0.05) => {
    add(place(new T.ExtrudeGeometry(s, {depth: d + sink, bevelEnabled: false, curveSegments: 8}).translate(0, 0, -sink), f, 0, 0, out), c);
  };

  type Win = {t: number; y0: number; y1: number; w: number; lights?: number; door?: boolean};
  /** Pointed opening cut through the wall: equilateral-ish two-centred head (arch 0.8). */
  const cutOf = (o: Win): ArchOpening => ({t0: o.t - o.w / 2, t1: o.t + o.w / 2, y0: o.y0, y1: o.y1, depth: o.door ? 0.45 : 0.38, arch: 0.8, segments: 6});
  /**
   * Wall from y0 to y1 with pointed windows cut in (stone reveals, glass or door leaf at the back), then the tracery
   * inside the reveal (mullions and a roundel in the head, recessed behind the wall face), a stone hood mould and sill.
   */
  const wall = (a: V2, c: V2, y0: number, y1: number, wins: Win[] = [], col: Colour = 'brick') => {
    const f = frame(a, c);
    const cuts = wins.map(cutOf);
    const w = archOpeningWall(f.len, y0, y1, cuts);
    for (const t of w.face) triF(f, t, col);
    w.reveals.forEach(ts => ts.forEach(t => triF(f, t, 'stone')));
    w.backs.forEach((ts, k) => ts.forEach(t => triF(f, t, wins[k].door ? 'red' : 'glass')));
    flush();
    wins.forEach((o, k) => {
      const cut = cuts[k], ys = springing(cut), back = -cut.depth;
      // hood mould: the band between the opening's outline and one 0.16 m larger, 0.1 m proud
      const outer = archOutline({...cut, t0: cut.t0 - 0.16, t1: cut.t1 + 0.16, y1: cut.y1 + 0.2});
      const inner = archOutline(cut);
      const band = [outer[1], ...outer.slice(2), outer[0], inner[0], ...inner.slice(2).reverse(), inner[1]].map(p => new T.Vector2(p[0], p[1]));
      // stop the band at the springing line (a hood, not a frame down to the sill)
      const hood = band.filter(p => p.y >= ys - 0.6);
      if (hood.length >= 3) relief(f, new T.Shape(hood), 0.1, 'stone');
      if (o.door) return;
      slab(f, o.t, o.y0 - 0.18, o.w + 0.36, 0.18, 0.14, 'stone');
      // tracery in the reveal, 6 cm in front of the glass: mullions up to the springing, a roundel in the head
      const lights = o.lights ?? 2;
      for (let i = 1; i < lights; i++) {
        const tm = cut.t0 + (cut.t1 - cut.t0) * i / lights;
        add(place(new T.BoxGeometry(0.12, ys - o.y0, 0.14).translate(0, (ys - o.y0) / 2, 0), f, tm, o.y0, back + 0.13), 'stone');
      }
      if (lights > 1 && o.y1 - ys > 0.9) {
        const r = Math.min((cut.t1 - cut.t0) * 0.27, (o.y1 - ys) * 0.4);
        const ring = new T.TorusGeometry(r, 0.06, 4, 12);
        add(place(ring, f, o.t, ys + r * 1.05, back + 0.13), 'stone');
        // the two lights' cusped heads: a small pointed arch over each light at the springing
        for (let i = 0; i < lights; i++) {
          const ta = cut.t0 + (cut.t1 - cut.t0) * i / lights, tb = cut.t0 + (cut.t1 - cut.t0) * (i + 1) / lights, wl = tb - ta;
          const s = new T.Shape([new T.Vector2(ta, ys - 0.05), new T.Vector2(ta + 0.08, ys - 0.05), new T.Vector2((ta + tb) / 2, ys + wl * 0.55), new T.Vector2(tb - 0.08, ys - 0.05), new T.Vector2(tb, ys - 0.05), new T.Vector2((ta + tb) / 2, ys + wl * 0.7)]);
          add(place(new T.ExtrudeGeometry(s, {depth: 0.1, bevelEnabled: false}), f, 0, 0, back + 0.08), 'stone');
        }
      }
    });
    return f;
  };
  /** Plain wall quad (party walls and short returns), optionally with a sloped top (yA at a, yB at c). */
  const plain = (a: V2, c: V2, y0: number, yA: number, yB = yA, col: Colour = 'brick') => {
    const f = frame(a, c);
    if (f.len < 0.02) return f;
    const p = W3(f, 0, y0, 0), q = W3(f, f.len, y0, 0), r = W3(f, f.len, yB, 0), s = W3(f, 0, yA, 0);
    push(col, ...p, ...q, ...r, ...p, ...r, ...s);
    return f;
  };
  /** Stepped buttress on a wall frame at t, from y0 to y1, w wide, projecting d, with stone weatherings. */
  const buttress = (f: Frame, t: number, y0: number, y1: number, w: number, d: number, pinnacle = 0) => {
    const steps = y1 - y0 > 8 ? 2 : 1, h = (y1 - y0) / steps;
    for (let i = 0; i < steps; i++) {
      const dd = d * (1 - i * 0.4), yb = y0 + i * h;
      slab(f, t, yb, w, h, dd, 'brick');
      // sloped stone weathering on each set-off
      const s = new T.Shape([new T.Vector2(-0.1, 0), new T.Vector2(dd + 0.08, 0), new T.Vector2(-0.1, 0.55)]);
      const g = new T.ExtrudeGeometry(s, {depth: w + 0.24, bevelEnabled: false});
      g.rotateY(-Math.PI / 2).translate((w + 0.24) / 2, 0, 0);
      add(place(g, f, t, yb + h - 0.1, 0), 'stone');
    }
    if (pinnacle > 0) {
      const p = W3(f, t, 0, d * 0.4);
      add(new T.CylinderGeometry(w * 0.32, w * 0.36, pinnacle * 0.45, 8).translate(0, y1 + 0.5 + pinnacle * 0.225, 0), 'stone', p[0], 0, p[2]);
      add(new T.ConeGeometry(w * 0.36, pinnacle * 0.55, 8).translate(0, y1 + 0.5 + pinnacle * 0.45 + pinnacle * 0.275, 0), 'stone', p[0], 0, p[2]);
    }
  };
  /** Stone band along a wall frame from t0 to t1 at y (h tall, d proud). */
  const band = (f: Frame, t0: number, t1: number, y: number, h: number, d: number) => slab(f, (t0 + t1) / 2, y, t1 - t0, h, d, 'stone');
  /** Window bays: `n` equal bays between t0 and t1, a window centred in each. */
  const bays = (t0: number, t1: number, n: number, mk: (t: number, bay: number) => Win): Win[] => {
    const bay = (t1 - t0) / n;
    return Array.from({length: n}, (_, i) => mk(t0 + bay * (i + 0.5), bay));
  };
  /** Gable wall on a frame from eaves y0 to apex, extruded `th` into the building, with an optional round window cut through. */
  const gable = (f: Frame, y0: number, apex: number, rose: number) => {
    // a parapet gable: it rises `PAR` above the roof slopes, which stop behind it
    const PAR = 0.45, half = f.len / 2;
    const s = new T.Shape([new T.Vector2(0, y0), new T.Vector2(f.len, y0), new T.Vector2(f.len, y0 + PAR), new T.Vector2(half, apex + PAR), new T.Vector2(0, y0 + PAR)]);
    const cy = y0 + (apex - y0) * 0.36;
    if (rose > 0) { const h = new T.Path(); h.absarc(half, cy, rose, 0, Math.PI * 2, true); s.holes.push(h); }
    add(place(new T.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false, curveSegments: 16}).translate(0, 0, -0.6), f, 0, 0, 0), 'brick');
    // raking stone coping on the parapet and a stone apex cross on a block
    const k = new T.Shape([new T.Vector2(-0.12, y0 + PAR - 0.25), new T.Vector2(0.3, y0 + PAR - 0.25), new T.Vector2(half, apex + PAR - 0.3), new T.Vector2(f.len - 0.3, y0 + PAR - 0.25), new T.Vector2(f.len + 0.12, y0 + PAR - 0.25), new T.Vector2(half, apex + PAR + 0.2)]);
    relief(f, k, 0.12, 'stone', 0, 0.3);
    slab(f, half, apex + PAR, 0.5, 0.5, 0.0, 'stone', 0.05, 0.55);
    slab(f, half, apex + PAR + 0.5, 0.14, 1.4, 0.0, 'stone', -0.2, 0.14);
    slab(f, half, apex + PAR + 1.25, 0.75, 0.14, 0.0, 'stone', -0.2, 0.14);
    if (rose > 0) {
      // glass disc at the back of the round reveal, the wheel's ring and spokes in front of it, a stone hood ring on the face
      const disc = new T.CircleGeometry(rose, 16);
      add(place(disc, f, half, cy, -0.5), 'glass');
      add(place(new T.TorusGeometry(rose * 0.45, 0.05, 4, 12), f, half, cy, -0.4), 'stone');
      for (let i = 0; i < 4; i++) add(place(new T.BoxGeometry(rose * 2 - 0.05, 0.08, 0.1).rotateZ(i * Math.PI / 4), f, half, cy, -0.4), 'stone');
      const ring = new T.Shape(); ring.absarc(0, 0, rose + 0.2, 0, Math.PI * 2, false);
      const hole = new T.Path(); hole.absarc(0, 0, rose, 0, Math.PI * 2, true); ring.holes.push(hole);
      add(place(new T.ExtrudeGeometry(ring, {depth: 0.15, bevelEnabled: false, curveSegments: 16}).translate(0, 0, -0.05), f, half, cy, 0), 'stone');
    }
  };

  // ---- 1. Ground walls along the BAG ring (aisles, sacristy wing, front returns) ----
  const ringL = (source.rings[0] as V2[]).map(L);
  // The ring's 0.5 m jog at the choir's north-west corner (v -1.23) is squared to the nave line (v -4.5), so the choir's
  // west wall runs straight across the nave width; the aisle's west wall keeps its BAG line 0.55 m further out.
  const jog = ringL.findIndex(p => p[0] < -42.8 && Math.abs(p[1] + 1.23) < 0.05);
  ringL.splice(jog, 2, [-42.95, -NAVE_V], [WEST_U, -NAVE_V], [WEST_U, NAVE_V]);
  const area = ringL.reduce((s, p, i) => { const q = ringL[(i + 1) % ringL.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const ring = area > 0 ? ringL : [...ringL].reverse();
  const inRing = (p: V2) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], q = ring[j]; if ((a[1] > p[1]) !== (q[1] > p[1]) && p[0] < (q[0] - a[0]) * (p[1] - a[1]) / (q[1] - a[1]) + a[0]) c = !c; } return c; };
  // split edges where they cross the nave lines, so each piece has one kind
  const edges: [V2, V2][] = [];
  for (let i = 0; i < ring.length; i++) {
    let a = ring[i]; const c = ring[(i + 1) % ring.length];
    for (const vl of [-NAVE_V, NAVE_V]) if ((a[1] - vl) * (c[1] - vl) < -1e-6) {
      const s = (vl - a[1]) / (c[1] - a[1]), m: V2 = [a[0] + (c[0] - a[0]) * s, vl];
      edges.push([a, m]); a = m;
    }
    edges.push([a, c]);
  }
  const annexWins: Record<string, Win[]> = {};
  for (const [a0, c0] of edges) {
    // orient so the frame's normal points out of the ring
    const mid: V2 = [(a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2], dl = Math.hypot(c0[0] - a0[0], c0[1] - a0[1]);
    if (dl < 0.02) continue;
    const tl: V2 = [(c0[0] - a0[0]) / dl, (c0[1] - a0[1]) / dl], nl: V2 = [-tl[1], tl[0]];
    const [a, c] = inRing([mid[0] + nl[0] * 0.05, mid[1] + nl[1] * 0.05]) ? [c0, a0] : [a0, c0];
    const um = mid[0], vm = mid[1];
    if (um > -0.7 && Math.abs(vm) < NAVE_V) { plain(a, c, 0, AISLE_EAVE); continue; }               // front returns (front ornament)
    if (um < WEST_U + 0.3 && Math.abs(vm) < NAVE_V) continue;                                        // choir west end: own wall
    if (Math.abs(vm - 8.5) < 0.2 && um > TR.u0 - 0.1 && um < TR.u1 + 0.1 && dl > 5) continue;        // transept south end: own wall
    if (um < TR.u0 + 0.01 && vm > NAVE_V) {                                                          // sacristy wing (5.9 m)
      if (dl > 6) {
        // brief w02-183 (south, 11.1 m) and the wing's west return: three pointed windows, a door on the west
        const f = frame(a, c);
        const wins = vm > 10 ? bays(0, f.len, 3, t => ({t, y0: 1.6, y1: 4.9, w: 1.3, lights: 1})) : [{t: f.len * 0.32, y0: 0.15, y1: 3.4, w: 1.4, door: true}, {t: f.len * 0.72, y0: 1.6, y1: 4.9, w: 1.3, lights: 1}];
        annexWins[`${um.toFixed(1)}`] = wins;
        const wf = wall(a, c, 0, ANNEX_TOP, wins);
        band(wf, -0.05, wf.len + 0.05, ANNEX_TOP - 0.35, 0.47, 0.12);   // coping 12 cm over the flat roof
        band(wf, -0.05, wf.len + 0.05, 0, 0.6, 0.08);
      } else plain(a, c, 0, ANNEX_TOP);
      continue;
    }
    if (um < WEST_U + 0.3 && vm < -NAVE_V) {
      // north aisle west end (w01-272 north part): sloped top under the lean-to, one lancet
      const f = frame(a, c);
      const top = Math.min(lean(a[1]), lean(c[1]));
      const wf = wall(a, c, 0, top, [{t: f.len / 2, y0: 3.2, y1: 9.4, w: 1.5, lights: 2}]);
      plain(a, c, top, lean(a[1]), lean(c[1]));
      band(wf, 0, wf.len, 0, 0.6, 0.08);
      continue;
    }
    // aisle outer walls (party walls on the north and on the south east of the transept), tops under the lean-tos
    plain(a, c, 0, Math.max(AISLE_EAVE, lean(a[1])), Math.max(AISLE_EAVE, lean(c[1])));
  }
  flush();

  // ---- 2. Lean-to aisle roofs and the sacristy wing's flat roof (plan regions of the ring) ----
  const clip = (poly: V2[], f: (p: V2) => number): V2[] => {
    const out: V2[] = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
      if (fp <= 0) out.push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
    }
    return out;
  };
  const UP = new T.Vector3(0, 1, 0);
  const sheet = (poly: V2[], h: (u: number, v: number) => number, c: Colour) => {
    const tri = T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), []);
    for (const [i, j, k] of tri) wtri(P3(poly[i][0], h(...poly[i]), poly[i][1]), P3(poly[j][0], h(...poly[j]), poly[j][1]), P3(poly[k][0], h(...poly[k]), poly[k][1]), c, UP);
  };
  // lean-tos start under the front's raking aisle screens and stop 15 cm inside the nave wall
  const northAisle = clip(ring, p => p[1] + NAVE_V);
  sheet(northAisle, (_u, v) => Math.max(lean(Math.max(v, -9.4)), AISLE_EAVE) + 0.02, 'slate');
  const southAisle = clip(clip(ring, p => NAVE_V - p[1]), p => TR.u1 - p[0]);
  sheet(southAisle, (_u, v) => Math.max(lean(Math.min(v, 9.4)), AISLE_EAVE) + 0.02, 'slate');
  const annex = clip(clip(ring, p => NAVE_V - p[1]), p => p[0] - TR.u0);
  sheet(annex, () => ANNEX_TOP, 'slate');
  flush();

  // ---- 3. Nave and choir walls above the aisles: clerestory of two-light pointed windows between buttresses ----
  const CLER = {y0: 15.4, y1: 20.0, w: 2.0};
  // east of the transept: five bays from the front buttresses (u -1.1) to the transept (brief: front buttress line at 1.1 m deep)
  for (const side of [-1, 1] as const) {
    const v = side * NAVE_V;
    // east part u -22.37 .. 0 ; viewer's left->right: north wall faces north (t runs east -> west), south wall t runs west -> east
    const segs: [number, number, number][] = [[TR.u1, -1.1, 5], [WEST_U, TR.u0, 3]];
    for (const [u0, u1, n] of segs) {
      const choirSouth = side > 0 && u1 <= TR.u0 + 0.01;
      const y0 = choirSouth ? ANNEX_TOP : LEAN_TOP + 0.02;
      const a: V2 = side < 0 ? [u1, v] : [u0, v], c: V2 = side < 0 ? [u0, v] : [u1, v];
      const len = u1 - u0;
      const wins = bays(0, len, n, t => choirSouth ? {t, y0: 8.6, y1: 19.6, w: 2.1} : {t, y0: CLER.y0, y1: CLER.y1, w: CLER.w});
      const f = wall(a, c, y0, EAVE, wins);
      // buttress piers between the bays and at the ends, stone eaves band and sill course
      // (the ends meet the front's buttresses, the transept arms and the choir's angle buttresses)
      for (let i = 1; i < n; i++) buttress(f, len * i / n, y0, EAVE - 0.9, 0.7, choirSouth ? 0.7 : 0.45);
      band(f, 0, len, EAVE - 0.45, 0.45, 0.22);
      band(f, 0, len, (choirSouth ? 8.6 : CLER.y0) - 0.35, 0.16, 0.1);
      if (!choirSouth) band(f, 0, len, LEAN_TOP + 0.02, 0.3, 0.08);
    }
  }
  // nave front wall above the aisle line (behind the front's gable, buttresses and great window)
  plain([FRONT_U, NAVE_V], [FRONT_U, -NAVE_V], AISLE_EAVE, 20.0);
  // the nave front wall's slice between the front gable (ends 1.1 m in) and the nave walls is closed by the front gable itself

  // ---- 4. Choir west end (brief w01-272): tall three-light window, angle buttresses, hipped roof ----
  {
    const f = wall([WEST_U, -NAVE_V], [WEST_U, NAVE_V], 0, EAVE, [{t: NAVE_V, y0: 7.2, y1: 18.6, w: 3.3, lights: 3}]);
    band(f, -0.3, f.len + 0.3, EAVE - 0.45, 0.45, 0.22);
    band(f, 0, f.len, 0, 0.6, 0.08);
    band(f, 0, f.len, 6.85, 0.16, 0.1);
    buttress(f, f.len - 0.55, ANNEX_TOP, EAVE - 1.2, 0.8, 0.7, 2.2);
    buttress(f, 0.55, LEAN_TOP, EAVE - 1.2, 0.8, 0.7, 2.2);
  }

  // ---- 5. Transept arms: gable ends north (above the 14.2 m neighbour) and south (on the courtyard, brief w03-184) ----
  {
    // south end: full height, a big three-light window over a door to the courtyard
    const fs = wall([TR.u0, TR.vS], [TR.u1, TR.vS], 0, EAVE, [
      {t: TRH, y0: 6.6, y1: 18.4, w: 3.7, lights: 3},
      {t: TRH, y0: 0.15, y1: 3.6, w: 1.6, door: true},
    ]);
    gable(fs, EAVE, RIDGE, 0.95);
    band(fs, 0, fs.len, EAVE - 0.45, 0.45, 0.22);
    band(fs, 0, fs.len, 0, 0.6, 0.08);
    band(fs, 0, fs.len, 6.25, 0.16, 0.1);
    for (const t of [0.6, fs.len - 0.6]) buttress(fs, t, 0, EAVE - 1.4, 0.9, 0.9, 2.6);
    // north end: above the aisle lean-to (party wall to 14.2 m, the window over it)
    const fn = wall([TR.u1, TR.vN], [TR.u0, TR.vN], lean(TR.vN) + 0.02, EAVE, [{t: TRH, y0: 14.8, y1: 20.0, w: 3.3, lights: 3}]);
    gable(fn, EAVE, RIDGE, 0.95);
    band(fn, 0, fn.len, EAVE - 0.45, 0.45, 0.22);
    for (const t of [0.6, fn.len - 0.6]) buttress(fn, t, lean(TR.vN), EAVE - 1.4, 0.9, 0.6, 2.6);
    // east and west walls of both arms, between the nave and the arm's end, one clerestory window each
    const arm = (u: number, va: number, vb: number, east: boolean) => {
      const a: V2 = east ? [u, vb] : [u, va], c: V2 = east ? [u, va] : [u, vb];
      const low = !east && vb > 0 ? ANNEX_TOP : Math.max(lean(va), lean(vb)) + 0.02;
      const len = Math.abs(vb - va);
      const y0w = low < 8 ? 8.6 : CLER.y0;
      const f = wall(a, c, low, EAVE, [{t: len / 2, y0: y0w, y1: low < 8 ? 18.8 : CLER.y1, w: Math.min(2.0, len - 1.6)}]);
      if (low > 8) {
        // the wedge between the lean-to and the rectangle's foot, its bottom on the roof sheet
        const ya = lean(a[1]) + 0.02, yc = lean(c[1]) + 0.02, P = (t: number, y: number) => W3(f, t, y, 0);
        if (ya < low - 1e-3) push('brick', ...P(0, ya), ...P(f.len, yc), ...P(0, low));
        if (yc < low - 1e-3) push('brick', ...P(f.len, yc), ...P(f.len, low), ...P(0, low));
        flush();
      }
      band(f, 0, len, EAVE - 0.45, 0.45, 0.22);
      band(f, 0, len, y0w - 0.35, 0.16, 0.1);
    };
    arm(TR.u1, TR.vN, -NAVE_V, true);
    arm(TR.u1, NAVE_V, TR.vS, true);
    arm(TR.u0, TR.vN, -NAVE_V, false);
    arm(TR.u0, NAVE_V, TR.vS, false);
  }

  // ---- 6. Roofs: nave and choir (hipped at the west), transept across; slate sheets with 0.35 m eaves overhang ----
  {
    const ov = 0.35, drop = ov * (RIDGE - EAVE) / NAVE_V;
    /** A closed convex roof solid: every face wound away from the solid's centroid (slopes, ends and the flat underside). */
    const solid = (faces: T.Vector3[][]) => {
      const all = faces.flat(), c = all.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / all.length);
      for (const f of faces) {
        const fc = f.reduce((s, p) => s.clone().add(p), new T.Vector3()).multiplyScalar(1 / f.length), dir = fc.sub(c);
        for (let i = 1; i + 1 < f.length; i++) wtri(f[0], f[i], f[i + 1], 'slate', dir);
      }
    };
    // nave and choir: east end under the front gable (u -0.3), hipped west end
    const uE = -1.05, uW = WEST_U - ov, ridgeW = WEST_U + NAVE_V, ye = EAVE - drop;
    const nS = P3(uE, ye, NAVE_V + ov), nN = P3(uE, ye, -NAVE_V - ov), rE = P3(uE, RIDGE, 0);
    const wS = P3(uW, ye, NAVE_V + ov), wN = P3(uW, ye, -NAVE_V - ov), rW = P3(ridgeW, RIDGE, 0);
    solid([[nS, wS, rW, rE], [nN, rE, rW, wN], [wS, wN, rW], [nS, rE, nN], [nS, nN, wN, wS]]);
    // transept: ridge across the axis at u = TRC; its ends stop 0.65 m behind the parapet gables' faces
    const vN = TR.vN + 0.65, vS = TR.vS - 0.65, dr = ov * (RIDGE - EAVE) / TRH, yt = EAVE - dr;
    const eN = P3(TR.u1 + ov, yt, vN), eS = P3(TR.u1 + ov, yt, vS), wN2 = P3(TR.u0 - ov, yt, vN), wS2 = P3(TR.u0 - ov, yt, vS);
    const rN = P3(TRC, RIDGE, vN), rS = P3(TRC, RIDGE, vS);
    solid([[eN, eS, rS, rN], [wN2, rN, rS, wS2], [eN, rN, wN2], [eS, wS2, rS], [eN, wN2, wS2, eS]]);
    // ridge crests: a thin lead-grey roll along both ridges
    flush();
    const ridge = (a: T.Vector3, c: T.Vector3) => {
      const d = new T.Vector3().subVectors(c, a), len = d.length(), g = new T.BoxGeometry(len, 0.22, 0.22);
      g.rotateY(-Math.atan2(d.z, d.x)).translate((a.x + c.x) / 2, RIDGE + 0.04, (a.z + c.z) / 2);
      add(g, 'dark');
    };
    ridge(rE, rW); ridge(P3(TRC, RIDGE, TR.vN + 0.3), P3(TRC, RIDGE, TR.vS - 0.3));
    // dormer-vents: small slate ventilation dormers on both nave slopes, one per clerestory bay pair
    for (const u of [-6, -15]) for (const side of [-1, 1]) {
      const p = P3(u, 23.2, side * 2.2), a = Math.atan2(N(u, side)[0] - N(u, 0)[0], N(u, side)[1] - N(u, 0)[1]);
      add(new T.BoxGeometry(1.0, 1.0, 1.1).translate(0, 0.5, 0), 'slate', p.x, p.y - 0.3, p.z, a);
      add(new T.BoxGeometry(0.7, 0.5, 0.05).translate(0, 0.45, 0.56), 'dark', p.x, p.y - 0.3, p.z, a);
      const g = new T.ConeGeometry(0.8, 0.6, 4, 1).rotateY(Math.PI / 4).scale(0.9, 1, 1);
      add(g.translate(0, 1.0, 0), 'slate', p.x, p.y - 0.3, p.z, a);
    }
  }
  flush();

  function wallBox(u: number, y: number, w: number, h: number, proud: number, c: Colour, embed = 0.12) {
    const depth = proud + embed;
    const midOut = (proud - embed) / 2;
    const [x, z] = ptE(u, midOut);
    box(x, y, z, w, h, depth, c, angleE);
  }

  // ---- 7. EAST KEIZERSGRACHT NEO-GOTHIC FRONT ----
  // 3a. Central pointed brick gable rising from y = 20.0 to y = 29.3 m
  {
    const s = new T.Shape();
    s.moveTo(-4.5, 0);
    s.lineTo(4.5, 0);
    s.lineTo(4.5, 1.8);
    s.lineTo(0, 9.3);
    s.lineTo(-4.5, 1.8);
    s.closePath();
    // the gable rose (3f) is cut through the gable: a round reveal 1.15 m deep with the glass at its back
    const roseHole = new T.Path();
    roseHole.absarc(0, 3.4, 1.5, 0, Math.PI * 2, true);
    s.holes.push(roseHole);
    const g = new T.ExtrudeGeometry(s, {depth: 1.15, bevelEnabled: false, curveSegments: 20});
    const [gx, gz] = ptE(0, -1.10);
    add(g, 'brick', gx, 20.0, gz, angleE);

    // Pale-stone raking gable coping along both slopes
    const cs = new T.Shape();
    cs.moveTo(-4.65, 1.65);
    cs.lineTo(0, 9.55);
    cs.lineTo(4.65, 1.65);
    cs.lineTo(4.25, 1.40);
    cs.lineTo(0, 8.85);
    cs.lineTo(-4.25, 1.40);
    cs.closePath();
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.42, bevelEnabled: false});
    const [cx, cz] = ptE(0, -0.18);
    add(cg, 'stone', cx, 20.0, cz, angleE);

    // Gable apex pedestal & dark Gothic cross (y = 29.3 .. 31.4 m)
    const [px, pz] = ptE(0, 0.02);
    box(px, 29.3, pz, 0.52, 0.55, 0.52, 'stone', angleE);
    box(px, 29.85, pz, 0.14, 1.65, 0.14, 'dark', angleE);
    box(px, 30.85, pz, 0.95, 0.14, 0.14, 'dark', angleE);
  }

  // 3b. Side-aisle raking lean-to front walls (u in [-7.65, -4.5] and [+4.5, +7.65], y = 11.5 .. 18.8 m)
  for (const side of [-1, 1]) {
    const s = new T.Shape();
    if (side < 0) {
      s.moveTo(-7.65, 0);
      s.lineTo(-4.5, 0);
      s.lineTo(-4.5, 7.2);
      s.lineTo(-7.65, 2.8);
    } else {
      s.moveTo(4.5, 0);
      s.lineTo(7.65, 0);
      s.lineTo(7.65, 2.8);
      s.lineTo(4.5, 7.2);
    }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {depth: 0.90, bevelEnabled: false});
    const [ax, az] = ptE(0, -1.40);
    add(g, 'brick', ax, 11.5, az, angleE);

    // Pale-stone raking coping along aisle gable slope
    const cs = new T.Shape();
    if (side < 0) {
      cs.moveTo(-7.75, 2.75);
      cs.lineTo(-4.45, 7.35);
      cs.lineTo(-4.45, 6.85);
      cs.lineTo(-7.75, 2.35);
    } else {
      cs.moveTo(4.45, 7.35);
      cs.lineTo(7.75, 2.75);
      cs.lineTo(7.75, 2.35);
      cs.lineTo(4.45, 6.85);
    }
    cs.closePath();
    const cg = new T.ExtrudeGeometry(cs, {depth: 0.36, bevelEnabled: false});
    const [cx, cz] = ptE(0, -0.68);
    add(cg, 'stone', cx, 11.5, cz, angleE);
  }

  // 3c. Four stepped brick buttresses with pale-stone weatherings and tall octagonal Gothic pinnacles!
  function buildButtress(uCenter: number, baseOut: number, yTop: number, pinnacleH: number) {
    // 3 stepped brick tiers (wider at bottom, stepping back cleanly)
    const tiers: [number, number, number, number][] = [
      [0.0, 4.4, 1.38, baseOut + 0.65],
      [4.4, Math.min(11.6, yTop), 1.24, baseOut + 0.48],
      [11.6, yTop, 1.12, baseOut + 0.30],
    ];
    for (const [y0, y1, bw, outFront] of tiers) {
      if (y1 <= y0) continue;
      const depth = outFront - (baseOut - 0.60);
      const midOut = (outFront + (baseOut - 0.60)) / 2;
      const [bx, bz] = ptE(uCenter, midOut);
      box(bx, y0, bz, bw, y1 - y0, depth, 'brick', angleE);
      // Pale-stone weathering cap at each step
      if (y1 < yTop) {
        box(bx, y1, bz, bw + 0.14, 0.24, depth + 0.14, 'stone', angleE);
      }
    }
    // Moulded stone pinnacle base + octagonal Gothic pinnacle shaft + spirelet + finial
    const [px, pz] = ptE(uCenter, baseOut + 0.02);
    box(px, yTop, pz, 1.26, 0.34, 1.05, 'stone', angleE);
    const pShaftH = pinnacleH * 0.54;
    const pSpireH = pinnacleH * 0.46;
    const shaft = new T.CylinderGeometry(0.46, 0.52, pShaftH, 8);
    add(shaft, 'stone', px, yTop + 0.34 + pShaftH / 2, pz, angleE);
    const spire = new T.ConeGeometry(0.48, pSpireH, 8);
    add(spire, 'stone', px, yTop + 0.34 + pShaftH + pSpireH / 2, pz, angleE);
    // Small Gothic cross finial at pinnacle tip
    box(px, yTop + 0.34 + pShaftH + pSpireH - 0.05, pz, 0.10, 0.55, 0.10, 'stone', angleE);
    box(px, yTop + 0.34 + pShaftH + pSpireH + 0.22, pz, 0.36, 0.10, 0.10, 'stone', angleE);
  }
  // Inner two monumental buttresses (u = ±3.85, rising to 24.4 m + 4.4 m pinnacles = 28.8 m!)
  buildButtress(-3.85, 0.0, 24.4, 4.4);
  buildButtress(3.85, 0.0, 24.4, 4.4);
  // Outer two aisle buttresses (u = ±8.30, rising to 14.4 m + 3.4 m pinnacles = 17.8 m!)
  buildButtress(-8.30, -0.50, 14.4, 3.4);
  buildButtress(8.30, -0.50, 14.4, 3.4);

  // 3d. Monumental Pale-Stone Pointed-Arch Portal (u = 0, y = 0 .. 8.9 m)
  {
    // Stepped stone threshold
    wallBox(0, 0, 5.4, 0.30, 0.52, 'stone', 0.10);

    // Outer pointed-arch stone gablet (wimperg) framing the portal
    const gs = new T.Shape();
    gs.moveTo(-3.05, 0.30);
    gs.lineTo(-3.05, 3.6);
    gs.lineTo(0, 8.85);
    gs.lineTo(3.05, 3.6);
    gs.lineTo(3.05, 0.30);
    gs.lineTo(2.15, 0.30);
    gs.lineTo(2.15, 3.85);
    gs.quadraticCurveTo(2.15, 6.45, 0, 7.15);
    gs.quadraticCurveTo(-2.15, 6.45, -2.15, 3.85);
    gs.lineTo(-2.15, 0.30);
    gs.closePath();
    const gg = new T.ExtrudeGeometry(gs, {depth: 0.58, bevelEnabled: false, curveSegments: 10});
    const [gx, gz] = ptE(0, -0.10);
    add(gg, 'stone', gx, 0, gz, angleE);

    // Twin dark-brown pointed-arch Gothic doors (u = -0.95 and +0.95, y = 0.30 .. 4.35 m)
    for (const du of [-0.96, 0.96]) {
      const ds = new T.Shape();
      ds.moveTo(-0.82, 0);
      ds.lineTo(0.82, 0);
      ds.lineTo(0.82, 3.05);
      ds.quadraticCurveTo(0.82, 3.85, 0, 4.10);
      ds.quadraticCurveTo(-0.82, 3.85, -0.82, 3.05);
      ds.closePath();
      const dg = new T.ExtrudeGeometry(ds, {depth: 0.24, bevelEnabled: false, curveSegments: 8});
      const [dx, dz] = ptE(du, -0.06);
      add(dg, 'red', dx, 0.30, dz, angleE);
      // Door vertical stile
      wallBox(du, 0.30, 0.10, 3.85, 0.24, 'dark', -0.16); // on the leaf's face, not through it
    }
    // Central pale-stone trumeau pillar between twin doors
    wallBox(0, 0.30, 0.30, 4.25, 0.38, 'stone', 0.08);

    // Circular pale-stone rose tracery tympanum (y = 5.35 m, r = 0.92 m) — solid stone disc behind tracery
    const [rx, rz] = ptE(0, 0.14);
    const tympBack = new T.CylinderGeometry(0.95, 0.95, 0.18, 20);
    tympBack.rotateX(Math.PI / 2);
    add(tympBack, 'stone', rx, 5.35, rz, angleE);
    const [rx2, rz2] = ptE(0, 0.28);
    const roseRing = new T.TorusGeometry(0.88, 0.10, 6, 20);
    add(roseRing, 'stone', rx2, 5.35, rz2, angleE);
    for (let k = 0; k < 6; k++) {
      const sp = new T.BoxGeometry(1.72, 0.07, 0.08);
      sp.rotateZ((k * Math.PI) / 6);
      add(sp, 'stone', rx2, 5.35, rz2, angleE);
    }
    // Gablet apex finial
    wallBox(0, 8.85, 0.34, 0.65, 0.42, 'stone', 0.04);
  }

  // 3e. Monumental 4-Light Gothic Traceried Window (u = 0, y = 9.2 .. 19.6 m)
  {
    // Deep pale-stone pointed-arch window surround (extruded arch frame around the window)
    const os = new T.Shape();
    os.moveTo(-2.45, 0);
    os.lineTo(2.45, 0);
    os.lineTo(2.45, 7.1);
    os.quadraticCurveTo(2.45, 9.7, 0, 10.7);
    os.quadraticCurveTo(-2.45, 9.7, -2.45, 7.1);
    os.closePath();
    const hole = new T.Path();
    hole.moveTo(-1.95, 0.35);
    hole.lineTo(1.95, 0.35);
    hole.lineTo(1.95, 7.0);
    hole.quadraticCurveTo(1.95, 9.2, 0, 10.05);
    hole.quadraticCurveTo(-1.95, 9.2, -1.95, 7.0);
    hole.closePath();
    os.holes.push(hole);
    const og = new T.ExtrudeGeometry(os, {depth: 0.44, bevelEnabled: false, curveSegments: 10});
    const [ox, oz] = ptE(0, -0.10);
    add(og, 'stone', ox, 9.1, oz, angleE);

    // Glazed pointed-arch lancet body (embedded -0.10 inside wall, front at +0.10 proud!)
    const gl = new T.Shape();
    gl.moveTo(-1.92, 0.38);
    gl.lineTo(1.92, 0.38);
    gl.lineTo(1.92, 7.0);
    gl.quadraticCurveTo(1.92, 9.15, 0, 9.98);
    gl.quadraticCurveTo(-1.92, 9.15, -1.92, 7.0);
    gl.closePath();
    const glg = new T.ExtrudeGeometry(gl, {depth: 0.20, bevelEnabled: false, curveSegments: 10});
    const [glx, glz] = ptE(0, -0.10);
    add(glg, 'glass', glx, 9.1, glz, angleE);

    // 3 slender vertical stone mullions dividing the 4 lancet lights (+0.20 proud, 10 cm proud of glass)
    for (const mu of [-0.96, 0, 0.96]) {
      wallBox(mu, 9.52, 0.13, 6.65, 0.22, 'stone', 0.04);
    }
    // 2 horizontal transoms across the 4 lancet lights
    for (const ty of [11.6, 13.9, 16.05]) {
      for (const segU of [-1.44, -0.48, 0.48, 1.44]) {
        wallBox(segU, ty, 0.80, 0.11, 0.22, 'stone', 0.04);
      }
    }
    // Large circular stone rose tracery inside the pointed arch head (y = 17.45 m, r = 1.25 m)
    const [wx, wz] = ptE(0, 0.22);
    const wRing = new T.TorusGeometry(1.22, 0.11, 6, 20);
    add(wRing, 'stone', wx, 17.45, wz, angleE);
    for (let k = 0; k < 6; k++) {
      const sp = new T.BoxGeometry(2.38, 0.08, 0.08);
      sp.rotateZ((k * Math.PI) / 6);
      add(sp, 'stone', wx, 17.45, wz, angleE);
    }
  }

  // 3f. Upper Gable Circular Rose Window (u = 0, y = 23.4 m, r = 1.55 m) — gable front is at out = +0.05
  {
    // glass disc 0.75 m into the round reveal; wheel tracery in the reveal, the moulded outer ring on the gable face
    const [gx, gz] = ptE(0, -0.70);
    add(new T.CircleGeometry(1.5, 20), 'glass', gx, 23.4, gz, angleE);
    const [tx, tz] = ptE(0, -0.55);
    add(new T.TorusGeometry(0.62, 0.09, 6, 16), 'stone', tx, 23.4, tz, angleE);
    for (let k = 0; k < 6; k++) add(new T.BoxGeometry(2.96, 0.08, 0.1).rotateZ((k * Math.PI) / 6), 'stone', tx, 23.4, tz, angleE);
    const [rx, rz] = ptE(0, 0.20);
    const outerRing = new T.TorusGeometry(1.52, 0.16, 6, 24);
    add(outerRing, 'stone', rx, 23.4, rz, angleE);
    // Pointed stone hood moulding over the rose window & gable apex niche
    wallBox(0, 20.6, 5.4, 0.24, 0.26, 'stone', 0.08);
  }

  // 3g. Side-Aisle Blind Traceried Pointed-Arch Panels (u = ±6.3 m, baseOut = -0.50 m)
  for (const side of [-1, 1]) {
    const bu = side * 6.32;
    const ps = new T.Shape();
    ps.moveTo(-1.05, 0);
    ps.lineTo(1.05, 0);
    ps.lineTo(1.05, 4.4);
    ps.quadraticCurveTo(1.05, 5.8, 0, 6.4);
    ps.quadraticCurveTo(-1.05, 5.8, -1.05, 4.4);
    ps.closePath();
    const pg = new T.ExtrudeGeometry(ps, {depth: 0.22, bevelEnabled: false, curveSegments: 8});
    const [px, pz] = ptE(bu, -0.56);
    add(pg, 'stone', px, 5.2, pz, angleE);
    // Horizontal sill under aisle panel
    const [sx, sz] = ptE(bu, -0.36);
    box(sx, 4.95, sz, 2.35, 0.24, 0.32, 'stone', angleE);
  }

  // Small south passage arched side door on exact e27 midpoint (12.603, 11.738)
  {
    box(12.62, 0.1, 11.74, 0.95, 2.55, 0.24, 'red', angleE);
  }

  // 3h. Wrought-Iron Street Fence in front of the church (out = +1.15 m, y = 0 .. 1.35 m, using 'dark')
  {
    const [fx, fz] = ptE(0, 1.15);
    box(fx, 1.25, fz, 17.6, 0.07, 0.07, 'dark', angleE);
    box(fx, 0.22, fz, 17.6, 0.06, 0.06, 'dark', angleE);
    for (let u = -8.6; u <= 8.6; u += 0.65) {
      if (Math.abs(u) < 1.1) continue; // open centre entrance gate
      const [px, pz] = ptE(u, 1.15);
      const isPost = Math.abs(u) > 8.2 || Math.abs(Math.abs(u) - 3.9) < 0.35;
      box(px, 0, pz, isPost ? 0.12 : 0.04, isPost ? 1.48 : 1.32, isPost ? 0.12 : 0.04, 'dark', angleE);
    }
  }
}
