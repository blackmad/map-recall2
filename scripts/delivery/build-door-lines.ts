/**
 * Write the extract of what customers say at the door (src/canalRecall/game/doorLines.ts):
 * `npm run build:door-lines`, or `-- --check` to fail when it is out of date.
 *
 * English comes from door-lines.txt. Dutch is the register's own first sentence about the name, for the same streets.
 * Every street must be one a delivery can end in and one the register explains, so no line is without a source.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { DeliveryCornersFile } from '../../src/canalRecall/game/delivery.ts';
import { DOOR_LINES_FILE, DOOR_LINES_VERSION, parseDoorLines, type DoorLinesFile } from '../../src/canalRecall/game/doorLines.ts';
import { ledeSentences } from '../../src/canalRecall/bridgeLedeRepair.ts';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const EXTRACT = '../../public/data/extracts/amsterdam/';
const NL_MAX = 150, NL_MIN = 25;

const written = parseDoorLines(readFileSync(at('./door-lines.txt'), 'utf8'));
const streets = new Set((JSON.parse(readFileSync(at(`${EXTRACT}delivery-corners.json`), 'utf8')) as DeliveryCornersFile).streets);
const origins = new Map((JSON.parse(readFileSync(at(`${EXTRACT}street-name-origins.json`), 'utf8')) as { origins: Array<{ name: string; en?: string; nl?: string }> })
  .origins.map(origin => [origin.name, origin]));

const wrong = [...written.keys()].flatMap(name => (!streets.has(name) ? [`${name}: no delivery ends there`] : !origins.get(name)?.en ? [`${name}: the register does not explain it`] : []));
if (wrong.length) throw new Error(`door-lines.txt\n${wrong.join('\n')}`);

const file: DoorLinesFile = { version: DOOR_LINES_VERSION, en: {}, nl: {} };
for (const name of [...written.keys()].sort()) {
  file.en[name] = written.get(name)!;
  const first = ledeSentences(origins.get(name)!.nl ?? '')[0]?.trim() ?? '';
  if (first.length >= NL_MIN && first.length <= NL_MAX) file.nl[name] = first;
}
const out = at(`${EXTRACT}${DOOR_LINES_FILE}`), text = `${JSON.stringify(file)}\n`;
if (process.argv.includes('--check')) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== text) throw new Error(`${DOOR_LINES_FILE} is out of date: npm run build:door-lines`);
} else writeFileSync(out, text);
console.log(`${DOOR_LINES_FILE}: ${Object.keys(file.en).length} streets in English, ${Object.keys(file.nl).length} in Dutch, of ${streets.size}`);
