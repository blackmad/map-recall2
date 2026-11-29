// Shops across buildings (lane r25-d-shop-hosting-20261129; David: "when a business is multi-building / multi-bay, we
// continue the look"). Default on; `?shopSpan=0` (SHOP_SPAN=0 in Node) off.
//
// shopRun.ts keeps one building's shop across its own street runs (a corner shop). Nothing carried a business across
// neighbouring buildings: Wiel tot Wiel's white board runs over four houses (Jan Pieter Heijestraat 154-160) and the
// game drew a bike shop on one of them and plain or another trade on the rest. A span is found at build time
// (scripts/retail-ground/build-templates.ts) from
//   - an address range in OSM ("154-160", "15-H;17-H"): every pand holding a unit of those numbers;
//   - a BAG unit related to several panden (bagUnits.ts; the 829 m2 supermarket at JPH 142-H lies in seven);
//   - the same business named on the neighbouring pand by a second source (Night Kitchen: OSM 172-H, its horeca licence
//     170-H next door) or by its own address (Body & Beauty: its node in 152's pand, its address 150 next door);
// and kept only over neighbours that touch the chain, face the same street line and hold no other business.
// The extract lists each member's run (`spans`: pand -> [lng0, lat0, lng1, lat1], the whole run on the street line) and
// the members whose row the span added (`spanAdded`). The mesher draws each member's front over its whole run with one
// continuous fascia (no end posts at the joins) and letters the board once, centred on the whole run.
// Off: the decorator ignores `spans` and the `spanAdded` rows, so every feature is as it was without spans.
// Pure: Node build, tests, the browser and the mesh workers.

export const SHOP_SPAN_DEFAULT = true;
export function shopSpanEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shopSpan=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHOP_SPAN_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallShopSpan`. */
export function shopSpanOn(): boolean {
  const g = globalThis as { __canalRecallShopSpan?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopSpan === 'boolean') return g.__canalRecallShopSpan;
  return (cached ??= shopSpanEnabled(g.location?.search ?? null, g.process?.env?.SHOP_SPAN ?? null));
}

/** A street-facing wall in local metres (east, north). */
export type FrontEdge = { x0: number; y0: number; x1: number; y1: number };
export type SpanCandidate = { id: string; ring: ReadonlyArray<readonly [number, number]>; fronts: readonly FrontEdge[] };
/** Two rings touch: some vertex of one lies within this of the other's boundary (m). */
export const TOUCH_M = 0.35;
/** A member's front lies on the host's street line: parallel (|cos| >= SPAN_COS) and its midpoint within SPAN_LINE_M of the line. */
export const SPAN_COS = 0.9, SPAN_LINE_M = 3.5;
/** At most this many buildings in one span (a business over more is a department store, its own front). */
export const SPAN_MAX = 8;

const segD = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
export function ringsTouch(a: SpanCandidate['ring'], b: SpanCandidate['ring']): boolean {
  const near = (p: SpanCandidate['ring'], q: SpanCandidate['ring']) => p.some(([x, y]) => { for (let i = 0; i + 1 < q.length; i++) if (segD(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], x, y) <= TOUCH_M) return true; return false; });
  return near(a, b) || near(b, a);
}

export type Span = {
  /** Members in order along the street line (the host among them). */
  members: string[];
  /** The whole run on the host's street line, local metres: start and end. */
  from: [number, number]; to: [number, number];
  /** Each member's own front on the line (the edge the span took), for the extract's per-member `at`. */
  fronts: Record<string, FrontEdge>;
};
/**
 * The span of a business hosted on `host` (front `hostFront`) over the `wanted` neighbours: the wanted candidates that
 * hold no other business (`free`), front the host's street line, and touch the host through a chain of such members.
 * Null when no neighbour qualifies.
 */
export function spanOf(host: SpanCandidate, hostFront: FrontEdge, wanted: readonly SpanCandidate[], free: (id: string) => boolean): Span | null {
  const len = Math.hypot(hostFront.x1 - hostFront.x0, hostFront.y1 - hostFront.y0) || 1, ux = (hostFront.x1 - hostFront.x0) / len, uy = (hostFront.y1 - hostFront.y0) / len;
  const onLine = (e: FrontEdge) => {
    const l = Math.hypot(e.x1 - e.x0, e.y1 - e.y0); if (l < 1) return false;
    const cos = Math.abs(((e.x1 - e.x0) * ux + (e.y1 - e.y0) * uy) / l), mx = (e.x0 + e.x1) / 2 - hostFront.x0, my = (e.y0 + e.y1) / 2 - hostFront.y0;
    return cos >= SPAN_COS && Math.abs(mx * -uy + my * ux) <= SPAN_LINE_M;
  };
  const fronts: Record<string, FrontEdge> = { [host.id]: hostFront };
  const pool = wanted.filter(c => c.id !== host.id && free(c.id)).map(c => {
    // The member's longest front on the line.
    const f = c.fronts.filter(onLine).sort((p, q) => Math.hypot(q.x1 - q.x0, q.y1 - q.y0) - Math.hypot(p.x1 - p.x0, p.y1 - p.y0))[0];
    return f ? { c, f } : null;
  }).filter((v): v is { c: SpanCandidate; f: FrontEdge } => !!v);
  const chain: SpanCandidate[] = [host], left = [...pool];
  for (let grew = true; grew && chain.length < SPAN_MAX;) {
    grew = false;
    for (let i = 0; i < left.length && chain.length < SPAN_MAX; i++) {
      if (!chain.some(m => ringsTouch(m.ring, left[i].c.ring))) continue;
      chain.push(left[i].c); fronts[left[i].c.id] = left[i].f; left.splice(i, 1); i--; grew = true;
    }
  }
  if (chain.length < 2) return null;
  const t = (x: number, y: number) => (x - hostFront.x0) * ux + (y - hostFront.y0) * uy;
  let t0 = Infinity, t1 = -Infinity;
  const mid: Record<string, number> = {};
  for (const m of chain) { const f = fronts[m.id], a = t(f.x0, f.y0), b = t(f.x1, f.y1); t0 = Math.min(t0, a, b); t1 = Math.max(t1, a, b); mid[m.id] = (a + b) / 2; }
  return { members: chain.map(m => m.id).sort((p, q) => mid[p] - mid[q]), from: [hostFront.x0 + ux * t0, hostFront.y0 + uy * t0], to: [hostFront.x0 + ux * t1, hostFront.y0 + uy * t1], fronts };
}

/**
 * The mesher's part (threeBuildingMesh.ts retailFrontOn): a member's front on its run [0, L] of a wall frame, given the
 * whole span's two ends projected on that frame (`a`, `c` along it, m). The front covers the member's whole run; an end
 * where the span goes on is a join (no end post, the fascia to the run's end). The board is lettered once: by the
 * member whose run holds the span's middle (the run's start included, its end only at the span's end), centred on the
 * middle and up to 4.5 m either side within the whole span, the letters running on over the neighbour's board.
 */
export function spanOnRun(L: number, a: number, c: number): { s0: number; s1: number; joinStart: boolean; joinEnd: boolean; word: [number, number] | null } {
  const lo = Math.min(a, c), hi = Math.max(a, c), joinStart = lo < -0.5, joinEnd = hi > L + 0.5;
  const s0 = joinStart ? 0 : Math.max(0, Math.min(0.3, lo)), s1 = joinEnd ? L : Math.min(L, Math.max(L - 0.3, hi));
  const mid = (lo + hi) / 2, owns = mid >= (joinStart ? 0 : -0.5) && (joinEnd ? mid < L : mid <= L + 0.5);
  if (!owns) return { s0, s1, joinStart, joinEnd, word: null };
  const half = Math.min(mid - lo - 0.2, hi - mid - 0.2, 4.5);
  return { s0, s1, joinStart, joinEnd, word: half >= 0.6 ? [mid - half, mid + half] : [s0, s1] };
}

// Lane r25-d (plan steps 4 and 6): the fill. A shop front with no trade from any source draws by its BAG function (a
// winkel unit a goods-family front, a bijeenkomst unit the horeca family), an OSM-vacant unit the vacant look, and a
// BAG shop pand that drew no shop at all gets a front at its unit. The extract lists those rows (`fill`); default on,
// `?shopFill=0` (SHOP_FILL=0 in Node) drops them, so every other feature is as it was.
export const SHOP_FILL_DEFAULT = true;
export function shopFillEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shopFill=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHOP_FILL_DEFAULT : v === '1';
}
let fillCached: boolean | undefined;
/** The flag for this page, worker or process; a test sets `__canalRecallShopFill`. */
export function shopFillOn(): boolean {
  const g = globalThis as { __canalRecallShopFill?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopFill === 'boolean') return g.__canalRecallShopFill;
  return (fillCached ??= shopFillEnabled(g.location?.search ?? null, g.process?.env?.SHOP_FILL ?? null));
}
/** The fill's choice for a front with no trade: vacant, else by the pand's larger shop space (BAG m2). */
export function fillTemplate(vacant: boolean, winkelM2: number, bijeenkomstM2: number): 'vacant' | 'famGoods' | 'famHoreca' | null {
  if (vacant) return 'vacant';
  if (winkelM2 <= 0 && bijeenkomstM2 <= 0) return null;
  return bijeenkomstM2 > winkelM2 ? 'famHoreca' : 'famGoods';
}
