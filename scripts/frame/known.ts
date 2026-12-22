/** The places where a ride saw the sky through the ground: `npm run check:see-through` shoots them again, and each may only get better. */
import { ratchet } from '../lib/ratchet.ts';
import { checkedPose, type Pose } from './options.ts';

/** `pct`: share of the desktop picture that is a hole, in per cent; 0 is a mended place, kept so that it stays mended. */
export interface KnownPlace { at: [lat: number, lng: number, heading: number]; pct: number }
export type KnownPlaces = Record<string, KnownPlace>;
/** The same hole differs this much between two rides (the camera's height settles a little differently): 2.44 to 2.81 % at Uitdammerdijk. */
const slackPct = (was: number): number => 0.02 + 0.25 * was;

export const placesOf = (known: KnownPlaces): Pose[] => Object.entries(known).map(([name, p]) => checkedPose(name, ...p.at));

/** What is wrong against the list, and the list to write on --update (never worse than it was). */
export function judge(known: KnownPlaces, now: Readonly<Record<string, number>>): { fails: string[]; next: KnownPlaces } {
  const was = Object.fromEntries(Object.entries(known).map(([k, p]) => [k, p.pct]));
  const steady = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, k in was && v > 0 && Math.abs(v - was[k]) <= slackPct(was[k]) ? was[k] : v])), { fails, next } = ratchet(was, steady);
  return { fails: fails.map(f => `${f.key}: ${f.kind === 'fixed' ? 'better, ' : ''}${f.why}`), next: Object.fromEntries(Object.entries(known).map(([k, p]) => [k, { ...p, pct: next[k] ?? p.pct }])) };
}
