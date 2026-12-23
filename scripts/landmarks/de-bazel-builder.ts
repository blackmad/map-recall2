/**
 * De Bazel, Vijzelstraat 32 (K.P.C. de Bazel, 1919-1926, head office of the Nederlandsche Handel-Maatschappij, now the city archives;
 * BAG 0363100012165077). The "spekkoek": thin alternate courses of purple-brown brick and granite over a rough basalt ground storey.
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/big-rectify.ts): recording_2025-06-19_03-28-47_01901,
 * _01893, recording_2025-06-16_06-42-40_01094, _01100, _01106 (Vijzelstraat), TMX7316010203-003014_pano_0003_000328 and
 * TMX7316010203-001975_pano_0000_000582 (Keizersgracht), recording_2025-06-16_06-42-40_00362 (south side), _00455 (north-east corner).
 *  - Vijzelstraat: five projecting blocks at 21.6 m pitch with bays 1.6 m deep between them, joined by splayed, fluted walls. The middle
 *    block has the portal, four tall leaded lights and three statues; the others four window groups with fret panels between the storeys.
 *  - Three attic tiers step back over the main wall: cornices at 28.1, 31.2 and 34.3 m (two camera distances agree with 3DBAG). The
 *    stepped capitals of the piers stand in front of the first tier, at 27.2 m.
 *  - Keizersgracht: seven window pairs between full-height piers, an oriel over a round-headed gateway. South: eight pairs, no oriel.
 *  - Courtyard side: seen in no photograph; bands and window pairs INFERRED from the south side.
 *
 * Plan axes: u along the Vijzelstraat front from its south end, v out of that front (into the building is negative).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes} from './figure-kit';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

/** Course height; twelve courses make a storey. Every opening starts and ends on a course line. */
const C = 0.3625, BASE = 5.02, LEDGE = BASE + 50 * C, CAP = 27.2;
const course = (k: number) => BASE + k * C;
const sill = (floor: number) => course(1 + 12 * floor), head = (floor: number) => course(8 + 12 * floor);
/** Attic tiers: cornice top, distance behind the main front on a block and in a bay. */
const TIERS = [{y0: LEDGE, y1: 28.1, s: 0.7, deep: 2.3, half: 5.6}, {y0: 28.1, y1: 31.18, s: 1.5, deep: 3.05, half: 5.1}, {y0: 31.18, y1: 34.27, s: 2.4, deep: 3.8, half: 4.3}] as const;
const U1 = 98.7, V0 = 1.9, NORTH = 100.9, SOUTH = -1.87, HALF = 5.95, RECESS = 1.6, WING_N = -31.8, WING_S = -29.8, COURT = -26.8;
const centre = (k: number) => 49.3 + 21.6 * (k - 2);

interface Region {t0: number; t1: number; y0: number; y1: number}

export function buildDeBazel(_w: number, _d: number, b: BuildingTools) {
  const ax = 4.753, az = 61.278, tx = 0.20732, tz = -0.97827;
  const P = (u: number, v: number): P2 => [ax + tx * u - tz * v, az + tz * u + tx * v];
  const face = (p: P2, q: P2) => new Front(b, P(...p), P(...q));
  const lift = (ring: P2[], y: number, c: Col) => {
    const pts = ring.map(p => { const [x, z] = P(...p); return new T.Vector2(x, z); });
    for (const t of T.ShapeUtils.triangulateShape(pts, [])) roof(b, t.map(i => [pts[i].x, y, pts[i].y] as [number, number, number]), c);
  };

  // --- wall pieces -------------------------------------------------------------------------------------------------------------------------
  /** Wall in alternate courses of granite and brick, `n` courses to a band, leaving out the regions. `flip` starts with brick. */
  const banded = (f: Front, t0: number, t1: number, y0: number, y1: number, o = 0, out: Region[] = [], flip = false, n = 1) => {
    const cuts = new Set([y0, y1]);
    for (const r of out) for (const y of [r.y0, r.y1]) if (y > y0 && y < y1) cuts.add(y);
    for (let k = Math.ceil((y0 - BASE) / C / n) * n; course(k) < y1; k += n) if (course(k) > y0 + 0.02) cuts.add(course(k));
    const ys = [...cuts].sort((p, q) => p - q).filter((y, i, a) => !i || y - a[i - 1] > 1e-4), tri: Record<'brick' | 'stone', [number, number, number][]> = {brick: [], stone: []};
    for (let i = 0; i + 1 < ys.length; i++) {
      const [lo, hi] = [ys[i], ys[i + 1]], m = (lo + hi) / 2, col = (Math.floor((m - BASE) / C / n) % 2 !== 0) !== flip ? 'brick' : 'stone';
      let t = t0;
      const add = (a: number, c: number) => { if (c - a > 1e-3) tri[col].push([a, lo, o], [c, lo, o], [c, hi, o], [a, lo, o], [c, hi, o], [a, hi, o]); };
      for (const r of out.filter(r => r.y0 < m && r.y1 > m).sort((p, q) => p.t0 - q.t0)) { add(t, r.t0); t = Math.max(t, r.t1); }
      add(t, t1);
    }
    f.tris(tri.brick, 'brick'); f.tris(tri.stone, 'stone');
  };
  /** Brick courses laid 5 cm proud on a granite face: half the triangles of `banded`, for narrow or ribbed faces. `odd` 1 or 0 picks the courses. */
  const bricks = (f: Front, t0: number, t1: number, y0: number, y1: number, odd: number) => {
    for (let k = Math.ceil((y0 - BASE) / C - 1e-6); course(k + 1) <= y1 + 1e-6; k++) if (((k % 2) + 2) % 2 === 1 - odd) f.face(rect(t0, t1, course(k), course(k + 1)), [], 0.05, 'brick');
  };
  /** The side of a pier or reveal at `t`, from depth o0 to o1; `dir` +1 faces right. */
  const cheek = (f: Front, t: number, y0: number, y1: number, o0: number, o1: number, dir: 1 | -1, plain?: Col) => {
    const at = (o: number) => f.at(t, o), g = dir > 0 ? new Front(b, at(o1), at(o0)) : new Front(b, at(o0), at(o1));
    g.face(rect(0, g.len, y0, y1), [], 0, plain ?? 'stone'); if (!plain) bricks(g, 0, g.len, y0, y1, 0);
  };
  /** An opening in a banded wall: brick jambs, granite soffit, and a sill that runs out as a ledge of `out`, `side` wider than the hole. */
  const reveal = (f: Front, h: Hole, o: number, depth: number, out = 0.14, side = 0.12, jamb: Col = 'gold') => {
    const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2;
    cheek(f, t0, h.y0, h.y1, o - depth, o, 1, jamb); cheek(f, t1, h.y0, h.y1, o - depth, o, -1, jamb);
    f.quad([t0, h.y1, o], [t1, h.y1, o], [t1, h.y1, o - depth], [t0, h.y1, o - depth], 'concrete');
    if (!out) { f.quad([t0, h.y0, o], [t1, h.y0, o], [t1, h.y0, o - depth], [t0, h.y0, o - depth], 'concrete'); return; }
    const a = t0 - side, e = t1 + side, y = h.y0, u = y - 0.14, z = o + out;
    f.quad([a, y, z], [e, y, z], [t1, y, o - depth], [t0, y, o - depth], 'concrete'); f.quad([a, u, z], [e, u, z], [e, y, z], [a, y, z], 'concrete'); f.quad([a, u, o], [e, u, o], [e, u, z], [a, u, z], 'concrete');
  };
  /** Sliding sash: a red-brown frame with its panes laid on it, one above the other. */
  const sash = (f: Front, h: Hole, o: number, depth: number, transoms = [h.y0 + (h.y1 - h.y0) * 0.5], bar = 0.1) => {
    const t0 = h.t - h.w / 2, t1 = h.t + h.w / 2, ys = [h.y0 + bar / 2, ...transoms, h.y1 - bar / 2];
    f.face(rect(t0, t1, h.y0, h.y1), [], o - depth, 'frame');
    for (let i = 0; i + 1 < ys.length; i++) f.face(rect(t0 + bar, t1 - bar, ys[i] + bar / 2, ys[i + 1] - bar / 2), [], o - depth + 0.05, 'glass');
  };
  const hole = (h: Hole): Region => ({t0: h.t - h.w / 2, t1: h.t + h.w / 2, y0: h.y0, y1: h.y1});

  /** The narrow strip between two piers (it runs on a little behind them): brick, with a granite course at the head and foot of each slit. */
  const strip = (f: Front, t0: number, t1: number, o: number, hs: Hole[]) => {
    const f0 = [0, 1, 2, 3].map(j => head(j)), out = [...hs.map(hole)], tri = (y0: number, y1: number, c: Col) => f.face(rect(t0, t1, y0, y1), [], o, c);
    if (!hs.length) { tri(BASE, LEDGE, 'brick'); return; }
    let y = BASE;
    for (const [j, h] of out.entries()) { if (h.y0 > y) tri(y, h.y0, 'brick'); f.face(rect(t0, h.t0, h.y0, h.y1), [], o, 'stone'); f.face(rect(h.t1, t1, h.y0, h.y1), [], o, 'stone'); tri(f0[j], f0[j] + C, 'stone'); y = f0[j] + C; }
    tri(y, LEDGE, 'brick');
  };

  /** Pale iron bars on two rails in front of an opening. */
  const grille = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, n: number) => {
    const r = 0.035, d = 0.05;
    for (let i = 0; i < n; i++) {
      const t = t0 + (i + 0.5) * (t1 - t0) / n;
      f.quad([t - r, y0, o - d], [t, y0, o], [t, y1, o], [t - r, y1, o - d], 'copper'); f.quad([t, y0, o], [t + r, y0, o - d], [t + r, y1, o - d], [t, y1, o], 'copper');
    }
    for (const y of [y0 + 0.16, y1 - 0.22]) { f.quad([t0 - 0.06, y - r, o - 0.02], [t1 + 0.06, y - r, o - 0.02], [t1 + 0.06, y, o + 0.03], [t0 - 0.06, y, o + 0.03], 'copper'); f.quad([t0 - 0.06, y, o + 0.03], [t1 + 0.06, y, o + 0.03], [t1 + 0.06, y + r, o - 0.02], [t0 - 0.06, y + r, o - 0.02], 'copper'); }
  };
  /** Greek fret in raised brick on a panel: two hooks round a granite boss. `turn` lays them on their side. */
  const fret = (f: Front, t0: number, t1: number, y0: number, y1: number, o: number, turn: boolean) => {
    const w = t1 - t0, h = y1 - y0, k = 0.11, M = (x: number, y: number): P2 => [t0 + x * w, y0 + y * h], bx = k / w, by = k / h, z = o + 0.06;
    const hook: P2[] = turn
      ? [[0, 0], [1, 0], [1, 0.42], [0.72, 0.42], [0.72, 0.42 - by], [1 - bx, 0.42 - by], [1 - bx, by], [bx, by], [bx, 0.42], [0, 0.42]]
      : [[0, 0], [0.42, 0], [0.42, 0.3], [0.42 - bx, 0.3], [0.42 - bx, by], [bx, by], [bx, 1 - by], [0.42, 1 - by], [0.42, 1], [0, 1]];
    const a = hook.map(p => M(...p)), c = hook.map(p => M(1 - p[0], 1 - p[1]));
    for (const r of [a, c]) f.face(r, [], z, 'gold');
    f.face(rect(t0 + w * 0.36, t1 - w * 0.36, y0 + h * 0.36, y1 - h * 0.36), [], z, 'stone');
  };
  /** What lies between the openings of one column on two storeys: lintel, brick panel with its fret, granite under the ledge. */
  const spandrel = (f: Front, t: number, w: number, floor: number, o: number) => {
    const y = head(floor), t0 = t - w / 2, t1 = t + w / 2;
    f.face(rect(t0, t1, y, y + C), [], o, 'ochre'); f.face(rect(t0, t1, y + C, y + 4 * C), [], o, 'brick'); f.face(rect(t0, t1, y + 4 * C, sill(floor + 1)), [], o, 'ochre');
  };

  /** Stepped capital of a pier, four granite slabs on brick courses, growing outward. */
  const capital = (f: Front, t0: number, t1: number, y0: number, y1: number, back: number, steps = 4, grow = 0.07) => {
    const h = (y1 - y0) / steps, block = (a: number, e: number, y: number, z: number, o: number, c: Col, under: boolean) => {
      f.quad([a, y, o], [e, y, o], [e, z, o], [a, z, o], c); f.quad([a, y, back], [a, y, o], [a, z, o], [a, z, back], c); f.quad([e, y, o], [e, y, back], [e, z, back], [e, z, o], c);
      if (under) f.quad([a, y, back], [e, y, back], [e, y, o], [a, y, o], c);
    };
    f.box(t0 - 0.1, t1 + 0.1, y0 - 0.12, y0 + 0.06, back, 0.12, 'concrete');
    for (let i = 0; i < steps; i++) { const g = i * grow, y = y0 + i * h; block(t0 - g, t1 + g, y + 0.06, y + h * 0.58, g, 'stone', false); block(t0 - g - 0.05, t1 + g + 0.05, y + h * 0.58, y + h + 0.06, g + 0.05, 'brick', true); }
    const g = steps * grow - grow + 0.05; f.quad([t0 - g, y1 + 0.06, g], [t1 + g, y1 + 0.06, g], [t1 + g, y1 + 0.06, back], [t0 - g, y1 + 0.06, back], 'concrete');
  };
  /** Two piers under one plain granite cap, a narrow light between them: (A slit B). */
  const capPair = (f: Front, a0: number, a1: number, c0: number, c1: number, back: number) => {
    capital(f, a0, a1, LEDGE, 25.8, back); capital(f, c0, c1, LEDGE, 25.8, back);
    banded(f, a1, c0, LEDGE, 25.9, -0.2, [], true);
    f.box(a0 - 0.2, c1 + 0.2, 25.8, CAP - 0.18, back, 0.2, 'ochre'); f.box(a0 - 0.42, c1 + 0.42, CAP - 0.18, CAP, back, 0.42, 'concrete');
  };
  /** Undulating corbelled ledge over the top windows, one wave to a window. */
  const wave = (f: Front, t: number, w: number, o: number) => {
    const y0 = LEDGE - 1.35, y1 = LEDGE - 0.16, p: [number, number][] = [[-0.5, 0.06], [-0.24, 0.5], [0.24, 0.5], [0.5, 0.06]];
    for (let i = 0; i < 3; i++) {
      const [a, oa] = p[i], [c, oc] = p[i + 1], ta = t + a * w, tc = t + c * w, mid = i === 1, col: Col = 'stone';
      f.quad([ta, y0 + 0.62, o + oa], [tc, y0 + 0.62, o + oc], [tc, y1, o + oc], [ta, y1, o + oa], 'ochre');
      f.quad([ta, y0 + (mid ? 0.12 : 0.3), o + 0.01], [tc, y0 + (mid ? 0.12 : 0.3), o + 0.01], [tc, y0 + 0.62, o + oc], [ta, y0 + 0.62, o + oa], mid ? 'ochre' : col);
      f.quad([ta, y1, o + oa + 0.08], [tc, y1, o + oc + 0.08], [tc, LEDGE + 0.04, o + oc + 0.08], [ta, LEDGE + 0.04, o + oa + 0.08], 'concrete');
      f.quad([ta, LEDGE + 0.04, o + oa + 0.08], [tc, LEDGE + 0.04, o + oc + 0.08], [tc, LEDGE + 0.04, o - 0.5], [ta, LEDGE + 0.04, o - 0.5], 'concrete');
    }
  };
  /** Splayed or canted wall in vertical flutes: neighbouring flutes carry the courses out of step, so the wall reads as a chequer. */
  const fluted = (f: Front, y0: number, n: number) => {
    const L = f.len, m = 0.2, w = (L - 2 * m) / n, top = LEDGE - 0.12;
    f.face(rect(0, L, y0, top), [], 0, 'stone');
    for (let i = 0; i < n; i++) bricks(f, m + (i + 0.17) * w, m + (i + 0.83) * w, y0, top - 1.2 + 0.36 * Math.min(i, n - 1 - i), i % 2);
    f.box(-0.02, L + 0.02, top, LEDGE + 0.04, -0.3, 0.1, 'concrete');
  };

  // --- attic tiers ------------------------------------------------------------------------------------------------------------------------
  type Edge = {f: Front; kind: 'block' | 'splay' | 'bay' | 'north' | 'south' | 'rest'; k: number};
  /** Ring of one tier, counter-clockwise from the south end of the Vijzelstraat front, with what each edge is. */
  const tierRing = (s: number, deep: number, half: number) => {
    const ring: P2[] = [], kind: Edge['kind'][] = [], ks: number[] = [], add = (u: number, v: number, k: Edge['kind'], i = 0) => { ring.push([u, v]); kind.push(k); ks.push(i); };
    const west = s * 0.45;
    for (let k = 0; k < 5; k++) {
      const c = centre(k), a = k === 0 ? s - 0.2 : c - half, e = k === 4 ? U1 + 0.2 - s : c + half;
      add(a, -s, 'block', k);
      if (k < 4) { add(e, -s, 'splay', k); add(e + deep - s, -deep, 'bay', k); add(centre(k + 1) - half - (deep - s), -deep, 'splay', k); }
      else { add(e, -s, 'rest'); add(e, -V0 - s, 'rest'); }
    }
    add(NORTH - s, -V0 - s, 'north'); add(NORTH - s, WING_N + west, 'rest'); add(85.3 + west, WING_N + west, 'rest'); add(85.3 + west, COURT + west, 'rest');
    add(13.8 - west, COURT + west, 'rest'); add(13.8 - west, WING_S + west, 'rest'); add(SOUTH + s, WING_S + west, 'south'); add(SOUTH + s, -V0 - s, 'rest'); add(s - 0.2, -V0 - s, 'rest');
    return {ring, kind, ks};
  };
  const grown = (ring: P2[], g: number): P2[] => ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], n = (q: P2, r: P2): P2 => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; };
    const m = n(a, p), q = n(p, c), d = 1 + m[0] * q[0] + m[1] * q[1]; return [p[0] + g * (m[0] + q[0]) / d, p[1] + g * (m[1] + q[1]) / d];
  });
  /** A cornice following a ring: fascia, soffit and top. */
  const cornice = (ring: P2[], y0: number, y1: number, g: number, c: Col) => {
    const o = grown(ring, g), v = (p: P2, y: number): [number, number, number] => { const [x, z] = P(...p); return [x, y, z]; }, f: [number, number, number][] = [];
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length, q = ring[j], a = o[i], e = o[j];
      for (const [w, x, y, z] of [[v(a, y0), v(e, y0), v(e, y1), v(a, y1)], [v(p, y0 - g * 0.5), v(q, y0 - g * 0.5), v(e, y0), v(a, y0)], [v(a, y1), v(e, y1), v(q, y1), v(p, y1)]]) f.push(w, x, y, w, y, z);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); geo.computeVertexNormals(); b.add(geo, c);
  };
  /** A row of small raised flowers (upper tiers) or hexagons (first tier). */
  const rosettes = (f: Front, t0: number, t1: number, y: number, pitch: number, hexagon: boolean) => {
    const n = Math.floor((t1 - t0) / pitch), p = (t1 - t0) / n;
    for (let i = 0; i < n; i++) {
      const t = t0 + (i + 0.5) * p, hx = (q: number): P2[] => [[t - 0.5 * q, y], [t - 0.25 * q, y - 0.34 * q], [t + 0.25 * q, y - 0.34 * q], [t + 0.5 * q, y], [t + 0.25 * q, y + 0.34 * q], [t - 0.25 * q, y + 0.34 * q]];
      if (hexagon) { f.face(hx(1), [], 0.06, 'brick'); f.face(hx(0.55), [], 0.11, 'ochre'); }
      else { f.face([[t - 0.34, y], [t, y - 0.3], [t + 0.34, y], [t, y + 0.3]], [], 0.06, 'gold'); }
    }
  };
  const small = (f: Front, h: Hole) => { f.face(outline(h), [], -0.3, 'glass'); };
  /** Attic lights of the first tier: striped wall, deep openings with a red frame. */
  const atticRow = (f: Front, t0: number, t1: number, ts: number[], w: number) => {
    const hs = ts.map(t => ({t, w, y0: course(52), y1: course(56)}));
    banded(f, t0, t1, LEDGE, course(58), 0, hs.map(hole), true);
    for (const h of hs) { reveal(f, h, 0, 0.4, 0); sash(f, h, 0, 0.4, [h.y0 + 0.85], 0.08); }
  };

  const bays = {north: Array.from({length: 7}, (_, k) => 4.0 + 3.1 * k), south: Array.from({length: 8}, (_, k) => 1.75 + 3.21 * k)};
  TIERS.forEach((tier, ti) => {
    const {ring, kind, ks} = tierRing(tier.s, tier.deep, tier.half), H = tier.y1 - tier.y0, y0 = tier.y0;
    ring.forEach((p, i) => {
      const f = face(p, ring[(i + 1) % ring.length]), L = f.len, kd = kind[i];
      if (ti === 0) {
        const y = course(58);
        if (kd === 'block') { const c = centre(ks[i]) - p[0]; atticRow(f, 0, L, [-2.31, -0.77, 0.77, 2.31].map(d => c + d), 1.05); }
        else if (kd === 'bay') atticRow(f, 0, L, [-2.31, -0.77, 0.77, 2.31].map(d => L / 2 + d), 1.05);
        else if (kd === 'north') atticRow(f, 0, L, bays.north.flatMap(t => [t - 0.68, t + 0.68]).map(t => t - tier.s), 0.9);
        else if (kd === 'south') atticRow(f, 0, L, bays.south.slice(1).flatMap(t => [t - 0.68, t + 0.68]).map(t => t - tier.s * 0.45), 0.9);
        else banded(f, 0, L, LEDGE, y, 0, [], true, kd === 'rest' && L > 8 ? 2 : 1);
        f.face(rect(0, L, y, tier.y1), [], 0, 'ochre');
        if (L > 5 && kd !== 'rest') rosettes(f, 0.3, L - 0.3, y + 0.85, 1.25, true);
      } else {
        const hs: Hole[] = kd === 'north' ? bays.north.flatMap(t => [t - 0.62, t + 0.62]).map(t => ({t: t - tier.s, w: 0.86, y0: y0 + 0.5, y1: y0 + 1.15})).filter(h => h.t > 0.8 && h.t < L - 0.8) : [];
        f.wall(rect(0, L, y0, y0 + 1.55), hs, 'stone', 0, 0.3); hs.forEach(h => small(f, h));
        f.face(rect(0, L, y0 + 1.55, tier.y1), [], 0, 'ochre');
        if (L > 5 && kd !== 'rest') rosettes(f, 0.3, L - 0.3, y0 + 2.15, 1.15, false);
      }
    });
    if (ti) cornice(ring, y0 + 1.5, y0 + 1.62, 0.07, 'concrete'); else cornice(ring, course(58) - 0.06, course(58) + 0.1, 0.1, 'concrete');
    cornice(ring, y0 + H - 0.24, y0 + H, 0.3, 'concrete');
    lift(ring, tier.y1 - 0.02, 'slate');
  });

  // --- Vijzelstraat -----------------------------------------------------------------------------------------------------------------------
  const E = face([0, 0], [U1, 0]), G = -0.35, GROUP = 2.87, SLOTS = 3.1;
  const quads = [-2.31, -0.77, 0.77, 2.31];
  for (let k = 0; k < 5; k++) {
    const c = centre(k), mid = k === 2, a0 = k === 0 ? 0 : c - HALF, d1 = k === 4 ? U1 : c + HALF, A1 = c - 4.9, B0 = c - 4.0, B1 = c - (mid ? SLOTS : GROUP), C0 = c + (mid ? SLOTS : GROUP), C1 = c + 4.0, D0 = c + 4.9;
    // piers and the cheeks of what lies between them
    for (const [t0, t1] of [[a0, A1], [B0, B1], [C0, C1], [D0, d1]]) banded(E, t0, t1, BASE, LEDGE);
    for (const t of [A1, C1]) cheek(E, t, BASE, LEDGE, G, 0, 1, 'gold'); for (const t of [B0, D0]) cheek(E, t, BASE, LEDGE, G, 0, -1, 'gold');
    cheek(E, B1, BASE, LEDGE, G, 0, 1); cheek(E, C0, BASE, LEDGE, G, 0, -1);
    // narrow strips with a slit light to each storey
    for (const t of [c - 4.45, c + 4.45]) {
      const hs: Hole[] = mid ? [] : [0, 1, 2, 3].map(j => ({t, w: 0.5, y0: j ? sill(j) : course(1), y1: head(j)}));
      strip(E, t - 0.55, t + 0.55, G, hs);
      for (const h of hs) { reveal(E, h, G, 0.3); sash(E, h, G, 0.3, [(h.y0 + h.y1) / 2], 0.07); }
      // granite lozenges between the lights
      for (let j = 0; j < (mid ? 12 : 4); j++) { const y = mid ? course(2 + 4 * j) : head(j) + 2.5 * C; E.face([[t - 0.36, y], [t, y - 0.36], [t + 0.36, y], [t, y + 0.36]], [], G + 0.06, 'ochre'); }
      // the slit in the basalt below
      const low: Hole = {t, w: 0.36, y0: 3.3, y1: 4.75};
      E.wall(rect(t - 0.55, t + 0.55, 2.95, BASE), [low], 'greyBrick', G, 0.25); E.face(outline(low), [], G - 0.25, 'glass'); grille(E, t - 0.12, t + 0.12, 3.3, 4.7, G - 0.1, 1);
      for (const s of [-1, 1] as const) cheek(E, t + s * 0.45, 2.95, BASE, G, 0, s < 0 ? 1 : -1, 'greyBrick');
      E.quad([t - 0.45, 2.95, G], [t + 0.45, 2.95, G], [t + 0.45, 2.95, 0], [t - 0.45, 2.95, 0], 'concrete');
    }
    for (const [t0, t1] of [[a0, A1], [D0, d1]]) E.face(rect(t0, t1, 2.95, BASE), [], 0, 'greyBrick');
    capPair(E, a0 + (k ? 0 : 0.1), A1, B0, B1, -0.75); capPair(E, C0, C1, D0, d1 - (k < 4 ? 0 : 0.1), -0.75);
    if (!mid) {
      for (const [t0, t1] of [[B0, B1], [C0, C1]]) E.face(rect(t0, t1, 2.95, BASE), [], 0, 'greyBrick');
      const hs: Hole[] = quads.flatMap(d => [0, 1, 2, 3].map(j => ({t: c + d, w: 1.12, y0: j ? sill(j) : 2.95, y1: head(j)})));
      const pan: Region[] = quads.flatMap(d => [0, 1, 2].map(j => ({t0: c + d - 0.56, t1: c + d + 0.56, y0: head(j), y1: sill(j + 1)})));
      banded(E, c - GROUP, c + GROUP, 2.95, LEDGE - 1.35, G, [...hs.map(hole), ...pan]); E.face(rect(c - GROUP, c + GROUP, LEDGE - 1.35, LEDGE), [], G, 'ochre'); E.face(rect(c - GROUP, c + GROUP, 2.5, 2.95), [], G, 'stone');
      for (const h of hs) {
        reveal(E, h, G, 0.5, h.y0 > 3 ? 0.14 : 0);
        if (h.y0 > 3) sash(E, h, G, 0.5); else { sash(E, h, G, 0.5, [4.15, 6.75]); E.box(h.t - h.w / 2, h.t + h.w / 2, BASE + 0.1, sill(0) + 0.12, G - 0.5, G - 0.36, 'frame'); }
      }
      quads.forEach((d, i) => [0, 1, 2].forEach(j => { spandrel(E, c + d, 1.12, j, G); fret(E, c + d - 0.5, c + d + 0.5, head(j) + C + 0.08, head(j) + 4 * C - 0.08, G, (i + j) % 2 === 0); }));
      quads.forEach(d => { wave(E, c + d, 1.49, G); grille(E, c + d - 0.62, c + d + 0.62, 2.98, 5.1, -0.12, 5); });
      for (const s of [-1, 1] as const) cheek(E, c + s * GROUP, 2.95, BASE, G, 0, s < 0 ? 1 : -1, 'greyBrick');
      E.quad([c - GROUP, 2.95, G], [c + GROUP, 2.95, G], [c + GROUP, 2.95, 0], [c - GROUP, 2.95, 0], 'concrete');
      // basalt base with its barred cellar lights
      const low: Hole[] = quads.map(d => ({t: c + d, w: 1.0, y0: 0.5, y1: 1.5}));
      E.wall(rect(a0, d1, 0, 2.95), low, 'greyBrick', 0, 0.3);
      for (const h of low) { E.face(outline(h), [], -0.3, 'glass'); grille(E, h.t - 0.42, h.t + 0.42, 0.55, 1.45, -0.08, 4); }
    }
  }
  // the bays between the blocks
  for (let k = 0; k < 4; k++) {
    const a = centre(k) + HALF, e = centre(k + 1) - HALF, m = (a + e) / 2, w0 = a + RECESS, w1 = e - RECESS;
    fluted(face([a, 0], [w0, -RECESS]), BASE, 5); fluted(face([w1, -RECESS], [e, 0]), BASE, 5);
    const f = face([w0, -RECESS], [w1, -RECESS]), L = f.len, hs: Hole[] = quads.flatMap(d => [0, 1, 2, 3].map(j => ({t: L / 2 + d, w: 1.08, y0: j ? sill(j) : course(1), y1: head(j)})));
    banded(f, 0, L, BASE, LEDGE - 0.12, 0, hs.map(hole));
    for (const h of hs) { reveal(f, h, 0, 0.45); sash(f, h, 0, 0.45); }
    f.box(-0.1, L + 0.1, LEDGE - 0.12, LEDGE + 0.04, -0.3, 0.12, 'concrete');
    // terrace over the ground storey, its lead edge
    lift([[a, 0], [e, 0], [w1, -RECESS], [w0, -RECESS]], BASE, 'slate'); E.box(a - 0.02, e + 0.02, BASE - 0.1, BASE + 0.04, 0, 0.12, 'concrete');
    if (k === 0 || k === 3) {
      // Stadsboekwinkel and the cafe: a metal shopfront with two show windows and a splayed door between them
      const s0 = m - 4.6, s1 = m + 4.6, D = 1.05, top = 4.0, wins: Hole[] = [-2.9, 2.9].map(d => ({t: m + d, w: 3.1, y0: 0.95, y1: 3.75}));
      E.wall(rect(a, e, 0, BASE), [{t: m, w: s1 - s0, y0: 0, y1: top}], 'greyBrick', 0, 0.2);
      E.wall([[s0, 0.0], [m - D, 0], [m - D, 2.75], [m + D, 2.75], [m + D, 0], [s1, 0], [s1, top], [s0, top]], [...wins, {t: m, w: 1.9, y0: 2.95, y1: 3.75}], 'green', -0.12, 0.16);
      for (const h of wins) { E.glaze(h, {frame: 'green', glass: 'glass', depth: 0.16, lights: 2, bar: 0.06}, -0.12); for (let i = 0; i < 10; i++) { const t = h.t - 1.45 + i * 0.29; E.face(rect(t, t + 0.29, 3.42 + (i % 2) * 0.02, 3.68), [], -0.14, i % 2 ? 'white' : 'red'); } E.box(h.t - 1.62, h.t + 1.62, 0.83, 0.95, -0.12, -0.02, 'green'); }
      E.box(m - 0.95, m + 0.95, 2.95, 3.75, -0.28, -0.2, 'concrete'); E.box(m - 0.7, m + 0.7, 3.12, 3.58, -0.2, -0.14, 'green'); E.box(s0, s1, top - 0.14, top, -0.12, 0.06, 'green');
      for (const s of [-1, 1] as const) { const p = E.at(m + s * D, -0.12), q = E.at(m + s * 0.55, -1.02), g = s < 0 ? new Front(b, p, q) : new Front(b, q, p); g.wall(rect(0, g.len, 0, 2.75), [{t: g.len / 2, w: g.len - 0.24, y0: 0.7, y1: 2.6}], 'green', 0, 0.06); g.face(rect(0.12, g.len - 0.12, 0.7, 2.6), [], -0.06, 'glass'); }
      const door: Hole = {t: m, w: 0.9, y0: 0.35, y1: 2.45};
      E.wall(rect(s0, s1, 0, top), [door], 'green', -1.02, 0.06); E.glaze(door, {frame: 'red', glass: 'glass', depth: 0.06, lights: 2, transoms: [0.8, 1.3, 1.8], bar: 0.08}, -1.02);
      E.quad([m - D, 2.75, -0.12], [m + D, 2.75, -0.12], [m + 0.55, 2.75, -1.02], [m - 0.55, 2.75, -1.02], 'concrete'); E.quad([m - 0.55, 0.12, -1.02], [m + 0.55, 0.12, -1.02], [m + D, 0.12, 0.1], [m - D, 0.12, 0.1], 'concrete'); E.quad([m - D, 0, 0.1], [m + D, 0, 0.1], [m + D, 0.12, 0.1], [m - D, 0.12, 0.1], 'concrete');
    } else {
      // open porch: splayed basalt sides, a show window at the back between red banners
      const p0 = a + 0.1, p1 = e - 0.1, q0 = m - 3.2, q1 = m + 3.2, B = -2.5, top = 3.95;
      E.wall([[a, 0], [p0, 0], [p0, top], [p1, top], [p1, 0], [e, 0], [e, BASE], [a, BASE]], [], 'greyBrick');
      const l = face([p0, 0], [q0, B]), r = face([q1, B], [p1, 0]), back = face([q0, B], [q1, B]), W = q1 - q0, win: Hole = {t: W / 2, w: 5.2, y0: 0.12, y1: 3.8};
      for (const s of [l, r]) s.face(rect(0, s.len, 0, top), [], 0, 'greyBrick');
      back.wall(rect(0, W, 0, top), [win], 'greyBrick', 0, 0.12); back.glaze(win, {frame: 'copper', glass: 'glass', depth: 0.12, lights: 2, bar: 0.05});
      for (const t of [0.35, W - 0.35]) back.box(t - 0.25, t + 0.25, 0.12, 3.8, 0, 0.06, 'red');
      E.quad([p0, top, 0], [p1, top, 0], [q1, top, B], [q0, top, B], 'ochre'); E.quad([q0, 0.06, B], [q1, 0.06, B], [p1, 0.06, 0], [p0, 0.06, 0], 'concrete');
    }
  }

  // --- the middle block: portal, tall lights, statues ------------------------------------------------------------------------------------
  {
    const c = centre(2), TOP = course(44), slots: Hole[] = [-2.61, -0.87, 0.87, 2.61].map(d => ({t: c + d, w: 0.74, y0: course(2), y1: TOP}));
    banded(E, c - SLOTS, c + SLOTS, BASE, LEDGE, -0.12, slots.map(hole));
    for (const h of slots) {
      reveal(E, h, -0.12, 0.55); E.face(outline(h), [], -0.67, 'blue');
      for (let j = 0; j < 14; j++) { const y = h.y0 + 0.06 + j * (h.y1 - h.y0) / 14; E.face(rect(h.t - 0.32, h.t + 0.32, y, y + 0.06), [], -0.61, 'dark'); }
      E.box(h.t - 0.36, h.t + 0.36, TOP - 0.02, TOP + 0.26, -0.8, 0.02, 'concrete'); E.box(h.t - 0.44, h.t + 0.44, TOP + 0.26, TOP + 0.52, -0.12, 0.1, 'ochre');
    }
    // granite lozenges up the three shafts, and the statue on each
    for (const t of [c - 1.74, c, c + 1.74]) {
      for (let j = 0; j < 12; j++) { const y = course(2 + 4 * j); E.face([[t - 0.4, y], [t, y - 0.36], [t + 0.4, y], [t, y + 0.36]], [], -0.06, 'ochre'); }
      E.box(t - 0.5, t + 0.5, LEDGE - 0.16, LEDGE + 0.12, -0.7, 0.16, 'concrete'); statue(t, LEDGE + 0.12, -0.15, 2.35, 0);
    }
    E.box(c - SLOTS, c + SLOTS, LEDGE - 0.12, LEDGE + 0.04, -0.7, 0.02, 'concrete');

    // basalt front with the wide niche of the portal
    const n0 = c - 3.0, n1 = c + 3.0, NT = 4.3, N = -0.55, dw = 1.27, dh = 3.1;
    const inner0 = c - 4.0, inner1 = c + 4.0;
    E.wall([[c - HALF, 0], [c - dw - 0.42, 0], [c - dw - 0.42, 2.2], [n0, 2.2], [n0, NT], [n1, NT], [n1, 2.2], [c + dw + 0.42, 2.2], [c + dw + 0.42, 0], [c + HALF, 0], [c + HALF, 2.95], [inner1, 2.95], [inner1, BASE], [inner0, BASE], [inner0, 2.95], [c - HALF, 2.95]], [], 'greyBrick');
    const niche: Hole = {t: c, w: 6.0, y0: 2.2, y1: NT};
    E.rim(outline(niche), N, 0, 'greyBrick', true, (p, q) => Math.abs(p[1] - 2.2) < 1e-6 && Math.abs(q[1] - 2.2) < 1e-6);
    const door: Hole = {t: c, w: 2 * dw, y0: 0.3, y1: dh}, side: Hole[] = [-1, 1].map(s => ({t: c + s * 2.55, w: 0.78, y0: 2.3, y1: 3.12}));
    E.wall([[c - dw - 0.42, 0], [c + dw + 0.42, 0], [c + dw + 0.42, 2.2], [n1, 2.2], [n1, NT], [n0, NT], [n0, 2.2], [c - dw - 0.42, 2.2]], [door, ...side], 'greyBrick', N, 0.35);
    for (const s of [-1, 1] as const) {
      const t = c + s * (dw + 0.42);
      cheek(E, t, 0, 2.2, N, 0, s < 0 ? 1 : -1, 'greyBrick');
      E.quad([Math.min(t, s < 0 ? n0 : n1), 2.2, N], [Math.max(t, s < 0 ? n0 : n1), 2.2, N], [Math.max(t, s < 0 ? n0 : n1), 2.2, 0], [Math.min(t, s < 0 ? n0 : n1), 2.2, 0], 'concrete');
      // the pedestal and its carved figure
      E.box(c + s * (dw + 0.36) - 0.36, c + s * (dw + 0.36) + 0.36, 0.0, 2.14, N, 0.02, 'greyBrick'); E.box(c + s * (dw + 0.36) - 0.4, c + s * (dw + 0.36) + 0.4, 2.14, 2.26, N, 0.07, 'pink');
      E.box(c + s * (dw + 0.36) - 0.33, c + s * (dw + 0.36) + 0.33, 2.26, 4.1, N, N + 0.12, 'pink'); statue(c + s * (dw + 0.36), 2.26, -0.26, 1.95, -s * 0.12);
      // barred light, and the disc over it
      const h = side[s < 0 ? 0 : 1]; E.face(outline(h), [], N - 0.35, 'glass'); grille(E, h.t - 0.36, h.t + 0.36, 2.34, 3.1, N - 0.05, 4); for (const y of [2.72]) E.box(h.t - 0.38, h.t + 0.38, y - 0.025, y + 0.025, N - 0.1, N - 0.04, 'copper');
      E.box(h.t - 0.36, h.t + 0.36, 3.34, 4.12, N, N + 0.08, 'concrete'); E.disc(h.t, 3.73, 0.24, N + 0.13, 'pink', 10);
    }
    // coffered doors
    E.face(outline(door), [], N - 0.35, 'bronze');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = c - dw + (i + 0.5) * dw / 2, y = 0.36 + (j + 0.5) * 0.67; E.slab(rect(t - 0.25, t + 0.25, y - 0.27, y + 0.27), N - 0.35, N - 0.29, 'bronze'); E.face(rect(t - 0.13, t + 0.13, y - 0.15, y + 0.15), [], N - 0.24, 'brick'); }
    E.box(c - dw - 0.2, c + dw + 0.2, 0, 0.36, N - 0.3, -0.1, 'concrete'); E.box(c - dw - 0.4, c + dw + 0.4, 0, 0.15, N, 0.18, 'concrete');
    // name tablet over the doors
    E.box(c - 1.22, c + 1.22, 3.24, 4.05, N, N + 0.14, 'concrete'); E.box(c - 1.12, c + 1.12, 3.34, 3.95, N + 0.14, N + 0.18, 'ochre');
    for (const [s, y] of [['NEDERLANDSCHE', 3.78], ['HANDEL-MAATSCHAPPIJ', 3.5]] as const) for (const g of letterBoxes(s, 0.17, 2.0, 0.03)) {
      const p = g.toNonIndexed(), pos = p.getAttribute('position'), nor = p.getAttribute('normal'), keep: [number, number, number][] = [];
      for (let i = 0; i < pos.count; i += 3) if (nor.getZ(i) > 0.5) for (let q = 0; q < 3; q++) keep.push([c + pos.getX(i + q), y + pos.getY(i + q), N + 0.235]);
      E.tris(keep, 'concrete');
    }
    // the two archive banners stand off the piers
    for (const t of [c - 3.55, c + 3.55]) { E.box(t - 0.03, t + 0.03, 6.3, 11.6, 0.12, 0.85, 'red'); for (const y of [6.35, 11.55]) E.box(t - 0.03, t + 0.03, y - 0.03, y + 0.03, 0, 0.12, 'concrete'); }
  }
  /** A robed standing figure, squared off like the stone ones: robe, folded arms, shoulders, head. */
  function statue(t: number, y: number, o: number, h: number, turn: number, f: Front = E) {
    const lathe = (y0: number, y1: number, a: number, c: number, d: number, dz = 0) => {
      const g = new T.CylinderGeometry(c * h, a * h, (y1 - y0) * h, 6, 1, true); g.scale(1, 1, d); g.rotateY(turn); f.put(g.translate(t + dz * Math.sin(turn), y + (y0 + y1) / 2 * h, o + dz * Math.cos(turn)), 'pink');
    };
    lathe(0, 0.46, 0.13, 0.095, 0.85); lathe(0.46, 0.79, 0.09, 0.135, 0.7); lathe(0.79, 0.86, 0.135, 0.035, 0.7);
    const head3 = new T.SphereGeometry(0.07 * h, 6, 3); head3.scale(0.9, 1.25, 1); f.put(head3.translate(t, y + 0.925 * h, o + 0.02), 'pink');
    // upper arms at the sides, forearms folded across
    const limb = (w: number, hh: number, d: number, dx: number, dy: number, dz: number, tilt = 0) => { const g = new T.BoxGeometry(w * h, hh * h, d * h); g.rotateZ(tilt); g.translate(dx * h, 0, dz * h); g.rotateY(turn); f.put(g.translate(t, y + dy * h, o), 'pink'); };
    for (const q of [-1, 1]) limb(0.045, 0.22, 0.07, q * 0.135, 0.69, 0.02, q * 0.12);
    limb(0.27, 0.05, 0.07, 0, 0.59, 0.085);
  }

  // --- canted corners with their reliefs --------------------------------------------------------------------------------------------------
  for (const f of [face([U1, 0], [NORTH, -V0]), face([SOUTH, -V0], [0, 0])]) {
    const L = f.len, m = L / 2;
    f.face(rect(0, L, 0, BASE), [], 0, 'greyBrick'); fluted(f, BASE, 7);
    f.box(m - 1.05, m + 1.05, 2.2, 2.75, 0, 0.42, 'pink'); f.box(m - 1.05, m + 1.05, 2.75, 5.35, 0, 0.12, 'pink');
    for (const d of [-0.66, 0, 0.66]) statue(m + d, 2.75, 0.24, 2.4, d * 0.15, f);
    f.box(m - 0.95, m + 0.95, 3.75, 3.95, 0.3, 0.44, 'pink');
  }

  // --- Keizersgracht and the south side ----------------------------------------------------------------------------------------------------
  /** Window pairs between full-height piers. */
  const pairs = (f: Front, ts: number[], piers: [number, number][], striped: boolean, detail: boolean) => {
    const t0 = piers[0][0], t1 = piers[piers.length - 1][1], g = -0.45, side: Col | undefined = striped ? undefined : 'gold';
    for (const [p, q] of piers) {
      banded(f, p, q, BASE, LEDGE); f.face(rect(p, q, 2.95, BASE), [], 0, 'greyBrick');
      if (p > t0) { cheek(f, p, BASE, LEDGE, g, 0, -1, side); cheek(f, p, 2.95, BASE, g, 0, -1, 'greyBrick'); }
      if (q < t1) { cheek(f, q, BASE, LEDGE, g, 0, 1, side); cheek(f, q, 2.95, BASE, g, 0, 1, 'greyBrick'); }
    }
    for (const t of ts) {
      const i = piers.findIndex(p => p[0] > t), a = piers[i - 1][1], e = piers[i][0], w = (e - a) / 2 - 0.21, m = (a + e) / 2, hs: Hole[] = [-1, 1].flatMap(s => [0, 1, 2, 3].map(j => ({t: m + s * (0.21 + w / 2), w, y0: j ? sill(j) : 2.95, y1: head(j)})));
      const pan: Region[] = [0, 1, 2].map(j => ({t0: a, t1: e, y0: head(j), y1: sill(j + 1)}));
      banded(f, a, e, 2.95, LEDGE - 1.35, g, [...hs.map(hole), ...pan], false, striped ? 1 : 2); f.face(rect(a, e, LEDGE - 1.35, LEDGE), [], g, 'ochre'); f.face(rect(a, e, 2.5, 2.95), [], g, 'stone');
      for (const h of hs) { reveal(f, h, g, 0.45, 0); sash(f, h, g, 0.45, h.y0 > 3 ? undefined : [4.15, 6.75]); if (h.y0 < 3) f.box(h.t - w / 2, h.t + w / 2, BASE + 0.1, sill(0) + 0.12, g - 0.45, g - 0.32, 'frame'); }
      [0, 1, 2].forEach(j => {
        spandrel(f, m, e - a, j, g); f.box(a, e, sill(j + 1) - 0.14, sill(j + 1), g, g + 0.14, 'concrete');
        const y0 = head(j) + C + 0.08, y1 = head(j) + 4 * C - 0.08, turn = (j + i) % 2 === 0;
        if (turn) fret(f, t - 1.08, t + 1.08, y0, y1, g, true); else { fret(f, t - 1.08, t - 0.12, y0, y1, g, false); fret(f, t + 0.12, t + 1.08, y0, y1, g, false); }
      });
      for (const d of [-0.62, 0.62]) wave(f, t + d, 1.2, g);
      if (detail) for (const d of [-0.68, 0.68]) grille(f, t + d - 0.5, t + d + 0.5, 2.98, 5.1, -0.1, 4);
      f.quad([a, 2.95, g], [e, 2.95, g], [e, 2.95, 0], [a, 2.95, 0], 'concrete');
    }
    const low: Hole[] = ts.flatMap(t => [-0.6, 0.6].map(d => ({t: t + d, w: 0.8, y0: 0.5, y1: 1.45})));
    f.wall(rect(t0, t1, 0, 2.95), low, 'greyBrick', 0, 0.3); for (const h of low) { f.face(outline(h), [], -0.3, 'glass'); grille(f, h.t - 0.34, h.t + 0.34, 0.55, 1.4, -0.08, 3); }
  };
  /** Pier, slit strip, pier: the end of a side front. */
  const endStrip = (f: Front, t0: number, t1: number) => {
    const m = (t0 + t1) / 2, g = -0.3, hs: Hole[] = [0, 1, 2, 3].map(j => ({t: m, w: 0.46, y0: j ? sill(j) : course(1), y1: head(j)})), low: Hole = {t: m, w: 0.4, y0: 3.3, y1: 4.75};
    strip(f, t0 - 0.15, t1 + 0.15, g, hs); for (const h of hs) { reveal(f, h, g, 0.3); sash(f, h, g, 0.3, [(h.y0 + h.y1) / 2], 0.07); }
    f.wall(rect(t0 - 0.15, t1 + 0.15, 0, BASE), [low], 'greyBrick', g, 0.25); f.face(outline(low), [], g - 0.25, 'glass'); grille(f, m - 0.15, m + 0.15, 3.3, 4.7, g - 0.1, 1);
    cheek(f, t0, BASE, LEDGE, g, 0, 1, 'gold'); cheek(f, t1, BASE, LEDGE, g, 0, -1, 'gold'); cheek(f, t0, 0, BASE, g, 0, 1, 'greyBrick'); cheek(f, t1, 0, BASE, g, 0, -1, 'greyBrick');
  };
  const pier = (f: Front, t0: number, t1: number) => { banded(f, t0, t1, BASE, LEDGE); f.face(rect(t0, t1, 0, BASE), [], 0, 'greyBrick'); };

  const Nf = face([NORTH, -V0], [NORTH, WING_N]), NL = Nf.len;
  const np: [number, number][] = [[1.95, 2.8], ...Array.from({length: 7}, (_, k) => [5.2 + 3.1 * k, 5.9 + 3.1 * k] as [number, number])];
  pier(Nf, 0, 1.15); endStrip(Nf, 1.15, 1.95); pairs(Nf, bays.north, np, true, true);
  capPair(Nf, 0.1, 1.15, 1.95, 2.75, -0.75); for (const [p, q] of np.slice(1, -1)) capital(Nf, p, q, LEDGE, 25.8, -0.72);
  {
    // oriel over the gateway, then the west end
    const o0 = 24.5, o1 = 27.7, m = (o0 + o1) / 2, gate: Hole = {t: m, w: 2.5, y0: 0, y1: 3.1, rise: 0.75};
    Nf.wall(rect(o0, o1, 0, BASE), [gate], 'greyBrick', 0, 0.7);
    Nf.face(outline(gate), [], -0.7, 'green'); for (const s of [-1, 1]) { Nf.box(Math.min(m + s * 0.04, m + s * 1.1), Math.max(m + s * 0.04, m + s * 1.1), 0.05, 2.25, -0.7, -0.62, 'bronze'); Nf.box(m + s * 0.57 - 0.36, m + s * 0.57 + 0.36, 1.2, 2.05, -0.62, -0.57, 'bronze'); } Nf.box(m - 1.25, m + 1.25, 2.28, 2.42, -0.7, -0.6, 'concrete');
    banded(Nf, o0, o1, BASE, LEDGE);
    const plan: P2[] = [[-1.5, 0], [-1.05, 0.52], [-0.38, 0.8], [0.38, 0.8], [1.05, 0.52], [1.5, 0]], rows = [[5.95, 7.92], [9.73, 12.27], [14.08, 16.62], [18.43, 20.97]];
    for (let i = 0; i < 5; i++) {
      const [a, e] = [plan[i], plan[i + 1]], g = new Front(b, Nf.at(m + a[0], a[1]), Nf.at(m + e[0], e[1])), L = g.len, hs: Hole[] = rows.map(([y0, y1]) => ({t: L / 2, w: L - 0.14, y0, y1}));
      banded(g, 0, L, 4.7, LEDGE - 0.6, 0, hs.map(hole));
      g.face(rect(0, L, 3.75, 4.7), [], 0, 'greyBrick'); if (i > 0 && i < 4) { g.box(L / 2 - 0.2, L / 2 + 0.2, 4.0, 4.5, 0, 0.05, 'glass'); g.box(L / 2 - 0.02, L / 2 + 0.02, 3.95, 4.55, 0.05, 0.1, 'copper'); }
      for (const h of hs) { g.rim(outline(h), -0.1, 0, 'frame', true); g.glaze(h, {frame: 'frame', glass: 'glass', depth: 0.1, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.5], bar: 0.08}); g.box(0, L, h.y0 - 0.14, h.y0, 0, 0.1, 'concrete'); }
      g.box(-0.03, L + 0.03, LEDGE - 0.6, LEDGE - 0.4, 0, 0.1, 'concrete');
    }
    for (const [y, c] of [[3.75, 'greyBrick'], [LEDGE - 0.4, 'concrete']] as const) { const pts = plan.map(p => Nf.at(m + p[0], p[1])), up = y > 9; for (let i = 1; i < 5; i++) { const t = [pts[0], pts[i], pts[i + 1]].map(p => [p[0], y, p[1]] as [number, number, number]); if (up) roof(b, t, c); else { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([t[0], t[2], t[1]].flat(), 3)); g.computeVertexNormals(); b.add(g, c); } } }
    pier(Nf, o1, 28.1); endStrip(Nf, 28.1, 28.8); pier(Nf, 28.8, NL); capPair(Nf, 27.35, 28.1, 28.8, NL - 0.1, -0.75); capital(Nf, 24.0, 24.5, LEDGE, 25.8, -0.72);
  }

  const Sf = face([SOUTH, WING_S], [SOUTH, -V0]), SL = Sf.len;
  const sp: [number, number][] = [[0, 0.49], ...Array.from({length: 8}, (_, k) => [3.0 + 3.21 * k, 3.7 + 3.21 * k] as [number, number])];
  pairs(Sf, bays.south, sp, false, false); for (const [p, q] of sp.slice(1, -1)) capital(Sf, p, q, LEDGE, 25.8, -0.72);
  endStrip(Sf, 26.17, 26.95); pier(Sf, 26.95, SL); capPair(Sf, 25.47, 26.17, 26.95, SL - 0.1, -0.75);
  { // the staff door, with its stepped lintel
    const t = bays.south[7]; Sf.box(t - 0.75, t + 0.75, 0, 2.5, 0, 0.12, 'greyBrick'); Sf.box(t - 0.95, t + 0.95, 2.5, 2.8, 0, 0.18, 'concrete'); Sf.box(t - 0.5, t + 0.5, 0.1, 2.3, 0.12, 0.17, 'bronze');
  }

  // --- wings and courtyard: broad courses, window pairs above the neighbours' roofs ------------------------------------------------------------
  const plain = (f: Front, from: number) => {
    const n = Math.floor((f.len - 1.6) / 3.2), hs: Hole[] = [];
    for (let i = 0; i < n; i++) for (let j = from; j < 4; j++) hs.push({t: f.len / 2 + (i - (n - 1) / 2) * 3.2, w: 2.1, y0: sill(j), y1: head(j)});
    banded(f, 0, f.len, BASE, LEDGE, 0, hs.map(hole), false, 6); f.face(rect(0, f.len, 0, BASE), [], 0, 'greyBrick');
    for (const h of hs) { reveal(f, h, 0, 0.25, 0); f.face(outline(h), [], -0.25, 'frame'); for (const d of [-0.5, 0.5]) f.face(rect(h.t + d - 0.44, h.t + d + 0.44, h.y0 + 0.1, h.y1 - 0.1), [], -0.2, 'glass'); }
  };
  plain(face([NORTH, WING_N], [85.3, WING_N]), 3); plain(face([85.3, WING_N], [85.3, COURT]), 1); plain(face([85.3, COURT], [13.8, COURT]), 0); plain(face([13.8, COURT], [13.8, WING_S]), 1); plain(face([13.8, WING_S], [SOUTH, WING_S]), 3);

  // --- the top of the main wall, and what stands on the roof ------------------------------------------------------------------------------------
  const deck: P2[] = [[0, 0]];
  for (let k = 0; k < 4; k++) { const a = centre(k) + HALF, e = centre(k + 1) - HALF; deck.push([a, 0], [a + RECESS, -RECESS], [e - RECESS, -RECESS], [e, 0]); }
  deck.push([U1, 0], [NORTH, -V0], [NORTH, -V0 - 2.8], [NORTH - 0.44, -V0 - 2.8], [NORTH - 0.44, -V0 - 24.5], [NORTH, -V0 - 24.5], [NORTH, WING_N], [85.3, WING_N], [85.3, COURT], [13.8, COURT], [13.8, WING_S], [SOUTH, WING_S], [SOUTH, WING_S + 0.49], [SOUTH + 0.44, WING_S + 0.49], [SOUTH + 0.44, WING_S + 25.47], [SOUTH, WING_S + 25.47], [SOUTH, -V0]);
  lift(deck, LEDGE, 'concrete');
  for (const [u0, u1] of [[12.5, 44], [54.7, 88]]) {
    // glazed saddles over the light courts
    const v0 = -18.8, v1 = -8.6, vr = -13.6, y = 34.2, r = 37.1, i = 5.2, q = (u: number, h: number, v: number): [number, number, number] => { const [x, z] = P(u, v); return [x, h, z]; };
    roof(b, [q(u0, y, v1), q(u1, y, v1), q(u1 - i, r, vr), q(u0 + i, r, vr)], 'canopyGlass'); roof(b, [q(u0, y, v0), q(u1, y, v0), q(u1 - i, r, vr), q(u0 + i, r, vr)], 'canopyGlass');
    roof(b, [q(u0, y, v0), q(u0, y, v1), q(u0 + i, r, vr)], 'canopyGlass'); roof(b, [q(u1, y, v0), q(u1, y, v1), q(u1 - i, r, vr)], 'canopyGlass');
  }
  for (const [u0, u1, v0, v1, y] of [[9, 21.4, -25.4, -19, 36.65], [78.6, 92, -25.4, -19, 36.7], [46.3, 53.2, -18.2, -10.3, 36.4]]) {
    const ring: P2[] = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    ring.forEach((p, i) => { const f = face(p, ring[(i + 1) % 4]); f.face(rect(0, f.len, 34.2, y), [], 0, 'stone'); }); cornice(ring, y - 0.2, y, 0.2, 'concrete'); lift(ring, y - 0.02, 'slate');
  }
  { const p = face([92, -9], [93, -9]); p.column(0, 0, 34.2, 45, 0.09, 'white', 6); }
}
