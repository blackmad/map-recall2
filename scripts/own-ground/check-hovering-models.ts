// Hand-built models that stand over the ground (David, 2026-12-25, the National Monument on the Dam: "floating"). For every
// model this lays its foot on the game's own ground, as the game places it (modelBases.json, and the 0.6 m its walls run on
// into the ground, modelFoot.ts), and measures the daylight left under it. A monument that stands on the wrong height all
// round counts too, because its steps then start on a plinth that is not there.
//   npm run check:hovering-models                       every model against check-hovering-models.known.json
//   npm run check:hovering-models -- --only=id          one model, with its numbers
//   npm run check:hovering-models -- --update           lowers the known list to what is measured; it never grows
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { modelBaseOf } from '../../src/canalRecall/ownGround/modelBases.ts';
import { daylightOf } from './daylight.ts';
import { ratchet } from '../lib/ratchet.ts';

const KNOWN = 'scripts/own-ground/check-hovering-models.known.json', SLACK_M = 0.1;
const args = process.argv.slice(2), only = args.find(a => a.startsWith('--only='))?.slice(7), update = args.includes('--update');
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const { rows, summary } = await daylightOf(store, modelBaseOf, only), measured = rows.length;
if (only) {
  for (const r of rows) console.log(`${r.id}: over the ground ${r.gaps.map(g => g.toFixed(2)).join(' / ')} m (5 %, half, 95 %, most of its edge), foot ${r.foot} m, hovers ${r.hover} m${r.need ? `, a foot of ${r.need} m would close it` : ''}`);
  if (!rows.length) console.error(`no model ${only}`);
  process.exit(rows.length ? 0 : 1);
}
const now: Record<string, number> = Object.fromEntries(rows.filter(r => r.hover > 0).map(r => [r.id, r.hover]));
const known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { note: string; models: Record<string, number> } : null;
const { fails, next } = ratchet(known?.models ?? null, now, SLACK_M);
if (update || !known) {
  const note = known?.note ?? 'Models with daylight under their walls (check-hovering-models.ts), metres. Buildings only: most stand between a street and a lower yard or quay. The list may only shrink; no monument belongs in it.';
  const rows = Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, m]) => `  ${JSON.stringify(id)}: ${m}`);
  writeFileSync(KNOWN, `{\n "note": ${JSON.stringify(note)},\n "models": {\n${rows.join(',\n')}\n }\n}\n`);
}
for (const f of fails) if (!(update && f.kind === 'fixed')) { console.error(`FAIL ${f.key}: hovers ${f.why}`); process.exitCode = 1; }
console.log(`hovering models: ${Object.keys(now).length} of ${measured}, worst ${Math.max(0, ...Object.values(now)).toFixed(1)} m (${summary})`);
