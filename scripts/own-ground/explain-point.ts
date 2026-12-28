// Why does this point look as it does? Every drawn layer under points of one cell, top first, with one part of the declared bridge ends
// (stackDecks.ts, step 7) switched off at a time. `x` after a height: the water mask cuts that layer there.
//
//   node --import tsx scripts/own-ground/explain-point.ts <cell> <lat>,<lng> [<dx>,<dy> ...]      metres east, north of the spot
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildCell, layersAt } from '../../src/canalRecall/ownGround/groundCell.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { setSourceTracing } from '../../src/canalRecall/ownGround/sourceTrace.ts';
import type { GroundSurface } from '../../src/canalRecall/ownGround/surface.ts';

const ROOT = 'public/data/extracts/amsterdam', [cell, at, ...offsets] = process.argv.slice(2);
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
type Change = (s: GroundSurface) => void;
const decks = (change: (p: GroundSurface['decks'][number]['profile']) => void): Change => s => { for (const d of s.decks) change(d.profile); };
const TRACED = 'no clean-up of finished pieces';
const variants: [string, boolean, Change][] = [
  ['no end lines', false, () => {}],
  ['as it is', true, () => {}],
  ['land grid beside the ends as before', true, s => { s.nearEnd = undefined; }],
  ['no landed stretch (cut, tops, measured rule)', true, decks(p => { p.landing = undefined; })],
  ['no road carried to the line', true, decks(p => { if (p.landing) p.underCarry = undefined; })],
  ['no lean to a side line', true, decks(p => { p.leans = undefined; })],
  // A traced build leaves out what drops or moves finished pieces: dropCliffs, dropSlots, clearEnvelope, settleLayers (groundCell.ts).
  [TRACED, true, () => {}],
];
const [lat, lng] = at.split(',').map(Number), [X, Y] = toLocal(lng, lat);
for (const [name, deckEndLines, change] of variants) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, deckEndLines });
  await store.init();
  const input = await store.cellInput(cell, 0);
  change(input.surface);
  setSourceTracing(name === TRACED);
  const built = buildCell(input);
  console.log(`${cell} ${at} | ${name}`);
  for (const o of offsets.length ? offsets : ['0,0']) {
    const [dx, dy] = o.split(',').map(Number);
    console.log(`  ${o.padEnd(10)} ${layersAt(built, X + dx, Y + dy).hits.slice(0, 7).map(h => `${h.layer}@${h.z.toFixed(2)}${h.cut ? 'x' : ''}`).join('  ') || 'nothing'}`);
  }
}
