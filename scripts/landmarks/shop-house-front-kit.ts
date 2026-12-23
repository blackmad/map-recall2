/**
 * One old shop house's street front, cut into a larger model (Kalverstraat 200-202 on the Kalvertoren's pand and 141-145 on
 * the Arti pand, 2026-12-22): both models had drawn these houses as one dark curtain wall or as the bare 3DBAG shell.
 *
 * A front is a wall piece `t0..t1` on a block-massing `Face`, its shop bay (an open lined void the live retail layer fills,
 * with the tenant's sign in a sign bay), the shopfront's own surround (pilasters, frieze, plinth), rows of cut windows with
 * frames, and a flat or gabled top. Nothing is laid on an unholed wall: every window and shop is cut (holedWall).
 */
import type {Acc, C} from './tier-kit';
import {bar, cutWall, faceOf, quad, type Face, type Op} from './block-massing-kit';
import {declareRetailBay} from './hand-block-kit';
import type {SignSlots} from '../../src/canalRecall/retailBays/types';

export type HouseWindow = {
  /** Centre from the front's left end, width, sill and head (m). */
  t: number; w: number; y: [number, number];
  /** Height of the transom over the sill as a share of the light (0-1); absent: none. */
  transom?: number;
  /** Vertical bars (default 1, a pair of casements). */
  bars?: number;
  /** This window's own frame colour (default the front's). */
  frame?: C;
};
export type ShopOpening = {
  t0: number; t1: number; y0: number; y1: number;
  paint: string; signs?: SignSlots; depthM?: number;
};
export type HouseFront = {
  /** Left and right end on the face (m from the viewer's left). */
  t0: number; t1: number;
  /** Top of the wall (m); with `gable`, the eaves, the wall going up to a point there. */
  top: number; gable?: {t: number; y: number};
  wall: C; frame: C; sill?: C;
  windows: HouseWindow[];
  shops: ShopOpening[];
  /** The shopfront's surround from the ground to `top`: its colour, and how far it stands out. */
  surround?: {top: number; c: C; proudM?: number; plinth?: C; /** Pilasters [t0, t1] standing proud of it. */ piers?: [number, number][]; cornice?: C};
  /** Horizontal bands in another colour: [y0, y1]. */
  bands?: {c: C; at: [number, number][]};
  /** Colour of the cornice on a flat top, or the coping of a gable; null: neither (the caller finishes the top). */
  cap: C | null;
};

const GLASS_AT = 0.16;

/** A cut window's frame: surround, casement bars and transom, standing in the reveal in front of the glass. */
function windowFrame(acc: Acc, f: Face, w: HouseWindow, c: C, sill?: C) {
  const a = w.t - w.w / 2, b = w.t + w.w / 2, [y0, y1] = w.y, e = 0.08, o0 = -GLASS_AT + 0.05, o1 = -0.03;
  bar(acc, c, f, a, a + e, y0, y1, o0, o1); bar(acc, c, f, b - e, b, y0, y1, o0, o1);
  bar(acc, c, f, a + e, b - e, y1 - e, y1, o0, o1); bar(acc, c, f, a + e, b - e, y0, y0 + e, o0, o1);
  const n = w.bars ?? 1;
  for (let k = 1; k <= n; k++) { const t = a + (b - a) * k / (n + 1); bar(acc, c, f, t - 0.03, t + 0.03, y0 + e, y1 - e, o0, o1 - 0.03); }
  if (w.transom) { const y = y0 + (y1 - y0) * w.transom; bar(acc, c, f, a + e, b - e, y - 0.04, y + 0.04, o0, o1 - 0.01); }
  if (sill) bar(acc, sill, f, a - 0.08, b + 0.08, y0 - 0.12, y0 - 0.01, 0, 0.09);
}

/** The piece of a face from t0 to t1 as a face of its own. */
export function subFace(f: Face, t0: number, t1: number): Face {
  const l = f.P(t0, 0, 0), r = f.P(t1, 0, 0);
  return faceOf([r[0], r[2]], [l[0], l[2]]);
}

export function houseFront(acc: Acc, face: Face, h: HouseFront) {
  const f = subFace(face, h.t0, h.t1), L = f.L, sur = h.surround, proud = sur?.proudM ?? 0;
  const shopOps: Op[] = h.shops.map(s => ({t0: s.t0, t1: s.t1, y0: s.y0, y1: s.y1, depth: s.depthM ?? 4, back: 'voidLining' as C, rev: 'voidLining' as C}));
  // the surround is its own piece of wall below the brick, so no colour lies on another
  const split = sur?.top ?? 0;
  const winOps = (low: boolean, rev: C): Op[] => h.windows.filter(w => (w.y[0] < split) === low)
    .map(w => ({t0: w.t - w.w / 2, t1: w.t + w.w / 2, y0: w.y[0], y1: w.y[1], depth: GLASS_AT, back: 'glass', rev}));
  if (sur) cutWall(acc, f, 0, split, sur.c, [...shopOps, ...winOps(true, sur.c)]);
  cutWall(acc, f, split, h.top, h.wall, [...(sur ? [] : shopOps), ...winOps(false, h.wall)]);
  for (const s of h.shops) {
    const a = f.P(s.t0, 0, 0), c = f.P(s.t1, 0, 0), depthM = s.depthM ?? 4;
    declareRetailBay({front: null, s: [s.t0, s.t1], a: [a[0], a[2]], b: [c[0], c[2]], n: [f.n[0], f.n[1]], y0: s.y0, y1: s.y1, depthM, askedDepthM: depthM,
      wallCol: sur?.c ?? h.wall, paint: s.paint, ...(s.signs ? {signs: s.signs} : {})});
  }
  if (sur) {
    if (sur.cornice) bar(acc, sur.cornice, f, 0, L, split - 0.14, split + 0.04, 0, 0.2 + proud);
    for (const [a, b] of sur.piers ?? []) {
      bar(acc, sur.c, f, a, b, 0, split - 0.16, 0, 0.1);
      bar(acc, sur.plinth ?? sur.c, f, a - 0.02, b + 0.02, 0, 0.42, 0.1, 0.15);
    }
  }
  for (const [a, b] of h.bands?.at ?? []) {
    // bands stop at the windows
    const cuts = h.windows.filter(w => w.y[0] < b && w.y[1] > a).map(w => [w.t - w.w / 2 - 0.02, w.t + w.w / 2 + 0.02]).sort((p, q) => p[0] - q[0]);
    let t = 0;
    for (const [x0, x1] of [...cuts, [L, L]]) { if (x0 - t > 0.06) bar(acc, h.bands!.c, f, t, x0, a, b, 0, 0.035); t = Math.max(t, x1); }
  }
  for (const w of h.windows) windowFrame(acc, f, w, w.frame ?? h.frame, h.sill);
  const cap = h.cap;
  if (h.gable) {
    const g = h.gable, p = f.P(0, h.top, 0), q = f.P(L, h.top, 0), r = f.P(g.t, g.y, 0);
    acc.tri(h.wall, p, q, r);
    // coping along both slopes
    if (cap) for (const [a, b, ya, yb] of [[0, g.t, h.top, g.y], [g.t, L, g.y, h.top]] as const) {
      const w = 0.18;
      quad(acc, cap, f.P(a, ya, 0.05), f.P(b, yb, 0.05), f.P(b, yb + w, 0.05), f.P(a, ya + w, 0.05));
      quad(acc, cap, f.P(a, ya + w, 0.05), f.P(b, yb + w, 0.05), f.P(b, yb + w, -0.3), f.P(a, ya + w, -0.3));
      quad(acc, cap, f.P(a, ya, -0.3), f.P(b, yb, -0.3), f.P(b, yb, 0.05), f.P(a, ya, 0.05));
    }
  } else if (cap) {
    bar(acc, cap, f, 0, L, h.top - 0.28, h.top + 0.02, 0, 0.26);
    bar(acc, cap, f, 0, L, h.top - 0.42, h.top - 0.28, 0, 0.12);
  }
  return f;
}

/** A sunk panel with a ring in its middle (the hardstone frieze of Kalverstraat 200): four thin mouldings and an octagon. */
export function ringPanel(acc: Acc, f: Face, t0: number, t1: number, y0: number, y1: number, c: C) {
  const m = 0.035, o = 0.03, tc = (t0 + t1) / 2, yc = (y0 + y1) / 2, r = (y1 - y0) / 2 - 0.02;
  for (const [a, b] of [[t0, tc - r - 0.08], [tc + r + 0.08, t1]] as const) {
    if (b - a < 0.15) continue;
    bar(acc, c, f, a, b, y0, y0 + m, 0, o); bar(acc, c, f, a, b, y1 - m, y1, 0, o);
    bar(acc, c, f, a, a + m, y0 + m, y1 - m, 0, o); bar(acc, c, f, b - m, b, y0 + m, y1 - m, 0, o);
  }
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, q = r - 0.05;
    quad(acc, c, f.P(tc + q * Math.cos(a), yc + q * Math.sin(a), o), f.P(tc + r * Math.cos(a), yc + r * Math.sin(a), o), f.P(tc + r * Math.cos(b), yc + r * Math.sin(b), o), f.P(tc + q * Math.cos(b), yc + q * Math.sin(b), o));
  }
}
