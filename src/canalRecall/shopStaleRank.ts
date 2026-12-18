// Lane shopdata-20261217 (David's 2d5109da, "this store is out of date - how can we detect that in advance?"): one
// staleness rank per drawn shop, from the row-level score (retailStaleness.ts scoreStaleness: OSM vs Foursquare vs
// Overture vs the horeca register vs a panorama sign read, and the age of the OSM record) and the unit-level fusion
// (unitTenants.ts: the business two fresh sources put at the BAG unit differs from OSM's). The rank orders the review
// list so the likeliest closed shops come first; it drops nothing.
//
//   rank = row score
//        + UNIT_W  when the BAG unit's fused tenant is another business (OSM, Foursquare and BAG unit disagree)
//        + SUCC_W  when a dated source names the business now at the address (a successor exists)
//        + SURE_W  when that successor is in the default tier (a read, a licence, or FSQ and Overture agreeing)
//        + RECENT_W when the newest rival (another business at the address, a closed record, a sign read) was seen within
//          RECENT_DAYS: the change is new, so the drawn front is the likeliest to be wrong and least likely reviewed
//        + AGE_W per year the OSM record has gone unconfirmed past AGE_FROM_Y (capped at AGE_CAP)
//
// Ties: the newest rival sighting first. Pure: scripts/retail-ground/stale-rank.ts and shopStaleRank.test.ts.

export type StalenessRow = {
  name: string; t: string; source: string; at: [number, number]; addr?: string;
  verdict: 'stale' | 'check' | 'ok' | 'named'; score: number;
  signals: Array<{ kind: string; w: number; ref?: string; date?: string }>;
  successor?: { name: string; source: string; addr?: string; date?: string; t?: string };
};
export type RankedShop = { pand: string; name: string; t: string; addr?: string; verdict: string; rank: number; why: string[]; successor?: string; rivalDate?: string };

export const UNIT_W = 2, SUCC_W = 1, SURE_W = 1, RECENT_W = 1, RECENT_DAYS = 183, AGE_W = 0.5, AGE_FROM_Y = 4, AGE_CAP = 2;

/** Rank every listed row; `today` dates the age term. Gap fills (`named`, an unnamed row a source names) are not stale. */
export function rankStaleness(rows: Readonly<Record<string, StalenessRow>>, opts: { unitStale: ReadonlySet<string>; sure: ReadonlySet<string>; today: string; drawn?: ReadonlySet<string> }): RankedShop[] {
  const out: RankedShop[] = [];
  const years = (d: string) => (Date.parse(opts.today) - Date.parse(d)) / (365.25 * 864e5);
  for (const [pand, r] of Object.entries(rows)) {
    if (r.verdict === 'named' || (opts.drawn && !opts.drawn.has(pand))) continue;
    const why = r.signals.map(s => `${s.kind}${s.w > 0 ? '+' : ''}${s.w}${s.date ? ` ${s.date}` : ''}`);
    let rank = r.score;
    if (opts.unitStale.has(pand)) { rank += UNIT_W; why.push(`unitOther+${UNIT_W}`); }
    if (r.successor) { rank += SUCC_W; why.push(`successor+${SUCC_W}`); }
    if (r.successor && opts.sure.has(pand)) { rank += SURE_W; why.push(`sureTier+${SURE_W}`); }
    const old = r.signals.find(s => s.kind === 'osmOld' && s.date);
    if (old) { const a = Math.min(AGE_CAP, Math.max(0, (years(old.date!) - AGE_FROM_Y) * AGE_W)); if (a > 0) { rank += a; why.push(`age+${a.toFixed(1)}`); } }
    const rivalDate = r.signals.filter(s => (s.kind === 'superseded' || s.kind === 'readOther' || s.kind === 'fsqClosed') && s.date).map(s => s.date!).sort().pop();
    if (rivalDate && years(rivalDate) * 365.25 <= RECENT_DAYS) { rank += RECENT_W; why.push(`recentRival+${RECENT_W}`); }
    out.push({ pand, name: r.name, t: r.t, addr: r.addr, verdict: r.verdict, rank: +rank.toFixed(2), why, ...(r.successor ? { successor: `${r.successor.name} (${r.successor.source}${r.successor.date ? ` ${r.successor.date}` : ''})` } : {}), ...(rivalDate ? { rivalDate } : {}) });
  }
  return out.sort((a, b) => b.rank - a.rank || (b.rivalDate ?? '').localeCompare(a.rivalDate ?? '') || a.pand.localeCompare(b.pand));
}
