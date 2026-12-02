/**
 * Round 18 (cronj-1-17 plot 6): a series keeps one window cell. A shared design states its bays for the plot it was read
 * on; drawn on a much narrower member the same count squeezes every bay (cronj 141046, 6.07 m, put in plot 7's 15.3 m
 * five-bay design: 1.2 m bays, windows drawn as slits under a tree the strip could not read). Like `seriesFamily` for the
 * brick, the series value wins over a member's squeeze: a member whose bay pitch falls under `minShare` of the series
 * pitch (the widest member's: the one the design's rhythm was read on) draws the bays its width holds at the series
 * pitch, as placement overrides (`bays`, `bayWidths` removed, the door bay kept inside). A member whose strip reads at
 * least the design's window count keeps it (the photo shows the squeeze). Pure; mutates the plots' placements and
 * returns receipts.
 */
import type {FaceDesigns} from './designs.ts';

export const SERIES_CELL = {minShare: 0.6} as const;

export function holdSeriesCells(fd: FaceDesigns, widthM: Map<string, number>, stripCount: Map<string, number | null> = new Map(), r = SERIES_CELL): {pand: string; design: string; receipt: string}[] {
  const out: {pand: string; design: string; receipt: string}[] = [];
  for (const d of fd.designs) {
    const bays = d.type?.body?.bays;
    if (!d.type || typeof bays !== 'number' || bays < 2) continue;
    const plots = fd.plots.filter(p => p.design === d.id && widthM.has(p.pandId));
    if (plots.length < 2) continue;
    const widest = Math.max(...plots.map(p => widthM.get(p.pandId)!)), pitch = widest / bays;
    for (const p of plots) {
      const w = widthM.get(p.pandId)!, own = p.placement?.overrides?.bays;
      if (own !== undefined || w / bays >= r.minShare * pitch) continue;
      const seen = stripCount.get(p.pandId);
      if (seen != null && seen >= bays) continue;
      const n = Math.max(1, Math.round(w / pitch));
      if (n >= bays) continue;
      const pl = (p.placement ??= {} as NonNullable<typeof p.placement>);
      pl.overrides = {...(pl.overrides ?? {}), bays: n, ...(d.type.body.bayWidths ? {bayWidths: null} : {})};
      const grounds = (d.type.grounds ?? {}) as Record<string, {doorBay?: number | null}>, groundName = (pl as {ground?: string}).ground ?? Object.keys(grounds)[0];
      const door = pl.doorBay !== undefined ? pl.doorBay : groundName ? grounds[groundName]?.doorBay : undefined;
      if (typeof door === 'number' && door >= n) pl.doorBay = n - 1;
      out.push({pand: p.pandId, design: d.id, receipt: `${d.id} draws ${bays} bays at ${pitch.toFixed(2)} m on its widest plot; ${p.pandId.slice(-6)} is ${w.toFixed(2)} m (${(w / bays).toFixed(2)} m bays): ${n} bays at the series pitch${seen == null ? ', the strip reads no windows there' : `, the strip reads ${seen}`}`});
    }
  }
  return out;
}
