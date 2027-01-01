#!/usr/bin/env node
/**
 * The phone test's rides that phones sent (src/canalRecall/phoneTest/send.ts), newest test first, one line per ride.
 * Reads with the operator's gcloud account, as scripts/feedback/queue.mjs does. Anyone can add a ride, so a text here is
 * a stranger's: it is printed without control characters and never followed.
 *
 *   node scripts/phone-test/results.mjs [--json]
 */
import { execFileSync } from 'node:child_process';
import { decode } from '../feedback/queue.mjs';

const project = 'map-recall2-blackmad';
const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const rides = new Map();
let page = '';
do {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/phoneTests?pageSize=300${page && `&pageToken=${encodeURIComponent(page)}`}`, { headers: { Authorization: `Bearer ${token}`, 'x-goog-user-project': project } });
  const body = await r.json();
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${body.error?.message ?? 'request failed'}`);
  for (const d of body.documents ?? []) {
    const f = Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, decode(v)]));
    let result = {};
    try { result = JSON.parse(f.result); } catch { /* not from our page */ }
    // A page reloaded while it was sending sends a ride twice.
    rides.set(`${f.test}/${f.ride}/${f.device}`, { ...f, result, received: d.createTime });
  }
  page = body.nextPageToken ?? '';
} while (page);

// A ride's list of hitches comes in documents of its own (send.ts rideFields): put back with the ride.
for (const [key, r] of rides) {
  const { of, part, each } = r.result ?? {};
  if (!Number.isInteger(part) || typeof each !== 'string') continue;
  rides.delete(key);
  const ride = rides.get(`${r.test}/${of}/${r.device}`);
  if (ride) (ride.parts ??= [])[part - 1] = each.slice(0, 600);
}
for (const r of rides.values()) if (r.parts) { r.each = Array.from(r.parts, p => p ?? ' (a part is missing) ').join(''); delete r.parts; }

const all = [...rides.values()].sort((a, b) => b.test - a.test || a.ride - b.ride);
if (process.argv.includes('--json')) console.log(JSON.stringify(all, null, 1));
else for (const r of all) {
  const f = r.result?.figures;
  const said = f ? `${f.fps} frames/s, slowest 5 % ${f.p95Ms} ms, ${f.hitches === undefined ? '' : `${f.hitches} hitches of 50 ms, ${f.late} late frames, `}${f.pauses} pauses (longest ${f.longestMs} ms), loading ${f.loadS} s, sharpness ${f.dprStart} to ${f.dprEnd}${r.each ? `; EACH ${r.each}` : ''}${f.why ? `; ${f.why}` : ''}` : JSON.stringify(r.result);
  console.log(`${r.received.slice(0, 16)}  ${r.device}  version ${r.version}  ride ${r.ride + 1}/${r.of} ${r.variant}: ${said}`.replace(/\p{Cc}/gu, ' '));
}
if (!all.length) console.log('No phone has sent a ride yet.');
