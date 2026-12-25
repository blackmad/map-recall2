// The colour every boat has in the game now, read or by the shares, for colours.py apply: tsx scripts/houseboat-kinds/looks/drawn.ts
import fs from 'node:fs';
import { houseboatColours, withLooks } from '../../../src/canalRecall/houseboatLook.js';
import { hash, type Houseboat } from '../../../src/canalRecall/houseboats.js';

const read = (name: string) => JSON.parse(fs.readFileSync(`public/data/extracts/amsterdam/${name}.json`, 'utf8'));
const out: Record<string, object> = {};
for (const boat of withLooks(read('houseboats').boats as Houseboat[], read('houseboat-looks'))) {
  const kind = boat.form === 'barge' || boat.form === 'hullbox' ? boat.form : 'ark';
  out[boat.id] = { kind, ...houseboatColours(boat, kind, salt => hash(`${boat.id}:${salt}`)) };
}
fs.mkdirSync('.cache/houseboat-looks/colours', { recursive: true });
fs.writeFileSync('.cache/houseboat-looks/colours/drawn.json', JSON.stringify(out));
console.log(Object.keys(out).length, 'boats');
