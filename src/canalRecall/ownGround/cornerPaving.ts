/**
 * The pavement runs on to the stone edge beside a bridge (David, note 8aaf01b7: "broken pavement" at the Reguliersgracht).
 *
 * The survey's pavement stops at the quay wall's back and the map's shore lies up to three metres off it. Along a level quay
 * that strip of bare land passes for the wall's own top. Beside a bridge the pavement climbs and the land does not: a pale
 * wedge lay open between the two. There the strip gets the paving of the surface it lies against.
 */
import type { CopingPiece } from './bridgeWings.js';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { RoadMesh } from './roadCells.js';
import type { HeightFn, Vec2 } from './surface.js';

/**
 * The strip follows the pavement's edge closely this far from a bridge's corner, m. Further on, where pavement and land are
 * level, in long pieces that go in a little under the pavement: until 2026-12-27 it ended here, in a slit beside a pale slab
 * of bare land (note 2b3657f8), and along a whole quay the close way takes seven times the triangles.
 */
export const CORNER_REACH_M = 14;
/** The pavement is looked for this far inland of the stone, m: the map's shore is no further off. */
const STRIP_MAX_M = 3.5;
/** Away from the bridges a gap wider than this is a bank or a landing of its own. */
const STRIP_FAR_M = 1.5;
/** The stones are looked up by squares of this size, m. */
const STONE_CELL_M = 2;
const LOOK_STEP_M = 0.1, ALONG_M = 0.5;
/** The pavement's edge is ragged: a corner of it between two feet, further off their line than this, gets a foot of its own, m; feet stand no closer than that. */
const OFF_LINE_M = 0.04, FEET_MIN_M = 0.05;
/** It goes in under the stone and over the pavement's edge by this much, m, and lies this much over the land. */
const LAP_M = 0.06, OVER_M = 0.015;
/** The long pieces: feet this far apart, closer where the pavement's edge leaves their line by more than OFF_FAR_M, and this far in under the pavement, m. */
const ALONG_FAR_M = 3, OFF_FAR_M = 0.2, FEET_FAR_M = 0.5, LAP_FAR_M = 0.2, FAR_STRETCH_M = 10, UNDER_FAR_M = 0.008;
/** The long pieces lie this far under the stone's top, m: any lower and they flickered with land as high as the stone. */
const STONE_FAR_M = 0.01;
/** A strip away from the bridges with nothing to go on from is a crumb when shorter than this, m. */
const CRUMB_M = 2;

/** A surface seen for less than this along the stone, m, is a tongue of it. */
const TONGUE_M = 0.4;

/** Where the pavement stands more than this over the stone, m, a bank lies between them and not a gap in the paving (52.33466, 4.93633, a road bridge over a ditch). */
const BANK_M = 0.7;

type Foot = { at: Vec2; z: number; in: Vec2; far?: boolean };

/**
 * `corners`: where the bridges' faces end; `paving(x, y)`: what the survey has there, null where nothing; `height`: what is ridden there; `capM`: the stone's width.
 * `green(x, y)`: a lawn or a bed is drawn there; along a quay away from the bridges it stays, the strip only lay under it.
 * `pavement(x, y)`: pavement is what is seen there, over a carriageway's asphalt or bricks: away from the bridges the strip that goes in under it is pavement too (A10 south).
 * Per surface, the strips between the stone and it.
 */
export function cornerPaving(pieces: readonly CopingPiece[], corners: readonly Vec2[], capM: number, paving: (x: number, y: number) => RoadMesh | null, height: HeightFn, green?: (x: number, y: number) => boolean, pavement?: (x: number, y: number) => boolean): Partial<Record<RoadMesh, MeshArrays>> {
  const out: Partial<Record<RoadMesh, MeshArrays>> = {}, key = (p: ArrayLike<number>) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;
  const close = new Set(pieces.filter(c => corners.some(e => Math.min(Math.hypot(c.a[0] - e[0], c.a[1] - e[1]), Math.hypot(c.b[0] - e[0], c.b[1] - e[1])) < CORNER_REACH_M)));
  // At a corner both pieces look the same way inland, or a wedge stayed open between them.
  const ways = new Map<string, Vec2>();
  for (const c of pieces) for (const p of [c.a, c.b]) { const w = ways.get(key(p)) ?? [0, 0]; ways.set(key(p), [w[0] + c.in[0], w[1] + c.in[1]]); }
  const inland = (p: ArrayLike<number>, own: Vec2): Vec2 => { const w = ways.get(key(p))!, l = Math.hypot(w[0], w[1]); return l < 0.5 ? own : [w[0] / l, w[1] / l]; };
  /** Where the pavement begins, looking inland from the stone; null when it lies against it already, or there is none. */
  const hit = (f: Foot): { at: Vec2; of: RoadMesh; d: number } | null => {
    for (let d = capM; d <= (f.far ? STRIP_FAR_M : STRIP_MAX_M); d += LOOK_STEP_M) {
      const x = f.at[0] + f.in[0] * d, y = f.at[1] + f.in[1] * d, of = paving(x, y);
      if (!of) continue;
      let out = Math.max(capM, d - LOOK_STEP_M), on = d;
      while (on - out > 0.01) { const m = (on + out) / 2; if (paving(f.at[0] + f.in[0] * m, f.at[1] + f.in[1] * m)) on = m; else out = m; }
      const to = on + (f.far ? LAP_FAR_M : LAP_M);
      const at: Vec2 = [f.at[0] + f.in[0] * to, f.at[1] + f.in[1] * to];
      return { at, of: f.far && of !== 'grass' && pavement?.(...at) ? 'paving' : of, d: on };
    }
    return null;
  };
  /** On the stone of any piece: at a tight corner the strip of one crossed the stone of the next. */
  const stones = new Map<string, CopingPiece[]>(), square = (v: number) => Math.floor(v / STONE_CELL_M);
  for (const c of pieces) for (let i = square(Math.min(c.a[0], c.b[0]) - capM); i <= square(Math.max(c.a[0], c.b[0]) + capM); i++) for (let j = square(Math.min(c.a[1], c.b[1]) - capM); j <= square(Math.max(c.a[1], c.b[1]) + capM); j++) { const k = `${i},${j}`, l = stones.get(k); if (l) l.push(c); else stones.set(k, [c]); }
  const onStone = (x: number, y: number) => !!stones.get(`${square(x)},${square(y)}`)?.some(c => {
    const dx = x - c.a[0], dy = y - c.a[1], deep = dx * c.in[0] + dy * c.in[1];
    if (deep < 0 || deep > capM - LAP_M * 1.5) return false;
    const ux = c.b[0] - c.a[0], uy = c.b[1] - c.a[1], t = dx * ux + dy * uy;
    return t >= 0 && t <= ux * ux + uy * uy;
  });
  type Hit = NonNullable<ReturnType<typeof hit>>;
  /** Stretches of strip without a break in them: a stretch that is a bank anywhere is one all along; along a quay away from the bridges each FAR_STRETCH_M for itself. */
  const stretches: { bank: boolean; far: boolean; long: number; /** The unbroken strip it is part of. */ run: { long: number }; end: string; parts: [Foot, Hit, Foot, Hit][] }[] = [];
  for (const c of pieces) {
    const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), far = !close.has(c), n = Math.max(1, Math.ceil(l / (far ? ALONG_FAR_M : ALONG_M))), ia = inland(c.a, c.in), ib = inland(c.b, c.in);
    const foot = (t: number): Foot => {
      const w: Vec2 = [ia[0] + (ib[0] - ia[0]) * t, ia[1] + (ib[1] - ia[1]) * t], wl = Math.hypot(w[0], w[1]) || 1;
      return { at: [c.a[0] + (c.b[0] - c.a[0]) * t, c.a[1] + (c.b[1] - c.a[1]) * t], z: c.a[2] + (c.b[2] - c.a[2]) * t, in: [w[0] / wl, w[1] / wl], far };
    };
    const feet: Foot[] = [foot(0)], hits = [hit(feet[0])];
    /** Feet between the last one and `t`, as many as the pavement's edge asks for. */
    const walk = (t0: number, p: ReturnType<typeof hit>, t: number, f: Foot, q: ReturnType<typeof hit>): void => {
      // Where one surface gives way to the next as near as beside a bridge, or a tongue of the one lay on the other.
      const far = f.far && !(p && q && p.of !== q.of);
      if ((t - t0) * l > (far ? FEET_FAR_M : FEET_MIN_M) * 2) {
        const mids = [0.25, 0.5, 0.75].map(u => { const at = t0 + (t - t0) * u, g = foot(at), h = hit(g); return { u, at, g, h }; });
        if (mids.some(({ u, h }) => !p || !q || !h ? !!(p || q || h) : Math.abs(h.d - (p.d + (q.d - p.d) * u)) > (far ? OFF_FAR_M : OFF_LINE_M) || h.of !== p.of)) {
          const m = mids[1];
          walk(t0, p, m.at, m.g, m.h); walk(m.at, m.h, t, f, q);
          return;
        }
      }
      feet.push(f); hits.push(q);
    };
    for (let k = 0; k < n; k++) { const f = foot((k + 1) / n); walk(k / n, hits[hits.length - 1], (k + 1) / n, f, hit(f)); }
    // A tongue of another surface between two of the same (the tip of a kerb) goes with them.
    for (let k = 1; k < feet.length; k++) {
      const was = hits[k - 1]?.of, now = hits[k]?.of;
      if (!was || !now || now === was) continue;
      let e = k;
      while (e < feet.length && hits[e]?.of === now) e++;
      if (hits[e]?.of === was && Math.hypot(feet[e].at[0] - feet[k].at[0], feet[e].at[1] - feet[k].at[1]) < TONGUE_M) for (let i = k; i < e; i++) hits[i] = { ...hits[i]!, of: was };
    }
    for (let k = 0; k + 1 < feet.length; k++) {
      const p = hits[k], q = hits[k + 1];
      if (!p || !q || p.of === 'grass' || Math.max(p.d, q.d) < capM + 0.02) continue;
      const g = feet[k], h = feet[k + 1], d = (p.d + q.d) / 2;
      if ([0.25, 0.5, 0.75, 1].some(t => [g, h, null].some(f => { const at = f ?? { at: mid(g.at, h.at), in: mid(g.in, h.in) }, s = capM + (d - capM) * t; return onStone(at.at[0] + at.in[0] * s, at.at[1] + at.in[1] * s); }))) continue;
      if (far && green) { const at = mid(g.at, h.at), w = mid(g.in, h.in), s = (capM + d) / 2; if (green(at[0] + w[0] * s, at[1] + w[1] * s)) continue; }
      const bank = [[g, p], [h, q]].some(([f, to]) => Math.abs((f as Foot).z - height((to as Hit).at[0], (to as Hit).at[1])) > BANK_M), open = stretches[stretches.length - 1];
      const part = Math.hypot(h.at[0] - g.at[0], h.at[1] - g.at[1]);
      if (open?.end === key(g.at) && open.far === far && !(far && open.long > FAR_STRETCH_M)) { open.long += part; open.run.long += part; open.parts.push([g, p, h, q]); open.end = key(h.at); open.bank ||= bank; } else { const run = open?.end === key(g.at) ? open.run : { long: 0 }; run.long += part; stretches.push({ bank, far, long: part, run, end: key(h.at), parts: [[g, p, h, q]] }); }
    }
  }
  for (const { bank, far, run, parts } of stretches) if (!bank && !(far && run.long < CRUMB_M)) for (const [g, p, h, q] of parts) {
    // Beside a cycle path it is pavement: the red stops at the path's own edge.
    const m = (out[p.of === 'cycle' ? 'paving' : p.of] ??= emptyMesh()), row = (f: Foot, to: Hit) => {
      // Two triangles, each with a corner on the pavement: from there they take its colour and bond (paving/applyLooks.ts).
      return [vertex(m, f.at[0] + f.in[0] * (capM - LAP_M), f.at[1] + f.in[1] * (capM - LAP_M), f.z - (f.far ? STONE_FAR_M : OVER_M)), vertex(m, to.at[0], to.at[1], height(to.at[0], to.at[1]) + (f.far ? -UNDER_FAR_M : OVER_M))];
    };
    const a = row(g, p), b = row(h, q);
    tri(m, a[0], b[0], b[1]);
    tri(m, a[0], b[1], a[1]);
  }
  return out;
}

const mid = (a: Vec2, b: Vec2): Vec2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** A triangle that faces up. */
function tri(m: MeshArrays, a: number, b: number, c: number): void {
  const P = m.positions, up = (P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3] - P[a * 3]);
  if (Math.abs(up) > 1e-6) m.indices.push(a, up > 0 ? b : c, up > 0 ? c : b);
}
