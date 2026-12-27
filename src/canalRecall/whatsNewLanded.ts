/**
 * When each What's New note went live. A note carries the day it was written, and a landing brings many notes at once,
 * so sorted by that day the newest ones stood among notes that had been live for a day (David, 2026-12-26: "Why don't I
 * see anything except bikes square on what's new?").
 *
 * whats-new-landed.json holds the landing time of every note. scripts/whats-new/landed.ts works it out from main's own
 * history while the site is published, so nobody writes it by hand. A note without one has not landed (a branch, a
 * local copy) and comes first.
 */

export interface LandedNote { date: string; title: string; images?: ReadonlyArray<{ src?: string } | string> }

export interface LandedFile {
  /** The commit of main this file is worked out up to. */
  through: string;
  /** Landing times, oldest first. */
  landings: string[];
  /** Note key to its landing's place in `landings`. */
  notes: Record<string, number>;
}

export interface LandedGroup<N> { kind: 'waiting' | 'newest' | 'day'; /** The time of its newest landing; null while waiting. */ at: string | null; notes: { note: N; at: string | null }[] }

export const landedKey = (note: LandedNote): string => `${note.date}|${note.title}`;

export function landedAt(note: LandedNote, landed: LandedFile | null | undefined): string | null {
  return landed?.landings[landed.notes[landedKey(note)] ?? -1] ?? null;
}

const dayOf = (iso: string): string => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/** Newest landing first; inside a landing by the day written, then as the file has them. No landing file: by the day written alone. */
export function newestFirst<N extends LandedNote>(notes: readonly N[], landed: LandedFile | null | undefined): N[] {
  const time = (n: N) => { const at = landedAt(n, landed); return at ? Date.parse(at) : Infinity; };
  const keyed = notes.map(note => ({ note, time: landed ? time(note) : 0 }));
  return keyed.sort((a, b) => (a.time === b.time ? 0 : b.time - a.time) || b.note.date.localeCompare(a.note.date)).map(k => k.note);
}

/** The list in parts: what has not landed yet, the newest landing on its own, then one part for each day before it. */
export function landedGroups<N extends LandedNote>(notes: readonly N[], landed: LandedFile): LandedGroup<N>[] {
  const groups: LandedGroup<N>[] = [];
  let newest: string | null = null;
  for (const note of newestFirst(notes, landed)) {
    const at = landedAt(note, landed), last = groups.at(-1);
    if (at) newest ??= at;
    const kind = !at ? 'waiting' : at === newest ? 'newest' : 'day';
    if (last && last.kind === kind && (kind !== 'day' || dayOf(last.at!) === dayOf(at!))) last.notes.push({ note, at });
    else groups.push({ kind, at, notes: [{ note, at }] });
  }
  return groups;
}

const firstImage = (n: LandedNote): string | undefined => { const i = n.images?.[0]; return typeof i === 'string' ? i : i?.src; };

/**
 * Add one landing of main: `before` and `after` are the notes on either side of it. A note that was only given another
 * title or day keeps its own time; it is known by its first picture.
 */
export function addLanding(file: LandedFile, commit: string, at: string, before: readonly LandedNote[], after: readonly LandedNote[]): void {
  file.through = commit;
  const now = new Set(after.map(landedKey)), gone = new Map<string, number>();
  for (const n of before) { const key = landedKey(n), place = file.notes[key], image = firstImage(n); if (!now.has(key) && image && place !== undefined) gone.set(image, place); }
  let own = -1;
  for (const n of after) {
    const key = landedKey(n);
    if (file.notes[key] !== undefined) continue;
    const renamed = gone.get(firstImage(n) ?? '');
    if (renamed !== undefined) { file.notes[key] = renamed; continue; }
    if (own < 0) own = file.landings.push(at) - 1;
    file.notes[key] = own;
  }
}

declare global { interface Window { CanalWhatsNewLanded?: { landedGroups: typeof landedGroups; newestFirst: typeof newestFirst } } }
if (typeof window !== 'undefined') window.CanalWhatsNewLanded = { landedGroups, newestFirst };
