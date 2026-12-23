// A closed roller shutter is the shop's hour, not the building (lean/kitDigest.ts, WHAT IS NOT THE BUILDING).
// David, 2026-12-22, on Oudezijds Achterburgwal 47 and 49: "what's with the grey windows here?". Draw what is behind it: the
// front of a panorama that shows it open, else plain windows. Real wooden shutters (`shutters`, `palette.shutters`) stay.
// node --import tsx --test src/canalRecall/blockFace/noRollerShutters.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

/** Its live shop front covers the one dark pane; the row is rebuilt when its shop rooms next are. */
const KNOWN = new Set(['hooft-111-133']);
const ROOTS = ['scripts/block-face/faces', 'scripts/building-recipes/houses'].map(d => new URL(`../../../${d}/`, import.meta.url));
/** Every object in a JSON value. */
function* objects(v: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(v)) for (const x of v) yield* objects(x);
  else if (v && typeof v === 'object') { yield v as Record<string, unknown>; for (const x of Object.values(v)) yield* objects(x); }
}
/** The closed roller shutters an intent draws: a `shutter` ground bay, or shop glass painted the shutter's own grey. */
export function rollerShutters(intent: unknown): string[] {
  const out: string[] = [];
  for (const o of objects(intent)) {
    if (Array.isArray(o.bays) && o.bays.includes('shutter')) out.push('ground bay "shutter"');
    if (o.shutterColour !== undefined) out.push('shutterColour');
    if (typeof o.display === 'string' && /roller shutter|shutters (down|closed|over)/i.test(String(o.evidence))) out.push('display glass in the shutter\'s colour');
  }
  return out;
}

test('no installed intent draws a closed roller shutter', () => {
  const found: string[] = []; let read = 0;
  for (const root of ROOTS) for (const id of fs.readdirSync(root)) {
    const file = new URL(`${id}/intent.json`, root);
    if (KNOWN.has(id) || !fs.existsSync(file)) continue;
    read++;
    for (const what of rollerShutters(JSON.parse(fs.readFileSync(file, 'utf8')))) found.push(`${id}: ${what}`);
  }
  assert.ok(read > 300, `${read} intents read`);
  assert.deepEqual(found, [], 'draw the front behind the shutter: look for a panorama of another day (api.data.amsterdam.nl/panorama)');
});

test('the check sees the three it was written for', () => {
  assert.equal(rollerShutters({ groundFront: { kind: 'wall', bays: ['door', 'shutter', 'shutter'], shutterColour: '#8a8a84' } }).length, 2);
  assert.equal(rollerShutters({ shopfront: { colour: '#8a8a86', display: '#8a8a86', evidence: 'a closed grey roller shutter at the left' } }).length, 1);
  assert.equal(rollerShutters({ shutters: 'all', palette: { shutters: '#2f4a3a' } }).length, 0);
});
