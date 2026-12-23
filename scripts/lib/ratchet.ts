// A list of known faults that may only shrink: each fault's key with its measure (fronts, metres, a count). Shared by the
// citywide checks that count a kind of fault David caught by eye, so one rule holds in all of them. Pure.
export interface RatchetFail { key: string; kind: 'new' | 'worse' | 'fixed'; why: string }

/**
 * Compare today's faults with the known list. A new key or a larger measure fails; so does a smaller or missing one, until
 * the list is updated, so a gain cannot be lost again unseen. `next` is the list after an update: it never grows. No list at
 * all (null, a new check's first run) takes everything; an empty one is a clean city and takes nothing.
 */
export function ratchet(known: Readonly<Record<string, number>> | null, now: Readonly<Record<string, number>>, slack = 0): { fails: RatchetFail[]; next: Record<string, number> } {
  if (!known) return { fails: [], next: { ...now } };
  const fails: RatchetFail[] = [], next: Record<string, number> = {};
  for (const [key, v] of Object.entries(now)) {
    if (!(key in known)) { fails.push({ key, kind: 'new', why: `${v}, not in the known list` }); continue; }
    if (v > known[key] + slack) fails.push({ key, kind: 'worse', why: `${v}, was ${known[key]}` });
    else if (v < known[key] - slack) fails.push({ key, kind: 'fixed', why: `down to ${v} from ${known[key]}: run --update` });
    next[key] = Math.min(v, known[key]);
  }
  for (const key of Object.keys(known)) if (!(key in now)) fails.push({ key, kind: 'fixed', why: 'no longer wrong: run --update' });
  return { fails, next };
}
