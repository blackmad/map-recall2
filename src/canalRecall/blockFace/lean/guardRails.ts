/**
 * Lean faces, guard rails that are no balcony (face round 7, 2026-12-02). `balconies` draws a French window: each balcony
 * bay's window goes down to the storey floor and 15 % wider (buildingRecipe/fit.ts), whatever the style. The authors
 * read the low iron rail across a sash window (a window guard over a sill 0.8-0.9 m up the storey) as `balconies: guard`,
 * and every brick row of the round-6 ring faces drew big floor-length panes with balconettes the photo does not show
 * (heije-40-56 d4: drawn 0.84 of the storey against the strip's 0.44; bellamy-127-141 d1/d2 0.76 against 0.47-0.57).
 *
 * The strip says which: a French window's opening reaches the storey floor, a guarded sash stands on a sill. Per design
 * front with non-projecting `guard` balconies on at least half its bays (so the strip's storey row profile is the balcony
 * windows'), the sill of every balcony storey read on its plots (`headShare - heightShare` of the storey band) is pooled;
 * when the median stands at least `sillShare` up the storey on at least `minReadings` readings, the balconies are a
 * window guard: dropped, a receipt in the design's notes (the revise guard refuses re-adding them without new evidence,
 * comparePatch.ts measuredOf) and a schema limit (the kit has no sill rail). Pure; byte-identical where no front qualifies.
 */
import type {FaceDesigns} from './designs.ts';
import type {FrontWindowReading} from './windowSize.ts';

export const GUARD_RAILS = {
  /** A pooled sill this far up the storey band (share of its height) is a sash on a sill, not a French window. */
  sillShare: 0.12,
  /** Readings needed (balcony storeys x read plots). */
  minReadings: 2,
  /** Storey readings kept: the window between these shares of its storey (a misread row is neither). */
  plausibleHeight: [0.3, 0.95] as const,
  /** Balcony bays over all bays at least this (else the storey row profile is the other bays' windows). */
  bayShare: 0.5,
} as const;

export const GUARD_RAIL_RECEIPT = 'lean guard rails (guardRails.ts, strip sills)';

export interface AppliedGuardRails { design: string; front: number; storeys: number[]; sillShare: number; readings: number; receipt: string }

interface BalconyFields { storeys: number[]; bays: number[]; style?: string; projecting?: boolean; storeyBays?: Record<string, number[]> }
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** The pooled strip sill share of a design front's balcony storeys, and how many storey readings it rests on. */
export function balconySills(rs: FrontWindowReading[], storeys: number[], r = GUARD_RAILS): {sillShare: number; readings: number} {
  const v: number[] = [];
  for (const x of rs) for (const s of x.strip?.storeys ?? []) {
    if (!s || !storeys.includes(s.storey) || s.heightShare < r.plausibleHeight[0] || s.heightShare > r.plausibleHeight[1]) continue;
    v.push(+(s.headShare - s.heightShare).toFixed(2));
  }
  return {sillShare: +median(v).toFixed(2), readings: v.length};
}

/** Drops `guard` balconies whose windows the strip shows on a sill (see the module note); returns what changed. */
export function settleGuardRails(fd: FaceDesigns, rs: FrontWindowReading[], r = GUARD_RAILS): AppliedGuardRails[] {
  const out: AppliedGuardRails[] = [];
  for (const d of fd.designs) {
    if (!fd.plots.some(p => p.design === d.id)) continue;
    const fronts: Record<string, unknown>[] = d.design ? d.design.fronts as unknown as Record<string, unknown>[] : d.type ? [d.type.body as Record<string, unknown>] : [];
    fronts.forEach((f, front) => {
      const b = f.balconies as BalconyFields | undefined;
      if (!b || (b.style ?? 'guard') !== 'guard' || b.projecting || b.storeyBays || f.balconyRun) return;
      const bays = Array.isArray(f.bays) ? (f.bays as unknown[]).length : typeof f.bays === 'number' ? f.bays : Array.isArray(f.bayWidths) ? (f.bayWidths as unknown[]).length : 0;
      if (!bays || b.bays.length / bays < r.bayShare) return;
      const mine = rs.filter(x => x.design === d.id && x.front === front);
      const {sillShare, readings} = balconySills(mine, b.storeys, r);
      if (readings < r.minReadings || !(sillShare >= r.sillShare)) return;
      delete f.balconies;
      const receipt = `${GUARD_RAIL_RECEIPT}${front ? `, front ${front}` : ''}: balconies (guard, storeys ${b.storeys.join(',')}, bays ${b.bays.join(',')}) dropped: the strip's windows on those storeys stand on a sill ${sillShare} up the storey (median of ${readings} storey readings on ${mine.filter(x => x.strip).length} plot(s)), not on the floor as a French window does`;
      const holder = (d.design ?? d.type) as {notes?: string[]};
      holder.notes = [...(holder.notes ?? []), receipt];
      out.push({design: d.id, front, storeys: b.storeys, sillShare, readings, receipt});
    });
  }
  return out;
}

/** The design fronts (0-based) whose guard balconies were dropped on the strip's sills, from the receipts in the notes. */
export function guardRailFronts(notes: readonly string[] | undefined): number[] {
  const out = new Set<number>();
  for (const n of notes ?? []) { if (!n.startsWith(GUARD_RAIL_RECEIPT)) continue; const m = /^[^:]*?, front (\d+):/.exec(n); out.add(m ? +m[1] : 0); }
  return [...out].sort();
}
