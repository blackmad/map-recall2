/**
 * The typed stoop on the generic streamed path (K-stoep #360): a pand whose HouseSpec says stoop (register `stoep`,
 * Jev, or a hand/measured `stoop` field; decorate.ts `specStoop`) draws buildingRecipe/stoop.ts's plan through the
 * facade extras, so the canal belt gets stoops without a GLB. The 'stoop' wall component (facadeExtras.ts) calls
 * `specStoopExtra` when the context carries `stoop`; without it the three-slab dice stoop is unchanged.
 *
 * The painted door of the generic wall stands on the pavement, so the landing is laid at a bel-etage sill (the spec's
 * steps x rise when given, else GENERIC_STOOP.sillM) in front of its lower part. The planner's pavement check uses the
 * street in front of the wall: `stoopReachM` = wall-to-centreline distance less half the BGT median carriageway of a
 * one-lane residential way (own-ground-osm-v1/bgt-width-by-class.json residential p10: 3 m). A stated flight that does not fit there falls
 * back to a front flight, then a side flight towards the longer free side, then the other side; else nothing is drawn.
 */
import { BOX_TRIS, type ExtraContext, type ExtraSink, type V3, type WallFrame } from './facadeExtraCore.js';
import { doorSpan } from './facadeOrnaments.js';
import { emitStoop, planStoop, STOOP, type StoopIntent, type StoopPlan } from './buildingRecipe/stoop.ts';
import type { RailSink } from './buildingRecipe/ironRailing.ts';
import { STOOP_HARDSTONE, stoopsOn } from './canalStoops.ts';
import { RAISED_DOOR, raisedDoorSpan } from './stoopDoorStep.js';

export const GENERIC_STOOP = {
  /** Landing height when the spec gives no steps: five 0.18 m risers. */
  sillM: 0.9,
  /** Never above this share of the ground storey (the painted door must still show above the landing). */
  maxSillShare: 0.42,
  /** Half the carriageway of a one-lane canal quay: the BGT wegdeel p10 width of a residential way (3 m). The median
   *  (5 m) left 0.5 m of pavement on Herengracht quays whose stoops are 1.2-2 m deep. */
  carriageHalfM: 1.5,
  stone: '#cfc6b4', painted: '#efece4',
} as const;

/**
 * `?stoops=1` (canalStoops.ts): the stoop meets its door (blind read 2026-12-12, Keizersgracht 640: an 8-step landing
 * 1.36 m up in a 3.23 m ground storey left no room for the raised door, so the landing covered the painted door's lower
 * half; and it ran 0.2 m past the door each side and 1.2 m out).
 *  - Door first: the landing top is at most groundM - RAISED_DOOR.headroomM - RAISED_DOOR.minLeafM, so a raised leaf of
 *    RAISED_DOOR.minLeafM always fits above it under the first floor. A landing capped there is a lower flight: the
 *    steps are re-counted at STOOP.riseM (a stated step count that does not fit is dropped, not stretched).
 *  - Below `minSillM` (two risers) there is no flight to draw, and where the painted door is shorter than the leaf no
 *    raised door can stand: no stoop (the painted door keeps its doorstep).
 *  - Landing width: the door plus `marginM` each side, unless the source states `landing.width`; a side flight's
 *    landing the door plus `sideMarginM` each side (round 3: room for a railing on both sides of the door). planStoop
 *    already rails both sides: the flight's balustrade on the flight side, a level rail from the wall on the other;
 *    at door + 0.1 m that rail stood against the door's jamb and did not read.
 *  - The landing is sized on the raised door: as tall as fits, no wider than the painted door's proportions at that
 *    height (stoopDoorStep.ts raisedDoorSpan); no rail floats and none crosses the leaf (postedRails).
 *  - A side flight's landing is as deep as the flight is wide (`sideDepthM`), not STOOP.sideLanding's 1.2 m, unless
 *    stated. A front landing keeps STOOP.frontLanding's 0.9 m.
 * Without the flag nothing here applies (byte-identical).
 */
export const STOOP_MEETS_DOOR = { marginM: 0.1, sideMarginM: 0.25, sideDepthM: 1.0, minSillM: 0.36 } as const;

/** The plan for this wall, or null (no door, no room on the pavement or along the wall). */
export function genericStoopPlan(c: ExtraContext): { plan: StoopPlan; x0: number } | null {
  const s = c.stoop, d = doorSpan(c);
  if (!s || !d || c.shopfront) return null;
  const rise = s.riseM ?? STOOP.riseM, meet = stoopsOn();
  const wanted = Math.min(s.steps ? s.steps * rise : GENERIC_STOOP.sillM, GENERIC_STOOP.maxSillShare * c.layout.groundM);
  const doorCap = c.layout.groundM - RAISED_DOOR.headroomM - RAISED_DOOR.minLeafM;
  if (meet && (d.z1 - d.z0 < RAISED_DOOR.minLeafM || Math.min(wanted, doorCap) < STOOP_MEETS_DOOR.minSillM)) return null;
  const capped = meet && doorCap < wanted, sill = capped ? doorCap : wanted;
  // The flag's landing is sized on the raised door, which keeps the painted door's proportions (stoopDoorStep.ts).
  const hw = meet ? raisedDoorSpan(c, c.base + sill)?.hw ?? d.hw : d.hw;
  const ctx = { doorLeftM: d.x - hw, doorWidthM: 2 * hw, sillM: sill, frontWidthM: c.f.len, zoneM: c.stoopReachM };
  // The generic sill is not the measured one: steps follow it (a stated `steps` already set it).
  // Nor is its souterrain: under a landing too low for the stated door, the opening becomes a window (or closes).
  const under = s.under === 'door' && sill < STOOP.underDoor.minSillM ? (sill >= STOOP.underWindow.minSillM ? 'window' : 'closed') : s.under === 'window' && sill < STOOP.underWindow.minSillM ? 'closed' : s.under;
  const want: StoopIntent = { ...s, riseM: undefined, steps: (capped ? undefined : s.steps) ?? Math.max(2, Math.round(sill / (capped ? STOOP.riseM : rise))), ...(under ? { under } : {}) };
  // The landing the flag sizes (STOOP_MEETS_DOOR) for a flight: the stated width and depth win.
  const landingFor = (flight: StoopIntent['flight'], stated: StoopIntent['landing']): StoopIntent['landing'] => !meet ? stated : {
    width: stated?.width ?? ctx.doorWidthM + 2 * ((flight ?? 'front') === 'front' ? STOOP_MEETS_DOOR.marginM : STOOP_MEETS_DOOR.sideMarginM),
    depth: stated?.depth ?? ((flight ?? 'front') === 'front' ? STOOP.frontLanding.depth : STOOP_MEETS_DOOR.sideDepthM) };
  // The generic door is not the measured door, so a stated flight that does not fit there falls back: the front flight,
  // then along the wall towards the longer free side, then the other side.
  const leftRoom = d.x - d.hw, rightRoom = c.f.len - d.x - d.hw, toward = leftRoom >= rightRoom ? 'side-left' : 'side-right';
  // Each fallback (the stated flight first) drops the stated landing and width, which were measured on the real door.
  const order = [want.flight ?? 'front', 'front', toward, toward === 'side-left' ? 'side-right' : 'side-left'] as const;
  const tries: StoopIntent[] = [{ ...want, landing: landingFor(want.flight, want.landing) }, ...[...new Set(order)].map(flight => ({ ...want, flight, widthM: undefined, landing: landingFor(flight, undefined) }))];
  for (const t of tries) { const p = planStoop(t, ctx); if (p.plan) return { plan: meet ? postedRails(p.plan, ctx.doorLeftM, ctx.doorLeftM + ctx.doorWidthM) : p.plan, x0: 0 }; }
  return null;
}

/**
 * `?stoops=1` (round 6): no rail floats. The in-game blind read found the landing's level rails drawn as bare bars (the
 * streamed path draws a short level run as its handrail alone, no posts): one sticking out of the wall beside the door,
 * one crossing in front of the leaf at handle height, and the stair rail's top ending in the door face (Keizersgracht
 * 409). So:
 *  - a side flight keeps its stair rail (newel at the foot) and, where the landing runs further out than the flight, a
 *    level rail on from the stair rail's top to the landing's outer corner; nothing across the front or back to the wall;
 *  - a front flight keeps its landing rails, a run along the front clipped clear of the leaf (jamb to jamb);
 *  - every rail gets a post at each free end (the stair rail's top, both ends of a level run except one at the wall).
 * A level run shorter than `STOOP_RAIL_MIN_M` is not drawn.
 */
export const STOOP_RAIL_MIN_M = 0.15;
export function postedRails(plan: StoopPlan, jambL: number, jambR: number): StoopPlan {
  if (plan.rail === 'none') return plan;
  const side = plan.flight === 'side-left' || plan.flight === 'side-right', L = plan.landing, i = STOOP.railInsetM;
  const rails: StoopPlan['rails'] = [];
  for (const r of plan.rails) {
    if (r.kind === 'flight') { rails.push(r); continue; }
    if (r.kind !== 'level' || side) continue;
    if (r.run.along === 'z') { rails.push(r); continue; }
    // Along the front: the parts clear of the leaf.
    for (const [a, c] of [[r.run.a, Math.min(r.run.c, jambL)], [Math.max(r.run.a, jambR), r.run.c]]) if (c - a > STOOP_RAIL_MIN_M) rails.push({ ...r, run: { ...r.run, a, c } });
  }
  if (side) for (const r of plan.rails) {
    if (r.kind !== 'flight') continue;
    const [x, , z] = r.foot1, out = L.depth - i;
    if (out - z > STOOP_RAIL_MIN_M) rails.push({ kind: 'level', run: { along: 'z', a: z, c: out, at: x }, y: L.top });
  }
  const posts: V3[] = [];
  const post = (p: V3) => { if (p[2] > 0.05 && !posts.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.06)) posts.push(p); };
  for (const r of rails) {
    if (r.kind === 'flight') post(r.foot1);
    else if (r.kind === 'level') {
      const { along, a, c, at } = r.run;
      for (const u of [a, c]) post(along === 'x' ? [u, r.y, at] : [at, r.y, u]);
    }
  }
  return { ...plan, rails: [...rails, ...posts.map(at => ({ kind: 'post' as const, at }))] };
}

/** An ExtraSink as a stoop RailSink: facade frame (x along, y up, z out) to the wall frame (a along, o out, z up). */
function wallSink(c: ExtraContext, s: ExtraSink, hex: string): RailSink {
  const f: WallFrame = c.f, base = c.base;
  const P = (p: V3): V3 => [f.x0 + f.ux * p[0] + f.nx * p[2], f.y0 + f.uy * p[0] + f.ny * p[2], base + p[1]];
  const N = (n: V3): V3 => [f.ux * n[0] + f.nx * n[2], f.uy * n[0] + f.ny * n[2], n[1]];
  return {
    // ExtraSink boxes leave out the back (against the wall) and the bottom unless asked: a stoop never needs either.
    box: (x0, x1, y0, y1, z0, z1) => { s.box(f, x0, x1, z0, z1, base + y0, base + y1, hex); },
    quad: (a, b, cc, d, n) => { s.quad(P(a), P(b), P(cc), P(d), N(n), hex); },
  };
}

/** Counters for scripts (kit-stoep/cell-cost.ts): typed stoops drawn, and walls where the slabs stood in. */
export const stoopExtraStats = { drawn: 0, noRoom: 0, noBudget: 0, simplified: 0 };

/** Triangles `plan` costs on the streamed path (an ExtraSink box is BOX_TRIS, a quad two). */
export function streamStoopTris(plan: StoopPlan): number {
  let n = 0;
  const count: RailSink = { box: () => { n += BOX_TRIS; }, quad: () => { n += 2; } };
  emitStoop(plan, { body: count, iron: count, under: count }, { stream: true });
  return n;
}

/** The stated railing, then cheaper ones, until the stoop fits the wall's free triangles: an ornate side flight with
 *  its landing guard is ~216 triangles, over a 180-triangle street wall; bars ~130, plain ~90. The iron stays black. */
const RAIL_LADDER = ['ornate', 'bars', 'plain'] as const;

/** A souterrain window in the landing's street face (`?stoops=1`): its white frame and dark glazing, viewer frame. */
export type LandingWindow = { x0: number; x1: number; y0: number; y1: number; z: number };
export const LANDING_WINDOW = {
  /** The frame round the glazing (m), and how far each stands proud of the landing face. */
  frameM: 0.07, frameOut: 0.02, glassOut: 0.035,
  /** Glazing bottom as a share of the landing height; head this far under the landing top (the slab). */
  sillShare: 0.3, headM: 0.22,
  frame: '#ece9e0',
} as const;

/**
 * `?stoops=1`: a souterrain window under a landing is in the landing's street face, the landing a solid block (the
 * photos of Keizersgracht 409 and 407 and Singel 296: a white-framed grilled window in the cheek facing the street).
 * The K-stoep plan puts it in the house wall behind two piers, which a rider sees past only head-on. Null for any other
 * `under` (a souterrain door stays between the piers: Keizersgracht 399).
 */
export function landingFrontWindow(plan: StoopPlan): { plan: StoopPlan; window: LandingWindow } | null {
  if (plan.under !== 'window') return null;
  const L = plan.landing, eps = 1e-6;
  const inLanding = (b: StoopPlan['boxes'][number]) => b.z0 === 0 && Math.abs(b.z1 - L.depth) < eps && b.x0 >= L.x0 - eps && b.x1 <= L.x1 + eps;
  const boxes = plan.boxes.filter(b => b.part !== 'under' && !(b.part === 'body' && inLanding(b)));
  boxes.unshift({ x0: L.x0, x1: L.x1, y0: 0, y1: L.top, z0: 0, z1: L.depth, part: 'body' });
  const w = Math.min(STOOP.underWindow.widthM, L.x1 - L.x0 - 2 * STOOP.pierM), dc = (L.x0 + L.x1) / 2;
  const y0 = L.top * LANDING_WINDOW.sillShare, y1 = L.top - LANDING_WINDOW.headM;
  if (!(w > 0.3) || !(y1 - y0 > 0.25)) return { plan: { ...plan, boxes, under: 'closed' }, window: { x0: dc, x1: dc, y0, y1: y0, z: L.depth } };
  return { plan: { ...plan, boxes, under: 'closed' }, window: { x0: dc - w / 2, x1: dc + w / 2, y0, y1, z: L.depth } };
}
const windowTris = (w: LandingWindow | null) => (w && w.x1 > w.x0 ? 2 * BOX_TRIS : 0);

/** Draw the spec's stoop on this wall (atomic). True when drawn. */
export function specStoopExtra(c: ExtraContext, s: ExtraSink): boolean {
  const got = genericStoopPlan(c);
  if (!got) { stoopExtraStats.noRoom++; return false; }
  const front = stoopsOn() ? landingFrontWindow(got.plan) : null;
  const stated = front?.plan ?? got.plan, room = s.room() - windowTris(front?.window ?? null);
  const ladder = RAIL_LADDER.slice(Math.max(0, RAIL_LADDER.indexOf(stated.railStyle as typeof RAIL_LADDER[number])));
  const plan = ladder.map(railStyle => ({ ...stated, railStyle })).find(p => streamStoopTris(p) <= room) ?? stated;
  if (plan.railStyle !== stated.railStyle) stoopExtraStats.simplified++;
  // `?stoops=1` (canalStoops.ts): stone is the canal belt's blue hardstone.
  const body = plan.material === 'brick' ? c.wallHex : plan.material === 'painted' ? GENERIC_STOOP.painted : stoopsOn() ? STOOP_HARDSTONE : GENERIC_STOOP.stone;
  s.begin();
  emitStoop(plan, { body: wallSink(c, s, body), iron: wallSink(c, s, STOOP.ironHex), under: wallSink(c, s, STOOP.underHex) }, { stream: true });
  const w = front?.window;
  if (w && w.x1 > w.x0) {
    const F = LANDING_WINDOW.frameM;
    wallSink(c, s, LANDING_WINDOW.frame).box(w.x0 - F, w.x1 + F, w.y0 - F, w.y1 + F, w.z, w.z + LANDING_WINDOW.frameOut);
    wallSink(c, s, STOOP.underHex).box(w.x0, w.x1, w.y0, w.y1, w.z, w.z + LANDING_WINDOW.glassOut);
  }
  const kept = s.commit();
  if (kept) stoopExtraStats.drawn++; else stoopExtraStats.noBudget++;
  return kept;
}
