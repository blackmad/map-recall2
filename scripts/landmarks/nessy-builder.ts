/**
 * Nessy, The Boat (Amstelveld, Prinsengracht; Tijmen Ploeg Architecten): a low, sculpted Corten-steel houseboat.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), 2023-01/03 (TMX7316010203-002952_pano_0003_001013, -002988_pano_0019_000285)
 * and 2025-06/07 (recording_2025-06-16_06-42-40_01507..01509, recording_2025-07-14_05-25-22_00737/00738), all from the Amstelveld
 * quay (north) side or the Reguliersgracht bridge:
 *  - one continuous rust-brown Corten shell, round in section, rising straight out of the water: no separate hull or cabin;
 *  - in elevation two lobes: a long main hump (~2.9 m above the quay at its crown, scaled by its ~0.25 m portholes) and, past a pinched waist, a lower rounded
 *    lobe at the east end, which closes in a round cap;
 *  - the west end is a hood: the shell stops in a thick rim over a recessed glazed end wall with vertical mullions and a small
 *    timber deck at its foot;
 *  - quay side: a door outlined by seams in the main hump with two small round portholes, and two curved brushed-steel shrouds
 *    standing proud of the shell, one near the west nose and one at the east lobe;
 *  - one flat elliptical skylight with a steel rim on the quay-side slope of the nose.
 * Not photographed: the canal (south) side, which has no water-level panorama after 2021; it is modelled as plain shell.
 * Everything here is either seen in those frames or the plain continuation of the shell.
 */
import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import type { BoatFrame, Colour, V3 } from './houseboat-kit';

type Knot = readonly [number, number];

/** Monotone cubic (Fritsch-Carlson) through `knots` [x, y], x ascending: no overshoot between control heights. */
export function monotoneCurve(knots: readonly Knot[]): (x: number) => number {
  const n = knots.length;
  const xs = knots.map(k => k[0]);
  const ys = knots.map(k => k[1]);
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const tau = 3 / Math.sqrt(h); m[i] = tau * a * d[i]; m[i + 1] = tau * b * d[i]; }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const hgt = xs[i + 1] - xs[i], t = (x - xs[i]) / hgt, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * hgt * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * hgt * m[i + 1];
  };
}

/** Indexed grid surface (rows x cols of points) with smooth vertex normals, wound so faces point along `outward(p)`. */
export function gridSurface(rows: V3[][], outward: (p: V3) => V3): T.BufferGeometry {
  const R = rows.length, C = rows[0].length;
  const pos: number[] = [];
  for (const row of rows) for (const p of row) pos.push(p[0], p[1], p[2]);
  // Decide the winding from the grid's middle cell.
  const r = Math.floor((R - 1) / 2), c = Math.floor((C - 1) / 2);
  const a = rows[r][c], b = rows[r][c + 1], d = rows[r + 1][c];
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const o = outward(a);
  const flip = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0;
  const idx: number[] = [];
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < C - 1; j++) {
      const p00 = i * C + j, p01 = i * C + j + 1, p10 = (i + 1) * C + j, p11 = (i + 1) * C + j + 1;
      if (flip) idx.push(p00, p10, p01, p01, p10, p11);
      else idx.push(p00, p01, p10, p01, p11, p10);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return dropDegenerate(g);
}

/** Non-indexed copy without zero-area triangles (the shell's closing pole), keeping the smooth normals. */
function dropDegenerate(g: T.BufferGeometry): T.BufferGeometry {
  const ni = g.toNonIndexed();
  const p = ni.getAttribute('position').array as Float32Array;
  const nn = ni.getAttribute('normal').array as Float32Array;
  const keepP: number[] = [], keepN: number[] = [];
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2];
    const bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * cx + cy * cy + cz * cz < 1e-10) continue;
    for (let k = 0; k < 9; k++) { keepP.push(p[i + k]); keepN.push(nn[i + k]); }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(keepP, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(keepN, 3));
  return out;
}

/** Flat-shaded triangle list (caps, rims, plates) wound toward `hint`. */
class Tris {
  pos: number[] = [];
  tri(a: V3, b: V3, c: V3, hint: V3): void {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-12) return;
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) this.pos.push(...a, ...c, ...b);
    else this.pos.push(...a, ...b, ...c);
  }
  quad(a: V3, b: V3, c: V3, d: V3, hint: V3): void { this.tri(a, b, c, hint); this.tri(a, c, d, hint); }
  geometry(): T.BufferGeometry {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    return g;
  }
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Measured shape of the shell, metres above the water and across the beam, by u = 0 (west hood) .. 1 (east cap). */
export const NESSY_SHAPE = {
  /** Keel line at the waterline: the shell rises straight out of the water (the game's water plane hides the joint). */
  keelY: 0,
  /** Crown height above water, scaled from photo 01508 (quay ~0.9 m above water, portholes ~0.25 m): nose 2.2-2.85, main hump 3.8,
   *  waist 2.9, east lobe 3.2. */
  crown: [[0, 2.2], [0.05, 2.6], [0.14, 2.85], [0.26, 3.35], [0.38, 3.8], [0.46, 3.75], [0.55, 3.45], [0.63, 2.95], [0.67, 2.88], [0.76, 3.1], [0.84, 3.2], [0.92, 3.0], [1, 2.7]] as const,
  /** Half-beam as a share of the footprint half-width: the waist pinches where the lobes meet. */
  beam: [[0, 0.95], [0.06, 1], [0.45, 1], [0.56, 0.96], [0.65, 0.8], [0.72, 0.86], [0.84, 0.92], [1, 0.92]] as const,
  /** The east cap closes over the last share of the length. */
  capFrom: 0.9,
  /** Section exponents: sides fuller than a circle near the water, round crown. */
  sideExp: 0.55,
  crownExp: 0.85,
  /** West hood: rim thickness and how far the glazed end wall sits inside the rim. */
  hoodRim: 0.09,
  hoodRecess: 0.5,
  deckY: 0.5,
};

export function buildNessy(f: BoatFrame, b: BuildingTools): void {
  const S = NESSY_SHAPE;
  const L = f.L;
  // +s points east when ux > 0; the west end is the hood. +t points north (the Amstelveld quay) when ux > 0.
  const sWest = f.ux > 0 ? -L / 2 : L / 2;
  const sEast = -sWest;
  const quay: 1 | -1 = f.ux > 0 ? 1 : -1;
  const sOf = (u: number) => sWest + (sEast - sWest) * u;
  const crown = monotoneCurve(S.crown);
  const beam = monotoneCurve(S.beam);
  const halfW = f.W / 2;

  const capK = (u: number) => (u <= S.capFrom ? 1 : Math.sqrt(Math.max(0, 1 - ((u - S.capFrom) / (1 - S.capFrom)) ** 2)));
  /** Shell point at length u, around-angle phi (0 = waterline on +t side, pi/2 = crown, pi = waterline on -t side), offset along the normal. */
  const raw = (u: number, phi: number): V3 => {
    const k = capK(u);
    const w = halfW * beam(u) * k;
    const top = S.keelY + (crown(u) - S.keelY) * Math.pow(k, 0.45);
    const c = Math.cos(phi), s = Math.max(0, Math.sin(phi));
    const t = w * Math.sign(c) * Math.pow(Math.abs(c), S.sideExp);
    const y = S.keelY + (top - S.keelY) * Math.pow(s, S.crownExp);
    return f.pt(sOf(u), y, t);
  };
  const centreAt = (u: number): V3 => f.pt(sOf(Math.min(0.97, Math.max(0.03, u))), 0.6, 0);
  const normalAt = (u: number, phi: number): V3 => {
    const du = 0.002, dp = 0.01;
    const n = unit(cross(sub(raw(Math.min(1, u + du), phi), raw(Math.max(0, u - du), phi)), sub(raw(u, phi + dp), raw(u, phi - dp))));
    const p = raw(u, phi);
    const o = sub(p, centreAt(u));
    return n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
  };
  const at = (u: number, phi: number, off = 0): V3 => (off === 0 ? raw(u, phi) : add(raw(u, phi), normalAt(u, phi), off));
  /** Around-angle on the given side (+1 = +t) for a vertical share th in [0 (waterline), 1 (crown)]. */
  const phiOn = (side: 1 | -1, th: number) => (side > 0 ? th * Math.PI / 2 : Math.PI - th * Math.PI / 2);
  /** Vertical share th whose point at u stands at height y (bisection; the section rises monotonically). */
  const thAtY = (u: number, y: number) => {
    let lo = 0, hi = 1;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (raw(u, phiOn(1, m))[1] < y) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const outward = (u: number) => (p: V3) => sub(p, centreAt(u));

  // 1. The Corten shell: one smooth loft, 150 stations x 44 around.
  const NU = 150, NP = 44;
  const us = Array.from({ length: NU + 1 }, (_, i) => {
    const x = i / NU;
    return x; // even spacing; the cap is dense enough at 0.1 m per station
  });
  const phis = Array.from({ length: NP + 1 }, (_, j) => (j / NP) * Math.PI);
  const shellRows = us.map(u => phis.map(p => raw(u, p)));
  const shell = gridSurface(shellRows, p => {
    // outward from the shell's own axis at that station
    const s = (p[0] - f.cx) * f.ux + (p[2] - f.cz) * f.uz;
    const u = Math.min(0.97, Math.max(0.03, (s - sWest) / (sEast - sWest)));
    return sub(p, centreAt(u));
  });
  b.add(shell, 'copper');
  // Bottom plate under water, closing the loft.
  {
    const bot = new Tris();
    for (let i = 0; i < NU; i++) {
      bot.quad(shellRows[i][0], shellRows[i + 1][0], shellRows[i + 1][NP], shellRows[i][NP], [0, -1, 0]);
    }
    b.add(bot.geometry(), 'copper');
  }

  // 2. West hood: the shell's rim, its inner face back to the glazed end wall, the timber deck and the glazing.
  const uRecess = S.hoodRecess / L;
  const innerRows: V3[][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = (uRecess * i) / 8;
    innerRows.push(phis.map(p => at(u, p, -S.hoodRim)));
  }
  b.add(gridSurface(innerRows, p => {
    const s = (p[0] - f.cx) * f.ux + (p[2] - f.cz) * f.uz;
    const u = Math.min(0.97, Math.max(0.03, (s - sWest) / (sEast - sWest)));
    return sub(centreAt(u), p); // faces the hollow
  }), 'copper');
  {
    const rim = new Tris();
    const westHint: V3 = sub(f.pt(sWest, 0, 0), f.pt(sEast, 0, 0));
    for (let j = 0; j < NP; j++) rim.quad(shellRows[0][j], shellRows[0][j + 1], innerRows[0][j + 1], innerRows[0][j], westHint);
    // Below the deck the hood is closed by a plate at the rim (the hull under the terrace).
    const yDeck = S.deckY;
    const plate: V3[] = [];
    for (let j = 0; j <= NP; j++) {
      const p = innerRows[0][j];
      if (p[1] <= yDeck) plate.push(p);
    }
    const left = plate.filter((_, k) => k < plate.length / 2), right = plate.filter((_, k) => k >= plate.length / 2);
    const tL = (p: V3) => (p[0] - f.cx) * f.uz - (p[2] - f.cz) * f.ux;
    const deckL = left.length ? f.pt(sOf(0), yDeck, tL(left[left.length - 1])) : null;
    const deckR = right.length ? f.pt(sOf(0), yDeck, tL(right[0])) : null;
    if (deckL && deckR) {
      const poly = [...left, deckL, deckR, ...right];
      const c0 = f.pt(sOf(0), (S.keelY + yDeck) / 2, 0);
      for (let k = 0; k < poly.length; k++) rim.tri(c0, poly[k], poly[(k + 1) % poly.length], westHint);
    }
    b.add(rim.geometry(), 'copper');
  }
  // Glazed end wall at the back of the recess: arch-shaped, vertical mullions on ~0.45 m centres, a frame round it.
  {
    const ring = innerRows[innerRows.length - 1];
    const uG = uRecess;
    const sG = sOf(uG);
    const westDir = Math.sign(sWest - sEast);
    const tOf = (p: V3) => (p[0] - f.cx) * f.uz - (p[2] - f.cz) * f.ux;
    // Section outline of the recess (t, y) above the deck, inset for the frame.
    const outline = ring.map(p => [tOf(p), p[1]] as [number, number]).filter(([, y]) => y >= S.deckY);
    const topAt = (t: number) => {
      let best = S.deckY;
      for (let k = 0; k < ring.length - 1; k++) {
        const [t0, y0] = [tOf(ring[k]), ring[k][1]], [t1, y1] = [tOf(ring[k + 1]), ring[k + 1][1]];
        if ((t0 - t) * (t1 - t) <= 0 && t0 !== t1) best = Math.max(best, y0 + ((y1 - y0) * (t - t0)) / (t1 - t0));
      }
      return best;
    };
    const tMax = Math.max(...outline.map(o => Math.abs(o[0])));
    // Dark interior plate behind the arch, glass at the wall line, light frames and mullions (photo c-west) 3-7 cm in front.
    const plate = new Tris();
    const glass = new Tris();
    const eastHint: V3 = sub(f.pt(sEast, 0, 0), f.pt(sWest, 0, 0));
    const westHint: V3 = [-eastHint[0], -eastHint[1], -eastHint[2]];
    const nT = 24;
    const sPlate = sG - 0.12 * westDir; // dark interior plate behind the glass
    const sGlass = sG + 0.04 * westDir;
    for (let k = 0; k < nT; k++) {
      const t0 = -tMax + (2 * tMax * k) / nT, t1 = -tMax + (2 * tMax * (k + 1)) / nT;
      const y0 = topAt(t0), y1 = topAt(t1);
      const g0 = Math.max(S.deckY + 0.1, y0 - 0.1), g1 = Math.max(S.deckY + 0.1, y1 - 0.1);
      const ti0 = Math.sign(t0) * Math.min(Math.abs(t0), tMax - 0.08), ti1 = Math.sign(t1) * Math.min(Math.abs(t1), tMax - 0.08);
      glass.quad(f.pt(sGlass, S.deckY + 0.1, ti0), f.pt(sGlass, S.deckY + 0.1, ti1), f.pt(sGlass, g1, ti1), f.pt(sGlass, g0, ti0), westHint);
    }
    // The plate spans the shell's own section where it stands, so it closes the hollow against the shell.
    {
      const uP = (sPlate - sWest) / (sEast - sWest);
      const sec = phis.map(ph => raw(uP, ph)).filter(p => p[1] >= S.deckY);
      const tA = tOf(sec[0]), tB = tOf(sec[sec.length - 1]);
      const poly = [f.pt(sPlate, S.deckY, tA), ...sec.map(p => f.pt(sPlate, p[1], tOf(p))), f.pt(sPlate, S.deckY, tB)];
      const c0 = f.pt(sPlate, S.deckY + 0.6, 0);
      for (let k = 0; k < poly.length; k++) plate.tri(c0, poly[k], poly[(k + 1) % poly.length], westHint);
    }
    b.add(plate.geometry(), 'greyBrick');
    b.add(glass.geometry(), 'glass');
    const sBar = sG + 0.07 * westDir;
    const nM = Math.max(3, Math.round((2 * tMax) / 0.45));
    for (let k = 0; k <= nM; k++) {
      const t = -tMax + 0.08 + ((2 * tMax - 0.16) * k) / nM;
      const h = topAt(t) - S.deckY;
      if (h < 0.3) continue;
      const [x, z] = f.at(sBar, t);
      b.box(x, S.deckY, z, 0.06, h, 0.08, 'frame', f.ang);
    }
    // Sill and transom bars
    for (const y of [S.deckY + 0.02, S.deckY + 2.0]) {
      const half = (() => { let lo = 0, hi = tMax; for (let i = 0; i < 25; i++) { const m = (lo + hi) / 2; if (topAt(m) > y + 0.05) lo = m; else hi = m; } return lo; })();
      if (half < 0.3) continue;
      const [x, z] = f.at(sBar, 0);
      b.box(x, y, z, 2 * half, 0.07, 0.08, 'frame', f.ang);
    }
    // Timber terrace deck between the rim and the glazing.
    const dL = Math.abs(sG - sOf(0));
    const [dx, dz] = f.at((sG + sOf(0)) / 2, 0);
    const deckHalf = Math.min(...[0, 0.5, 1].map(q => {
      const r = innerRows[Math.round(q * (innerRows.length - 1))];
      const ts = r.filter(p => Math.abs(p[1] - S.deckY) < 0.25).map(p => Math.abs(tOf(p)));
      return ts.length ? Math.min(...ts) : tMax;
    }));
    b.box(dx, S.deckY - 0.08, dz, 2 * (deckHalf - 0.04), 0.08, dL - 0.03, 'ochre', f.ang);
  }

  // 3. Quay side: door with seam-outlined leaf, two portholes, two brushed-steel shrouds; skylight on the crown.
  /** Closed curved slab over the shell between u0..u1 and heights y0..y1 on `side`, from offIn (buried) to offOut. */
  const patch = (side: 1 | -1, u0: number, u1: number, y0: number, y1: number, offOut: number, offIn: number, col: Colour) => {
    const nu = Math.max(3, Math.ceil(((u1 - u0) * L) / 0.08)), nv = 10;
    const grid = (off: number) =>
      Array.from({ length: nu + 1 }, (_, i) => {
        const u = u0 + ((u1 - u0) * i) / nu;
        const a = thAtY(u, y0), c = thAtY(u, Math.min(y1, raw(u, Math.PI / 2)[1] - 0.05));
        return Array.from({ length: nv + 1 }, (_, j) => at(u, phiOn(side, a + ((c - a) * j) / nv), off));
      });
    const out = grid(offOut), inn = grid(offIn);
    const t = new Tris();
    const mid = u0 + (u1 - u0) / 2;
    const ctr = centreAt(mid);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      t.quad(out[i][j], out[i + 1][j], out[i + 1][j + 1], out[i][j + 1], sub(out[i][j], ctr));
    }
    // edges
    const edge = (a: V3[], b2: V3[], hint: V3) => { for (let k = 0; k < a.length - 1; k++) t.quad(a[k], a[k + 1], b2[k + 1], b2[k], hint); };
    const dirU = unit(sub(f.pt(sOf(1), 0, 0), f.pt(sOf(0), 0, 0)));
    edge(out[0], inn[0], [-dirU[0], -dirU[1], -dirU[2]]);
    edge(out[nu], inn[nu], dirU);
    edge(out.map(r => r[0]), inn.map(r => r[0]), [0, -1, 0]);
    edge(out.map(r => r[nv]), inn.map(r => r[nv]), [0, 1, 0]);
    b.add(t.geometry(), col);
  };
  /** Flat disc + ring laid on the shell around (u, th), radius in metres. */
  const roundel = (side: 1 | -1, u: number, y: number, r: number, base: number) => {
    const th = thAtY(u, y);
    const p = at(u, phiOn(side, th), base);
    const n = normalAt(u, phiOn(side, th));
    const g = new T.CylinderGeometry(r - 0.02, r - 0.02, 0.05, 18);
    const ring = new T.TorusGeometry(r, 0.03, 6, 18);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...n));
    g.applyQuaternion(q);
    ring.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...n)));
    const gp = add(p, n, 0.0);
    b.add(g, 'glass', gp[0], gp[1], gp[2]);
    const rp = add(p, n, 0.03);
    b.add(ring, 'concrete', rp[0], rp[1], rp[2]);
  };

  const uDoor0 = 0.44, uDoor1 = 0.5;
  patch(quay, uDoor0, uDoor1, 0.95, 2.95, 0.05, -0.06, 'copper'); // door leaf, its edges read as the seams
  roundel(quay, uDoor0 + 0.3 * (uDoor1 - uDoor0), 2.35, 0.13, 0.05);
  roundel(quay, uDoor0 - 0.03, 2.35, 0.13, 0.0);
  patch(quay, 0.18, 0.24, 0.3, 2.1, 0.09, -0.04, 'concrete'); // west steel shroud
  patch(quay, 0.86, 0.9, 0.3, 2.3, 0.09, -0.04, 'concrete'); // east steel shroud

  // Elliptical skylight on the nose, just west of the steel shroud: steel-rimmed flat glass, ~1.1 x 0.75 m.
  {
    const uc = 0.13, th = 0.84;
    const pc = at(uc, phiOn(quay, th));
    const n = normalAt(uc, phiOn(quay, th));
    const along = unit(sub(raw(uc + 0.01, phiOn(quay, th)), raw(uc - 0.01, phiOn(quay, th))));
    const across = unit(cross(n, along));
    const A = 0.55, B = 0.38, segs = 28;
    const rimT = new Tris(), glassT = new Tris();
    const pt = (a: number, k: number, off: number): V3 => add(add(add(pc, along, Math.cos(a) * A * k), across, Math.sin(a) * B * k), n, off);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * 2 * Math.PI, a1 = ((i + 1) / segs) * 2 * Math.PI;
      // rim: top annulus 6 cm proud, outer and inner walls down into the shell; glass 3.5 cm proud inside it
      rimT.quad(pt(a0, 1, 0.06), pt(a1, 1, 0.06), pt(a1, 0.86, 0.06), pt(a0, 0.86, 0.06), n);
      rimT.quad(pt(a0, 1, -0.1), pt(a1, 1, -0.1), pt(a1, 1, 0.06), pt(a0, 1, 0.06), sub(pt((a0 + a1) / 2, 1, 0), pc));
      rimT.quad(pt(a0, 0.86, -0.1), pt(a1, 0.86, -0.1), pt(a1, 0.86, 0.06), pt(a0, 0.86, 0.06), sub(pc, pt((a0 + a1) / 2, 0.86, 0)));
      glassT.tri(pt(0, 0, 0.035), pt(a0, 0.86, 0.035), pt(a1, 0.86, 0.035), n);
    }
    b.add(rimT.geometry(), 'concrete');
    b.add(glassT.geometry(), 'canopyGlass');
  }
}
