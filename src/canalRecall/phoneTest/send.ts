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
/** The database takes 600 characters a document and 20 rides a test (firestore.rules), so the list of hitches goes in up to three more, numbered after the rides. */
const EACH_CHARS = 540, EACH_PARTS = 3, MOST_RIDES = 20;
/** One ride as the database takes it; with `part` from 1 on, that piece of its list of hitches, or null when there is none. */
export function rideFields(s: TestState, n: number, device: string, version: string): Fields;
export function rideFields(s: TestState, n: number, device: string, version: string, part: number): Fields | null;
export function rideFields(s: TestState, n: number, device: string, version: string, part = 0): Fields | null {
  const { variant, code, ...whole0 } = s.results[n];
  let result: object = whole0;
  const each = whole0.kind === 'done' ? whole0.figures.each : undefined;
  if (each !== undefined && whole0.kind === 'done') { const { each: _, ...figures } = whole0.figures; result = { ...whole0, figures }; }
  const ride = n + part * s.plan.length;
  if (part) {
    const piece = each?.slice((part - 1) * EACH_CHARS, part * EACH_CHARS);
    if (!piece || part > EACH_PARTS || ride >= MOST_RIDES) return null;
    result = { of: n, part, each: piece };
  }
  const text = (v: string, most: number) => ({ stringValue: v.slice(0, most) }), whole = (v: number) => ({ integerValue: String(Math.round(v)) });
  return { v: whole(1), test: whole(s.startedAt), ride: whole(ride), of: whole(part ? MOST_RIDES : s.plan.length), variant: text(variant, 20), result: text(JSON.stringify(result), 600), device: text(device, 120), version: text([version, code].filter(Boolean).join(' '), 40) };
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
  const sendOne = async (fields: Fields): Promise<boolean> => {
    // 409, or 403 where the rules see it as a change: the number is taken today.
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const r = await post(`${DOCUMENTS}?documentId=${documentId(Date.now(), random())}`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
        if (r.ok) return true;
        if (r.status !== 409 && r.status !== 403) return false;
      } catch { return false; }
    }
    return false;
  };
  for (; sent < s.results.length; sent++) {
    if (!await sendOne(rideFields(s, sent, device, version))) return sent;
    // The ride counts as sent without them: a list that is cut short says so itself.
    for (let part = 1, more; (more = rideFields(s, sent, device, version, part)) && await sendOne(more); part++);
  }
  return sent;
}
