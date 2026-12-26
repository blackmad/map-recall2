/**
 * Shop fronts in hand-made blocks with no shop in the extract: the game draws a plain front with chance goods and no name
 * there (picture check 2026-12-26: Prins Hendrikkade 99 and 100, Haarlemmerdijk 35). The number may only fall.
 *
 *   npm run check:nameless-bays              the gate
 *   npm run check:nameless-bays -- --list    every one, with its model and place
 */
import fs from 'node:fs';
import path from 'node:path';
import type { RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';

/** 144 before the street photos were read, 2026-12-26. May only fall. */
const MAX = 102;
const DIR = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam');
const read = <T>(f: string) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as T;
const { bays } = read<RetailBaysExtract>('retail-bays.json'), { buildings } = read<{ buildings: Record<string, unknown> }>('shop-templates.json');
/** A building the register does not have goes by its OpenStreetMap id, w278381854. */
const key = (id: string) => /^\d+$/.test(id) ? `NL.IMBAG.Pand.${id}` : id;
const none = Object.entries(bays).filter(([id, list]) => list.some(b => b.mode === 'open') && !buildings[key(id)]);
if (process.argv.includes('--list')) for (const [id, [b]] of none) console.log(`  ${id} ${b.model} ${b.a[1].toFixed(5)},${b.a[0].toFixed(5)}`);
console.log(`nameless bays: ${none.length} shop fronts in hand-made blocks have no shop in shop-templates.json (at most ${MAX})`);
if (none.length > MAX) { console.error('a new block opened a shop front nobody knows the shop of: read the street photo and add the shop in src/canalRecall/shopNoteFixesNoRow.ts'); process.exitCode = 1; }
