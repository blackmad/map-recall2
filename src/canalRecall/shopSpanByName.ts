// Lane shop-small-fixes-20261211, cluster R6a (note 7089a49b, De Clercqstraat 52.37156 4.87381: "sterk is split across
// multiple buildings/styles, why?"). Sterk has two OSM nodes on touching pands, one tagged shop=wine (wineShop, pand
// 236141) and one shop=convenience (minimarket, 236815): shopSpan.ts joins neighbours only on an address range, a
// multi-pand BAG unit or a second source, so the game drew two different shops side by side. The same business name on
// a touching pand along the same street line is one tenant: the span takes it (spanOf still requires touching rings on
// the host's street line, at most SPAN_MAX), and every member draws the host's template (the host is the bigger shop:
// build-templates.ts orders hosts by BAG shop area). SHOP_SPAN_NAME=1 at build time; off, the extract is as before.

/** A placed row's name candidates further than this from the host's point are not looked at (m; a span is <= 8 pands). */
export const NAME_SPAN_M = 40;

/** Default on (lane fb-shop-extent-20261213, note 7089a49b Sterk); `SHOP_SPAN_NAME=0` turns it off. */
export const SHOP_SPAN_NAME_DEFAULT = true;
export function shopSpanNameOn(env: Record<string, string | undefined> = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}): boolean {
  const v = env.SHOP_SPAN_NAME;
  return v === undefined ? SHOP_SPAN_NAME_DEFAULT : v === '1';
}

/** The name as letters and digits only. Stricter than retailSources sameName (whose token-subset rule joined "Noord" to
 *  "Slagerij Noord"): a span by name alone needs the same name, spelled the same. */
export const strictName = (v: string | undefined): string => (v ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/** The pands whose row names the host's business, within NAME_SPAN_M of the host's point (local metres). */
export function sameNameNeighbours<R extends { name: string; xy: readonly [number, number] }>(hostId: string, host: R, rows: Iterable<readonly [string, R]>): string[] {
  const out: string[] = [];
  if (!host.name.trim()) return out;
  for (const [id, r] of rows) {
    if (id === hostId || Math.hypot(r.xy[0] - host.xy[0], r.xy[1] - host.xy[1]) > NAME_SPAN_M) continue;
    if (strictName(r.name) && strictName(r.name) === strictName(host.name)) out.push(id);
  }
  return out;
}

/** A span member's row under the name rule: the host's template (and chain), its own point and name kept. */
export function memberRow<R extends { t: string; chain?: string }>(member: R, host: R): R {
  if (member.t === host.t && member.chain === host.chain) return member;
  const { chain: _drop, ...rest } = member;
  return { ...rest, t: host.t, ...(host.chain ? { chain: host.chain } : {}) } as R;
}

/**
 * Resolve one consistent board string (`#fascia/#letters` or `#fascia/#letters/#frame`) for every member of a multi-pand
 * span so adjacent pands of the same business never draw mismatched styles (e.g. Sterk 7089a49b, Checkpoint Charlie 5e3c2e7f,
 * 838bed6c). Priority: existing `spanBoards` entry on any member -> host's measured `boards` entry -> first member's
 * measured `boards` entry -> undefined (every member then falls back to the shared template look).
 */
export function unifySpanBoard(
  hostId: string,
  members: readonly string[],
  spanBoards?: Readonly<Record<string, string>>,
  boards?: Readonly<Record<string, string>>,
): string | undefined {
  for (const id of [hostId, ...members]) {
    if (spanBoards?.[id]) return spanBoards[id];
  }
  if (boards?.[hostId]) return boards[hostId];
  for (const id of members) {
    if (boards?.[id]) return boards[id];
  }
  return undefined;
}
