// Measured bridges drawn too steep (David's notes "bad pavement", "broken geometry here"; surface.ts RAMP_GRADE). The
// riding surface along every measured bridge, 2 m at a time: a bridge steeper than STEEP_GRADE must be in
// check-bridge-ramps.known.json, with its grade in percent. The list only shrinks: a bridge that is not in it fails, one
// that grew by more than SLACK_PCT fails, one that is fixed fails until --update takes it out (--update adds nothing).
//
//   node --import tsx scripts/own-ground/check-bridge-ramps.ts [--update] [--before]
//
// --before measures the squeezed climbs of before 2026-12-22 and judges nothing. About 10 s: decks only, no cell is built.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { GroundSurface, type DeckSurface } from '../../src/canalRecall/ownGround/surface.ts';

const STEEP_GRADE = 0.16, STEP_M = 0.5, OVER_M = 2, SLACK_PCT = 1;
const ROOT = 'public/data/extracts/amsterdam', LIST = 'scripts/own-ground/check-bridge-ramps.known.json';
const update = process.argv.includes('--update'), before = process.argv.includes('--before');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

const store = new GroundStore(read, { approachRamps: !before, wayDecks: false, tunnels: false });
await store.init();
const steep: Record<string, number> = {}, where: Record<string, string> = {};
let bridges = 0;
const grade = (d: DeckSurface): number => {
  const p = d.profile, z = (s: number) => { const q = GroundSurface.at(p, s); return store.surface.height(q.x, q.y); };
  let worst = 0;
  for (let s = p.s[0]; s + OVER_M <= p.s[p.s.length - 1]; s += STEP_M) worst = Math.max(worst, Math.abs(z(s + OVER_M) - z(s)) / OVER_M);
  return worst;
};
for (const key of store.measuredCells()) {
  await store.prepareCell(key);
  for (const d of store.decks(key)) {
    bridges++;
    const g = grade(d);
    if (g <= STEEP_GRADE) continue;
    const mid = GroundSurface.at(d.profile, (d.span[0] + d.span[1]) / 2), [lng, lat] = fromLocal(mid.x, mid.y);
    steep[d.profile.id] = Math.round(g * 100);
    where[d.profile.id] = `${d.profile.name} (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
  }
}
console.log(`bridge ramps: ${Object.keys(steep).length} of ${bridges} measured bridges climb more than ${STEEP_GRADE * 100} % over ${OVER_M} m`);
if (!before) {
  const known = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) as Record<string, number> : null;
  if (!known && !update) throw new Error(`${LIST}: missing`);
  const next: Record<string, number> = {}, fails: string[] = [];
  for (const [id, pct] of Object.entries(steep)) {
    if (known && !(id in known)) fails.push(`${id} ${where[id]}: ${pct} %, not known`);
    else if (known && pct > known[id] + SLACK_PCT) fails.push(`${id} ${where[id]}: ${pct} %, was ${known[id]} %`);
    else next[id] = Math.min(pct, known?.[id] ?? pct);
  }
  const fixed = Object.keys(known ?? {}).filter(id => !(id in steep));
  if (update) writeFileSync(LIST, `${JSON.stringify(Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`);
  else for (const id of fixed) fails.push(`${id}: no longer steep, take it out with --update`);
  for (const f of fails) console.error(`FAIL ${f}`);
  if (fails.length) process.exitCode = 1;
}
