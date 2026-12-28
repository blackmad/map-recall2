/**
 * Write the ride's own copies of the facts and street-name origins
 * (`src/canalRecall/facts/rideText.ts`) for every city that has them.
 * Runs after `facts:edit` and `add:street-name-lines`.
 *
 * Usage: npm run build:ride-text [-- --check]
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { rideMore, rideMoreName } from '../src/canalRecall/facts/rideMore.ts';
import { RIDE_LANGUAGES, rideFacts, rideFactsName, rideNames, rideNamesName } from '../src/canalRecall/facts/rideText.ts';

const check = process.argv.includes('--check');
const extracts = path.resolve('public/data/extracts');
const stale: string[] = [];
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));

for (const city of readdirSync(extracts).sort()) {
  const directory = path.join(extracts, city);
  const put = (name: string, value: unknown) => {
    const file = path.join(directory, name), text = JSON.stringify(value);
    if (check) { if (!existsSync(file) || readFileSync(file, 'utf8') !== text) stale.push(`${city}/${name}`); }
    else { writeFileSync(file, text); console.log(`${city}/${name}: ${(text.length / 1e6).toFixed(2)} MB`); }
  };
  const facts = path.join(directory, 'facts.json'), names = path.join(directory, 'street-name-origins.json');
  for (const language of RIDE_LANGUAGES) {
    if (existsSync(facts)) {
      put(rideFactsName(language), rideFacts(read(facts), language));
      put(rideMoreName(language), rideMore(read(facts), language));
    }
    if (existsSync(names)) put(rideNamesName(language), rideNames(read(names).origins, language));
  }
}
if (stale.length) {
  console.error(`older than the facts or names they are made from: ${stale.join(', ')}. Run npm run build:ride-text`);
  process.exit(1);
}
if (check) console.log('ride text files are current');
