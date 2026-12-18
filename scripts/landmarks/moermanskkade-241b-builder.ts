import type {BuildingTools} from './cultural-builders';
import source from './moermanskkade-241b-footprints.json';
import {Acc, blockLetters, type C} from './tier-kit';
import {bar, cutWall, faceOf, frameOfFace, quad, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/** Depth of the glazing skin laid over a glazed box face: its face stands this far proud of the box, the panes sit 0.28 m into it. */
export const SKIN = 0.4;

/**
 * Mediahaven (Moermanskkade 107 — TV Studio Soundstages & Dramatic 4-Storey Carved Atrium Portal, Houthavens).
 * Native east/south metres from BAG pand 0363100012240348 (moermanskkade-241b-footprints.json).
 *
 * Facade pass 2026-12-17 (lane halls): every glazed face is a 0.4 m skin with its panes cut into it (holedWall reveals,
 * glass 0.28 m back, a mullion per pane) instead of glass boxes on the wall; MEDIA HAVEN lettering on the canyon cheek
 * (w04-71); the studio halls' corrugated rhythm, drip rail and service doors carried round the long sides (w03-251 system,
 * inferred).
 */
export function buildMoermanskkade241b(_w: number, _d: number, b: BuildingTools) {
  const {box} = b;
  const ring = source.facadeRing as [number, number][];

  // Local frame anchored at e1 (east waterfront front: a=(28.17,3.59) -> c=(17.58,-27.79), len=33.12m, brg=71.3 deg)
  // u = 0..W along east front (0 = south/left in photo, W = north/right in photo)
  // v = outward normal (+v = east toward street, -v = west into building, 0..-D)
  const a = ring[1];
  const c = ring[2];
  const dx = c[0] - a[0], dz = c[1] - a[1];
  const W = Math.hypot(dx, dz); // 33.12 m
  const ux = dx / W, uz = dz / W;
  const nx = -uz, nz = ux; // outward east (71.3 deg)
  const ang = Math.atan2(nx, nz);

  // Depth D from e2 (79.65 m)
  const d2 = ring[3];
  const D = Math.hypot(d2[0] - c[0], d2[1] - c[1]); // 79.65 m

  // Convert local (u along east front, v outward normal) -> world (x, z)
  const pt = (u: number, v: number): [number, number] => [a[0] + ux * u + nx * v, a[1] + uz * u + nz * v];

  const acc = new Acc(b);
  /** A face on the local line from (ua, va) to (ub, vb), turned so its outward normal is `out` (local u, v). */
  const localFace = (ua: number, va: number, ub: number, vb: number, out: [number, number]): Face => {
    const A = pt(ua, va) as PlanPoint, B = pt(ub, vb) as PlanPoint;
    const want: [number, number] = [ux * out[0] + nx * out[1], uz * out[0] + nz * out[1]];
    const f = faceOf(A, B);
    return f.n[0] * want[0] + f.n[1] * want[1] > 0 ? f : faceOf(B, A);
  };
  /**
   * A glazing skin SKIN m proud of a box face: the skin's wall with one 0.28 m deep pane per bay (0.24 m solid mullion
   * strips between them), a mullion in each pane, and caps closing the skin back to the box.
   */
  function skin(f: Face, t0: number, t1: number, y0: number, y1: number, bays: number, c: C = 'slate', strip = 0.24, mid = true) {
    const bw = (t1 - t0) / bays, ops: Op[] = [], hs = strip / 2;
    for (let k = 0; k < bays; k++) ops.push({t0: t0 + k * bw + hs, t1: t0 + (k + 1) * bw - hs, y0: y0 + 0.15, y1: y1 - 0.15, depth: 0.28, back: 'glass', rev: 'frame'});
    const g: Face = {...f, P: (t, y, o) => f.P(t, y, o + SKIN)};
    // the skin wall spans only t0..t1: draw it on a sub-face shifted so t = 0 is t0
    const sub: Face = {...g, L: t1 - t0, P: (t, y, o) => g.P(t + t0, y, o)};
    cutWall(acc, sub, y0, y1, c, ops.map(o => ({...o, t0: o.t0 - t0, t1: o.t1 - t0})));
    if (mid) for (const o of ops) { const m = (o.t0 + o.t1) / 2 - t0; bar(acc, 'frame', sub, m - 0.06, m + 0.06, o.y0, o.y1, -0.28, -0.18); }
    const o0 = -SKIN, o1 = 0, L = t1 - t0;
    quad(acc, c, sub.P(0, y0, o0), sub.P(0, y0, o1), sub.P(0, y1, o1), sub.P(0, y1, o0));
    quad(acc, c, sub.P(L, y0, o1), sub.P(L, y0, o0), sub.P(L, y1, o0), sub.P(L, y1, o1));
    quad(acc, c, sub.P(0, y1, o1), sub.P(L, y1, o1), sub.P(L, y1, o0), sub.P(0, y1, o0));
    quad(acc, c, sub.P(0, y0, o0), sub.P(L, y0, o0), sub.P(L, y0, o1), sub.P(0, y0, o1));
  }
  /** t on a face of a local u (east faces) or v (side faces). */
  const tAt = (f: Face, u: number, v: number) => { const q = pt(u, v); return (q[0] - f.b[0]) * f.u[0] + (q[1] - f.b[1]) * f.u[1]; };

  // Helper: place an axis-aligned box in local (u0..u1, y0..y1, v0..v1) where v0 < v1
  function lbox(u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, mat: Parameters<typeof box>[6]) {
    const [x, z] = pt((u0 + u1) / 2, (v0 + v1) / 2);
    box(x, y0, z, u1 - u0, y1 - y0, v1 - v0, mat, ang);
  }

  // Helper: place ribbon glazing + fine mullions on an east-facing wall at plane v = vFace (embedded -0.10..+0.10)
  function addEastGlazing(u0: number, u1: number, y0: number, y1: number, vFace: number, nBays: number, strip = 0.24, mid = true) {
    const f = localFace(u0, vFace, u1, vFace, [0, 1]);
    const ta = tAt(f, u0, vFace), tb = tAt(f, u1, vFace);
    skin(f, Math.min(ta, tb), Math.max(ta, tb), y0, y1, nBays, 'slate', strip, mid);
  }


  const canyonDepth = 8.4; // Deep 4-storey carved atrium canyon (-8.4..0)

  // ---- 1. Main Studio & Back-of-Atrium Volume (v = -D .. -canyonDepth, full W, y = 0..22.20 m) ----
  lbox(0, W, 0, 22.20, -D, -canyonDepth, 'slate');

  // ---- 2. Deep Recessed Full-Height Glass Atrium Wall Inside the Canyon (v = -canyonDepth) ----
  // Monumental wide grey entry stair rising from street (v = -1.2) into the recessed atrium lobby (v = -8.4)
  for (let st = 0; st < 6; st++) {
    const y0 = st * 0.36;
    const vFront = -1.4 - st * 0.72;
    lbox(12.2, 20.8, y0, y0 + 0.36, -canyonDepth, vFront, 'concrete');
  }
  // Full-height atrium glass wall (y = 2.16..17.60 m) at the back of the canyon
  addEastGlazing(11.75, 20.8, 2.20, 17.50, -canyonDepth, 4);

  // ---- 3. Left (South) Stepped Cantilevered Office Wing (u = 0..13.2, v = -canyonDepth..0) ----
  // Recessed ground-floor undercroft lobby (v = -canyonDepth..-2.2, y = 0..5.80 m) + corner pilotis
  lbox(0, 11.6, 0, 5.80, -canyonDepth, -2.2, 'slate');
  lbox(0, 0.55, 0, 5.80, -0.6, 0, 'slate');
  addEastGlazing(0.8, 10.8, 0.30, 5.45, -2.2, 3);
  // 2nd storey (y = 5.80..9.70 m): steps back from the canyon edge (u = 0..10.4)
  lbox(0, 10.4, 5.80, 9.70, -canyonDepth, 0, 'slate');
  addEastGlazing(0.4, 10.0, 6.10, 9.40, 0, 3);
  // 3rd & 4th storeys (y = 9.70..17.80 m): dramatic cantilever projecting +2.8 m into the canyon (u = 0..13.2)!
  lbox(0, 13.2, 9.70, 17.80, -canyonDepth, 0, 'slate');
  addEastGlazing(0.4, 12.8, 10.05, 13.45, 0, 4);
  addEastGlazing(0.4, 12.8, 13.95, 17.40, 0, 4);

  // ---- 4. Right (North) Cantilevered Wing & Monolithic Dark-Grey "MEDIA HAVEN" Cheek Wall ----
  // Recessed ground-floor lobby (u = 22.6..W, v = -canyonDepth..-2.2, y = 0..6.80 m) + corner pilotis
  lbox(22.6, W, 0, 6.80, -canyonDepth, -2.2, 'slate');
  lbox(W - 0.55, W, 0, 6.80, -0.6, 0, 'slate');
  addEastGlazing(23.2, W - 0.6, 0.30, 6.40, -2.2, 3);
  // Monolithic dark-grey cheek wall on the canyon's north side (u = 21.0..22.8, v = -canyonDepth..-0.6, y = 0..6.80 m)
  lbox(21.0, 22.8, 0, 6.80, -canyonDepth, -0.6, 'concrete');
  // Cantilevered 2nd-4th-storey right wing (u = 21.0..W, v = -canyonDepth..0, y = 6.80..17.80 m)
  lbox(21.0, W, 6.80, 17.80, -canyonDepth, 0, 'slate');
  // Smooth monolithic dark-grey cheek cladding facing the canyon (u = 20.88..21.00)
  lbox(20.88, 21.00, 6.80, 17.80, -canyonDepth + 0.1, -0.1, 'concrete');
  // Three bright blue-tinted curtain-wall storeys on the right wing east face: 5 equal panes each (w04-71)
  addEastGlazing(21.4, W - 0.4, 7.15, 10.25, 0, 5, 0.16, false);
  addEastGlazing(21.4, W - 0.4, 10.75, 13.85, 0, 5, 0.16, false);
  addEastGlazing(21.4, W - 0.4, 14.35, 17.45, 0, 5, 0.16, false);

  // ---- 5. Continuous Full-Width Top 5th-Storey Bridge Over the Canyon (u = 0..W, y = 17.80..22.20 m) ----
  lbox(0, W, 17.80, 22.20, -canyonDepth, 0, 'slate');
  // Thin crisp cantilevered roof rim sitting cleanly on top (y = 22.20..22.65 -> 45 cm clear!)
  lbox(-0.2, W + 0.2, 22.20, 22.65, -D - 0.2, 0.35, 'slate');
  // Continuous curtain wall across the full 33.1 m top bridge: 18 equal ~1.8 m panes on thin mullions (counted on w04-71)
  addEastGlazing(0.8, W - 0.8, 18.25, 21.65, 0, 18, 0.3, false);

  // ---- 6. Side Return Curtain-Wall Glazing on N & S Elevations (East 36 m Office Half) ----
  for (const side of ['south', 'north'] as const) {
    const uFace = side === 'south' ? 0 : W;
    const outSign = side === 'south' ? -1 : 1;
    const ys: [number, number][] = side === 'south'
      ? [[6.10, 9.35], [10.05, 13.45], [13.95, 17.40], [18.25, 21.65]]
      : [[7.15, 10.25], [10.75, 13.85], [14.35, 17.45], [18.25, 21.65]];
    const vSpans: [number, number][] = [
      [-36.0, -32.2], [-31.6, -27.8], [-27.2, -23.4], [-22.8, -19.0],
      [-18.4, -14.6], [-14.0, -9.2], [-7.8, -4.4], [-3.8, -0.6],
    ];
    const f = localFace(uFace, -36.0, uFace, -0.6, [outSign, 0]);
    for (const [y0, y1] of ys) {
      for (const [v0, v1] of vSpans) {
        const ta = tAt(f, uFace, v0), tb = tAt(f, uFace, v1);
        skin(f, Math.min(ta, tb), Math.max(ta, tb), y0, y1, 2);
      }
    }
  }

  // ---- 7. West Corrugated-Metal TV Studio Soundstage Rear (v = -D, w03-251) ----
  // Horizontal mid-height drip rail + standing-seam ribs + twin steel service doors
  lbox(0.2, W - 0.2, 11.40, 11.65, -D - 0.28, -D, 'concrete');
  for (let r = 1; r < 16; r++) {
    const ur = (r / 16) * W;
    lbox(ur - 0.07, ur + 0.07, 0.40, 11.20, -D - 0.16, -D - 0.04, 'frame');
    lbox(ur - 0.07, ur + 0.07, 11.80, 21.80, -D - 0.16, -D - 0.04, 'frame');
  }
  for (const uDoor of [W * 0.14, W * 0.80]) {
    lbox(uDoor - 1.4, uDoor + 1.4, 0.05, 2.85, -D - 0.22, -D - 0.04, 'concrete');
  }

  // ---- 8. Rooftop Studio HVAC Housing (22.65..23.50 m) ----
  lbox(10.5, 22.5, 22.65, 23.50, -56.0, -28.0, 'concrete');

  // ---- 9. MEDIA HAVEN on the canyon's north cheek, two lines of white letters (w04-71) ----
  {
    const f = localFace(20.88, -8.3, 20.88, -0.1, [-1, 0]);
    const tc = tAt(f, 20.88, -2.6), fr = frameOfFace(f);
    blockLetters(acc, fr, 'MEDIA', tc, 10.0, 0.14, 0.14, 0.15, 'white');
    blockLetters(acc, fr, 'HAVEN', tc, 8.6, 0.14, 0.14, 0.15, 'white');
  }

  // ---- 10. Studio halls on the long sides (v = -D .. -36): the west end's system carried round (inferred) ----
  for (const [uFace, outSign] of [[0, -1], [W, 1]] as [number, number][]) {
    const f = localFace(uFace, -D, uFace, -36.4, [outSign, 0]);
    const ta = tAt(f, uFace, -D), tb = tAt(f, uFace, -36.4), lo = Math.min(ta, tb), hi = Math.max(ta, tb);
    bar(acc, 'concrete', f, lo + 0.2, hi - 0.2, 11.40, 11.65, 0, 0.28);
    const n = Math.round((hi - lo) / 2.1);
    const doors: [number, number][] = [[lo + (hi - lo) * 0.3, 2.8], [lo + (hi - lo) * 0.72, 1.2]];
    for (let r = 1; r < n; r++) {
      const t = lo + (hi - lo) * r / n;
      // the lower rib stops short of a door and its frame
      if (!doors.some(([tc, w]) => Math.abs(t - tc) < w / 2 + 0.3)) bar(acc, 'slate', f, t - 0.07, t + 0.07, 0.4, 11.2, 0, 0.12);
      else bar(acc, 'slate', f, t - 0.07, t + 0.07, 3.3, 11.2, 0, 0.12);
      bar(acc, 'slate', f, t - 0.07, t + 0.07, 11.8, 21.8, 0, 0.12);
    }
    // a pair of steel service doors and a single door, each with a frame (the west end's doors, w03-251)
    for (const [tc, w] of doors) {
      bar(acc, 'concrete', f, tc - w / 2, tc + w / 2, 0.05, 2.85, 0, 0.2);
      bar(acc, 'dark', f, tc - w / 2 - 0.12, tc - w / 2, 0.05, 3.0, 0, 0.26);
      bar(acc, 'dark', f, tc + w / 2, tc + w / 2 + 0.12, 0.05, 3.0, 0, 0.26);
      bar(acc, 'dark', f, tc - w / 2 - 0.12, tc + w / 2 + 0.12, 2.85, 3.0, 0, 0.26);
    }
  }
  acc.flush();
}
