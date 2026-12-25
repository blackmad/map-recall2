/**
 * Sends the phone test's outcomes to the game's database (David 2026-12-25: "why not have the phone-test automatically
 * report/upload the stats results"): one document per ride in `phoneTests`, only figures and the kind of device. The page
 * has no sign-in, so the database takes these from anyone but only as new documents of exactly this shape, and an id is
 * the day and a number under 1,000: no more than that a day (firestore.rules). `node scripts/phone-test/results.mjs` reads them.
 */
import type { TestState } from './model.ts';

const DOCUMENTS = 'https://firestore.googleapis.com/v1/projects/map-recall2-blackmad/databases/(default)/documents/phoneTests';
const LIVE = /^((www\.)?rideamsterdam\.nl|rideamsterdam\.pages\.dev)$/;
const DAY_MS = 86_400_000;

/** Only the live site sends: a local copy's or a test's rides are not a phone's. */
export const sends = (host: string): boolean => LIVE.test(host);

export interface Device { userAgent: string; width: number; height: number; ratio: number }
export function deviceLabel(d: Device): string {
  const os = /(?:iPhone )?OS (\d+[_.]\d+)|Android (\d+)|Mac OS X/.exec(d.userAgent);
  // Safari freezes the number after `OS` at an old one; its own version is the phone's.
  const safari = /Version\/(\d+\.\d+)/.exec(d.userAgent)?.[1];
  const name = !os ? 'Other' : os[2] ? `Android ${os[2]}` : os[1] ? `iOS ${safari ?? os[1].replace('_', '.')}` : 'Mac or iPad';
  return `${name} · ${d.width} × ${d.height} points, ${Math.round(d.ratio * 100) / 100}×`;
}

export type Fields = Record<string, { stringValue: string } | { integerValue: string }>;
/** One ride as the database takes it. */
export function rideFields(s: TestState, n: number, device: string, version: string): Fields {
  const { variant, ...result } = s.results[n];
  const text = (v: string, most: number) => ({ stringValue: v.slice(0, most) }), whole = (v: number) => ({ integerValue: String(Math.round(v)) });
  return { v: whole(1), test: whole(s.startedAt), ride: whole(n), of: whole(s.plan.length), variant: text(variant, 20), result: text(JSON.stringify(result), 600), device: text(device, 120), version: text(version, 40) };
}

export const documentId = (now: number, random: number): string => `${Math.floor(now / DAY_MS)}-${Math.floor(random * 1000)}`;

type Post = (url: string, init: RequestInit) => Promise<{ ok: boolean; status: number }>;
/**
 * Sends what has not been sent yet and says how many rides are sent now. A test from before the page said that it sends
 * (`tells` missing) stays on the phone.
 */
export async function sendResults(s: TestState, device: string, version: string, post: Post = fetch, random = Math.random): Promise<number> {
  let sent = s.sent ?? 0;
  if (!s.tells) return sent;
  for (; sent < s.results.length; sent++) {
    let ok = false;
    // 409, or 403 where the rules see it as a change: the number is taken today.
    for (let attempt = 0; attempt < 4 && !ok; attempt++) {
      try {
        const r = await post(`${DOCUMENTS}?documentId=${documentId(Date.now(), random())}`, {
          method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: rideFields(s, sent, device, version) }),
        });
        ok = r.ok;
        if (!ok && r.status !== 409 && r.status !== 403) return sent;
      } catch { return sent; }
    }
    if (!ok) return sent;
  }
  return sent;
}
